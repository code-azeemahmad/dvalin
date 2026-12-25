import type { GuestSerialPort } from './GuestSerialPort';

export interface GuestCommandResult {
  /** Combined stdout and stderr. */
  output: string;
  exitCode: number;
}

const DEFAULT_TIMEOUT_MS = 10_000;
const RESPAWN_TIMEOUT_MS = 10_000;
const CTRL_C = '\x03';
/** The guest reads whole lines of at most 4095 bytes (Linux N_TTY limit). */
const MAX_LINE_BYTES = 4095;

function quote(command: string): string {
  return `'${command.replace(/'/g, `'\\''`)}'`;
}

function createNonce(): string {
  return Math.random().toString(36).slice(2, 10).padEnd(8, '0');
}

/**
 * Runs commands one at a time in the guest's agent shell and reports their real output and exit code.
 */
export class GuestCommandRunner {
  private queue: Promise<unknown> = Promise.resolve();

  constructor(private readonly port: GuestSerialPort) {}

  public run(command: string, timeoutMs: number = DEFAULT_TIMEOUT_MS): Promise<GuestCommandResult> {
    const result = this.queue.then(() => this.execute(command, timeoutMs));
    // A failed command must not block the ones queued behind it; its caller still gets the error.
    this.queue = result.catch(() => undefined);
    return result;
  }

  private async execute(command: string, timeoutMs: number): Promise<GuestCommandResult> {
    if (!this.port.getIsReady()) throw new Error('The guest shell is not ready yet.');

    const nonce = createNonce();
    const line = `echo ___START_${nonce}___; sh -c ${quote(command)} </dev/null 2>&1; echo "___END_${nonce}:$?___"\n`;
    for (const part of line.split('\n')) {
      if (new TextEncoder().encode(part).length >= MAX_LINE_BYTES) throw new Error('The command is too long for the guest shell.');
    }

    try {
      return await this.exchange(line, nonce, timeoutMs);
    } catch (error: unknown) {
      if (error instanceof CommandTimeoutError) await this.interrupt();
      throw error;
    }
  }

  private exchange(line: string, nonce: string, timeoutMs: number): Promise<GuestCommandResult> {
    const pattern = new RegExp(`___START_${nonce}___\\n([\\s\\S]*)___END_${nonce}:(\\d+)___`);
    const endMarker = `___END_${nonce}:`;
    const decoder = new TextDecoder();

    return new Promise((resolve, reject) => {
      let received = '';
      const finish = (settle: () => void): void => {
        clearTimeout(timer);
        stopData();
        stopReady();
        settle();
      };
      const timer = setTimeout(
        () => finish(() => reject(new CommandTimeoutError(timeoutMs))),
        timeoutMs
      );
      const stopData = this.port.onData((data) => {
        received += decoder.decode(data, { stream: true }).replace(/\r/g, '');
        if (!received.includes(endMarker)) return;
        const match = pattern.exec(received);
        if (match) finish(() => resolve({ output: match[1], exitCode: Number(match[2]) }));
      });
      const stopReady = this.port.onReadyChange((ready) => {
        if (!ready) finish(() => reject(new Error('The guest shell stopped while the command was running.')));
      });

      try {
        this.port.send(line);
      } catch (error: unknown) {
        finish(() => reject(error));
      }
    });
  }

  /** Ctrl+C ends the command and its shell; init then starts a fresh shell. */
  private interrupt(): Promise<void> {
    this.port.markNotReady();
    return new Promise((resolve) => {
      const done = (): void => {
        clearTimeout(timer);
        stop();
        resolve();
      };
      const timer = setTimeout(done, RESPAWN_TIMEOUT_MS);
      const stop = this.port.onReadyChange((ready) => {
        if (ready) done();
      });
      try {
        this.port.send(CTRL_C);
      } catch {
        // The VM has gone; there is nothing left to interrupt.
        done();
      }
    });
  }
}

export class CommandTimeoutError extends Error {
  constructor(timeoutMs: number) {
    super(`Command timed out after ${timeoutMs / 1000} seconds.`);
    this.name = 'CommandTimeoutError';
  }
}
