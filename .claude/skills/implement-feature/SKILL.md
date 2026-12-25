---
name: implement-feature
description: Implement a WebOS feature or fix, from acceptance criteria through tests, verification and task tracking. Use when building or changing application behaviour in this repository.
---

# Implement a WebOS Feature

1. Confirm the task and acceptance criteria.
2. Inspect related code and existing tests.
3. Implement the smallest complete vertical slice.
4. Keep emulator lifecycle and guest interactions in dedicated services.
5. Add tests for success, failure and cleanup paths.
6. Run the checks below, one at a time.
7. Manually test browser/emulator behaviour when automation cannot cover it.
8. Record exact test evidence and limitations.
9. Update `project-management/tasks.md`, `project-management/progress.md` and relevant technical docs.

## Checks

Always:

```bash
npx tsc --noEmit
npm test
npm run build
```

When the emulator, serial, boot or persistence code changes, also run the live guest checks. They need the guest images (`npm run guest:fetch`) and Node 22.18 or newer:

```bash
node tests/boot/test-serial-shell.mjs core
node tests/boot/test-phase7-experiments.mjs
```

`README.md` lists the remaining harnesses. Report a check you did not run as not run.
