import type { SerialDevice } from '@/features/emulator/serial/GuestSerialPort';

/** Stands in for v86 at the UART boundary. */
export class FakeSerialDevice implements SerialDevice {
  public readonly sent: { port: number; text: string }[] = [];
  public onSend: (port: number, text: string) => void = () => {};
  private readonly listeners = new Map<string, (byte: number) => void>();

  public add_listener(event: string, listener: (byte: number) => void): void {
    this.listeners.set(event, listener);
  }

  public serial_send_bytes(port: number, data: Uint8Array): void {
    const text = new TextDecoder().decode(data);
    this.sent.push({ port, text });
    this.onSend(port, text);
  }

  public emit(port: number, text: string): void {
    for (const byte of new TextEncoder().encode(text)) this.listeners.get(`serial${port}-output-byte`)?.(byte);
  }
}
