/** The part of the v86 API a serial port needs. */
export interface SerialDevice {
  add_listener(event: string, listener: (value: number) => void): void;
  serial_send_bytes(port: number, data: Uint8Array): void;
}

export type SerialDataListener = (data: Uint8Array) => void;
export type SerialReadyListener = (isReady: boolean) => void;

const BACKLOG_LIMIT = 64 * 1024;
const READY_TAIL_LIMIT = 256;

/** One emulated UART with a genuine guest shell behind it. Carries raw bytes in both directions. */
export class GuestSerialPort {
  private device: SerialDevice | null = null;
  private ready = false;
  private readyTail = '';
  private pending: number[] = [];
  private backlog: Uint8Array = new Uint8Array(0);
  private readonly dataListeners = new Set<SerialDataListener>();
  private readonly readyListeners = new Set<SerialReadyListener>();

  /**
   * @param readyText Text the guest shell prints once it accepts input.
   * @param printsReadyOnce True if the text appears only when a shell starts, so that seeing it again
   *   means the shell was replaced (for example after a reboot typed by the user).
   */
  constructor(
    private readonly index: number,
    private readonly readyText: string,
    private readonly printsReadyOnce: boolean = false
  ) {}

  public attach(device: SerialDevice): void {
    this.detach();
    this.backlog = new Uint8Array(0);
    this.device = device;
    device.add_listener(`serial${this.index}-output-byte`, (byte) => {
      if (this.device === device) this.receive(byte);
    });
  }

  public detach(): void {
    this.device = null;
    this.pending = [];
    this.markNotReady();
  }

  public getIsReady(): boolean {
    return this.ready;
  }

  /** Call when the guest shell has gone away (reset, reboot, interrupt); its next ready text sets it again. */
  public markNotReady(): void {
    this.readyTail = '';
    this.setReady(false);
  }

  /** For a restored guest, whose shell does not announce itself again. */
  public markReady(): void {
    this.setReady(true);
  }

  public send(data: string | Uint8Array): void {
    if (!this.device) throw new Error('The virtual machine is not running.');
    this.device.serial_send_bytes(this.index, typeof data === 'string' ? new TextEncoder().encode(data) : data);
  }

  /** Recent output, so that a terminal opened later can show what came before. */
  public getBacklog(): Uint8Array {
    return this.backlog;
  }

  public onData(listener: SerialDataListener): () => void {
    this.dataListeners.add(listener);
    return () => this.dataListeners.delete(listener);
  }

  public onReadyChange(listener: SerialReadyListener): () => void {
    this.readyListeners.add(listener);
    return () => this.readyListeners.delete(listener);
  }

  /** v86 reports one byte at a time; deliver them in batches. */
  private receive(byte: number): void {
    if (this.pending.length === 0) queueMicrotask(() => this.flush());
    this.pending.push(byte);
  }

  private flush(): void {
    if (this.pending.length === 0) return;
    const data = Uint8Array.from(this.pending);
    this.pending = [];
    this.appendToBacklog(data);
    this.dataListeners.forEach((listener) => listener(data));
    this.detectReady(data);
  }

  private appendToBacklog(data: Uint8Array): void {
    const joined = new Uint8Array(this.backlog.length + data.length);
    joined.set(this.backlog);
    joined.set(data, this.backlog.length);
    this.backlog = joined.length > BACKLOG_LIMIT ? joined.slice(-BACKLOG_LIMIT) : joined;
  }

  private detectReady(data: Uint8Array): void {
    if (this.ready && !this.printsReadyOnce) return;
    const text = this.readyTail + new TextDecoder().decode(data);
    if (text.includes(this.readyText)) {
      this.markNotReady();
      this.setReady(true);
      return;
    }
    this.readyTail = text.slice(-READY_TAIL_LIMIT);
  }

  private setReady(ready: boolean): void {
    if (this.ready === ready) return;
    this.ready = ready;
    this.readyListeners.forEach((listener) => listener(ready));
  }
}
