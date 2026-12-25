# Architecture Rules

- Maintain two explicit environments: browser host and emulated Linux guest.
- Host UI: React + TypeScript. Hardware emulation: v86/WebAssembly. OS behaviour: guest Linux.
- Never reimplement kernel responsibilities in React.
- Never present a host-side mock terminal as the guest's real shell.
- `src/features/emulator/EmulatorManager.ts` is the only place that creates a v86 instance. Keep creation, lifecycle, events and teardown there.
- Define and type the boundary between UI components and emulator services.
- Document and review changes to guest image, emulator, persistence, networking or host/guest integration.

Ask the user before:
- changing the architecture
- adding a backend, or extending `server/` beyond the Browser app's page proxy
- enabling guest networking
- introducing a new persistence model
