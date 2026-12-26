import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { GuestSerialPort } from '@/features/emulator/serial/GuestSerialPort';
import { GuestCommandRunner } from '@/features/emulator/serial/GuestCommandRunner';
import { FakeSerialDevice } from './FakeSerialDevice';

const text = (bytes: Uint8Array): string => new TextDecoder().decode(bytes);
const nonceOf = (line: string): string => /___START_(\w+?)___/.exec(line)?.[1] ?? '';

describe('GuestSerialPort', () => {
  it('delivers guest bytes unchanged, in batches, and keeps a backlog', async () => {
    const device = new FakeSerialDevice();
    const port = new GuestSerialPort(0, 'durin@dvalin:');
    const received: string[] = [];
    port.attach(device);
    port.onData((data) => received.push(text(data)));

    device.emit(0, 'héllo\r\n');
    await Promise.resolve();

    expect(received).toEqual(['héllo\r\n']);
    expect(text(port.getBacklog())).toBe('héllo\r\n');
  });

  it('becomes ready when the real prompt arrives, even split across batches', async () => {
    const device = new FakeSerialDevice();
    const port = new GuestSerialPort(0, 'durin@dvalin:');
    const onReady = vi.fn();
    port.onReadyChange(onReady);
    port.attach(device);

    device.emit(0, 'boot durin@');
    await Promise.resolve();
    expect(port.getIsReady()).toBe(false);
    device.emit(0, 'dvalin:~$ ');
    await Promise.resolve();
    expect(port.getIsReady()).toBe(true);

    port.markNotReady();
    expect(onReady.mock.calls).toEqual([[true], [false]]);
  });

  it('bounds the backlog', async () => {
    const device = new FakeSerialDevice();
    const port = new GuestSerialPort(0, 'x');
    port.attach(device);
    device.emit(0, 'a'.repeat(70_000) + 'END');
    await Promise.resolve();
    expect(port.getBacklog().length).toBe(64 * 1024);
    expect(text(port.getBacklog()).endsWith('END')).toBe(true);
  });

  it('refuses input without a VM and ignores a replaced VM', async () => {
    const port = new GuestSerialPort(0, 'x');
    expect(() => port.send('ls')).toThrow('not running');

    const old = new FakeSerialDevice();
    port.attach(old);
    port.attach(new FakeSerialDevice());
    old.emit(0, 'stale');
    await Promise.resolve();
    expect(port.getBacklog().length).toBe(0);
  });
});

describe('GuestCommandRunner', () => {
  let device: FakeSerialDevice;
  let port: GuestSerialPort;
  let runner: GuestCommandRunner;

  beforeEach(async () => {
    device = new FakeSerialDevice();
    port = new GuestSerialPort(1, 'READY');
    runner = new GuestCommandRunner(port);
    port.attach(device);
    device.emit(1, 'READY\r\n');
    await Promise.resolve();
  });
  afterEach(() => vi.useRealTimers());

  it('returns real output and waits for the whole exit code', async () => {
    device.onSend = (_port, line) => {
      const nonce = nonceOf(line);
      device.emit(1, `___START_${nonce}___\r\none\r\ntwo\r\n___END_${nonce}:1`);
      setTimeout(() => device.emit(1, '30___\r\n'), 0);
    };
    await expect(runner.run('false')).resolves.toEqual({ output: 'one\ntwo\n', exitCode: 130 });
    expect(device.sent[0].port).toBe(1);
  });

  it('is not fooled by an echo of its own command line', async () => {
    device.onSend = (_port, line) => {
      const nonce = nonceOf(line);
      device.emit(1, line.replace('\n', '\r\n'));
      device.emit(1, `___START_${nonce}___\r\nreal\r\n___END_${nonce}:0___\r\n`);
    };
    await expect(runner.run('echo real')).resolves.toEqual({ output: 'real\n', exitCode: 0 });
  });

  it('quotes the command so that it cannot escape its shell', async () => {
    device.onSend = (_port, line) => {
      const nonce = nonceOf(line);
      device.emit(1, `___START_${nonce}___\r\n___END_${nonce}:0___\r\n`);
    };
    await runner.run("echo 'a'; exit 3");
    expect(device.sent[0].text).toContain(`sh -c 'echo '\\''a'\\''; exit 3' </dev/null 2>&1`);
  });

  it('runs commands one at a time', async () => {
    const lines: string[] = [];
    device.onSend = (_port, line) => lines.push(line);
    const finish = (line: string): void => device.emit(1, `___START_${nonceOf(line)}___\n___END_${nonceOf(line)}:0___\n`);

    const first = runner.run('one');
    const second = runner.run('two');
    await vi.waitFor(() => expect(lines).toHaveLength(1));
    finish(lines[0]);
    await first;
    await vi.waitFor(() => expect(lines).toHaveLength(2));
    finish(lines[1]);
    await second;
  });

  it('interrupts a command that times out, then works again', async () => {
    vi.useFakeTimers();
    const failed = expect(runner.run('sleep 100', 500)).rejects.toThrow('timed out after 0.5 seconds');
    device.onSend = (_port, data) => {
      if (data === '\x03') device.emit(1, 'READY\r\n');
    };
    await vi.advanceTimersByTimeAsync(500);
    await failed;
    expect(device.sent.at(-1)?.text).toBe('\x03');
    expect(port.getIsReady()).toBe(true);
  });

  it('fails clearly when the guest is not ready, restarts, or the line is too long', async () => {
    await expect(runner.run('x'.repeat(5000))).rejects.toThrow('too long');

    const running = expect(runner.run('sleep 5')).rejects.toThrow('stopped while');
    await vi.waitFor(() => expect(device.sent).toHaveLength(1));
    port.markNotReady();
    await running;

    await expect(runner.run('ls')).rejects.toThrow('not ready');
  });
});
