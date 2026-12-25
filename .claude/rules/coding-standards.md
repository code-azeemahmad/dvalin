---
paths:
  - "src/**"
  - "server/**"
  - "tests/**"
  - "scripts/**"
---

# Coding Standards

- Use TypeScript for application code and preserve strict typing.
- Prefer small, single-purpose modules and components.
- Keep emulator side effects out of presentational React components.
- Clean up listeners, timers, workers and emulator resources.
- Handle loading, booting, running, stopping, stopped and error states explicitly.
- Avoid `any`; if unavoidable, isolate it and explain why.
- Validate external data and emulator event payloads at boundaries.
- Do not add dependencies for functionality already available in the project.
- Import from `src/` with the `@/` alias where the surrounding code does.
- No linter or formatter is configured. Match the style of the surrounding code.
- Never commit generated VM state, private data, secrets or guest images.
