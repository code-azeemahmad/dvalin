/**
 * Live check that both serial shells are genuine and survive snapshot restore and guest reboot.
 * Usage: node tests/boot/test-serial-shell.mjs [core|tinycore]
 */
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { V86 } from 'v86';
import { buildGuestIso } from '../../src/features/emulator/boot/guestBootImage.ts';

const edition = (process.argv[2] ?? 'tinycore').toLowerCase();
const isoName = { core: 'Core-17.1.iso', tinycore: 'TinyCore-17.1.iso' }[edition];
if (!isoName) throw new Error(`Unknown edition: ${edition}`);

const BOOT_TIMEOUT_MS = 400_000;
const COMMAND_TIMEOUT_MS = 30_000;
const PROMPT = 'durin@dvalin:';
const assets = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../public/assets');
const load = (file) => new Uint8Array(fs.readFileSync(path.join(assets, file))).buffer;

const started = Date.now();
const log = (message) => console.log(`[${((Date.now() - started) / 1000).toFixed(1)}s] ${message}`);
const failures = [];
const check = (name, ok, detail = '') => {
  log(`${ok ? 'PASS' : 'FAIL'} ${name}${ok ? '' : ` ${JSON.stringify(detail.slice(-400))}`}`);
  if (!ok) failures.push(name);
};

const guestIso = buildGuestIso(new Uint8Array(load(`linux/${isoName}`)));
const vm = new V86({
  wasm_path: path.join(assets, 'v86/v86.wasm'),
  memory_size: 128 * 1024 * 1024,
  vga_memory_size: 8 * 1024 * 1024,
  bios: { buffer: load('bios/seabios.bin') },
  vga_bios: { buffer: load('bios/vgabios.bin') },
  cdrom: { buffer: guestIso.buffer },
  uart1: true,
  autostart: true,
  disable_speaker: true,
});

const output = ['', ''];
for (const port of [0, 1]) {
  vm.add_listener(`serial${port}-output-byte`, (byte) => {
    output[port] += String.fromCharCode(byte);
  });
}
const send = (port, text) => vm.serial_send_bytes(port, new TextEncoder().encode(text));
async function waitFor(port, pattern, timeout = COMMAND_TIMEOUT_MS) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    if (pattern.test(output[port])) return true;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  return false;
}
async function run(port, command, pattern, timeout) {
  output[port] = '';
  send(port, `${command}\n`);
  const ok = await waitFor(port, pattern, timeout);
  return { ok, text: output[port] };
}
async function expectReady(label) {
  check(`${label}: terminal prompt on ttyS0`, await waitFor(0, new RegExp(PROMPT), BOOT_TIMEOUT_MS), output[0]);
  check(`${label}: agent shell on ttyS1`, await waitFor(1, /WEBOS_AGENT_READY/, 60_000), output[1]);
}

await expectReady('cold boot');
let result = await run(0, 'stty rows 31 cols 101; stty size; tty; id -un; hostname; echo $((6*7))', /31 101\s+\/dev\/ttyS0\s+durin\s+dvalin\s+42/);
check('terminal runs real commands', result.ok, result.text);
result = await run(1, 'tty; id -un; pwd; echo $PATH; echo done$((1+1))', /done2/);
check('agent runs commands without echoing them', result.ok && /^\/dev\/ttyS1\s+durin\s+\/home\/durin/.test(result.text), result.text);

output[0] = '';
send(0, 'sleep 100\n');
await new Promise((resolve) => setTimeout(resolve, 1500));
send(0, '\x03');
await new Promise((resolve) => setTimeout(resolve, 500));
result = await run(0, 'echo rc=$?', /rc=130/);
check('Ctrl+C interrupts the terminal command', result.ok, result.text);

output[1] = '';
send(1, 'sleep 100\n');
await new Promise((resolve) => setTimeout(resolve, 1500));
send(1, '\x03');
check('agent shell respawns after Ctrl+C', await waitFor(1, /WEBOS_AGENT_READY/), output[1]);

if (edition === 'tinycore') {
  const wait = 'for i in $(seq 90); do [ -e /tmp/.X11-unix/X0 ] && pidof flwm >/dev/null && break; sleep 1; done; ls /tmp/.X11-unix; pidof flwm; echo xdone$((1+1))';
  result = await run(1, wait, /xdone2/, 180_000);
  check('X and flwm start on their own', /X0\s+\d+/.test(result.text), result.text);
  check('exactly one X server', (await run(1, 'echo xs=$(pidof Xvesa | wc -w)', /xs=1/)).ok, output[1]);
  result = await run(1, 'aterm >/tmp/aterm.log 2>&1 & sleep 5; echo at=$(pidof aterm | wc -w); cat /tmp/aterm.log; echo adone$((1+1))', /adone2/);
  check('agent can open a GUI app', /at=[1-9]/.test(result.text), result.text);
}

await run(0, 'cd /tmp; echo keep > keep.txt; echo saved$((1+1))', /saved2/);
const state = await vm.save_state();
log(`snapshot ${(state.byteLength / 1048576).toFixed(1)} MB`);
await run(0, 'rm keep.txt; echo gone$((1+1))', /gone2/);
await vm.restore_state(state);
result = await run(0, 'pwd; cat keep.txt; echo back$((1+1))', /back2/);
check('terminal works after restore', /\/tmp\s+keep\s+back2/.test(result.text), result.text);
check('agent works after restore', (await run(1, 'echo ok$((1+1))', /ok2/)).ok, output[1]);

output[0] = '';
output[1] = '';
send(1, 'sudo reboot\n');
await expectReady('guest reboot');
check('state is fresh after reboot', (await run(1, 'ls /tmp/keep.txt; echo r$((1+1))', /No such file[\s\S]*r2/)).ok, output[1]);

log(failures.length ? `FAILED: ${failures.join(', ')}` : 'ALL CHECKS PASSED');
process.exit(failures.length ? 1 : 0);
