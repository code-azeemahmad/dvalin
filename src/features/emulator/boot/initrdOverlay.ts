/**
 * Builds a small cpio (newc) archive that Linux unpacks on top of Tiny Core's own initrd.
 * It adds serial logins to the guest; it contains no host data.
 */

export interface CpioEntry {
  path: string;
  mode: number;
  content: string;
}

/** Tiny Core makes this user at boot and gives the computer this name: see the kernel options in guestBootImage.ts. */
export const GUEST_USER = 'durin';
export const GUEST_HOST = 'dvalin';

const REGULAR_FILE = 0o100000;
const FIRST_INODE = 900000;
const CPIO_ALIGNMENT = 4;

/**
 * Stock /etc/inittab plus the two serial lines.
 * ttyS0: the interactive shell shown in the Terminal app.
 * ttyS1: a non-interactive shell for OS Lab and the resource monitor.
 */
const INITTAB = `# /etc/inittab: Tiny Core defaults plus WebOS serial shells.
::sysinit:/etc/init.d/rcS
tty1::respawn:/sbin/getty -nl /sbin/autologin 38400 tty1
ttyS0::respawn:/sbin/getty -nl /sbin/webos-terminal 115200 ttyS0 xterm
ttyS1::respawn:/sbin/getty -nl /sbin/webos-agent 115200 ttyS1 dumb
::restart:/etc/init.d/rc.shutdown
::restart:/sbin/init
::ctrlaltdel:/sbin/reboot
::shutdown:/etc/init.d/rc.shutdown
`;

/*
 * Neither script uses a login shell: ~/.profile runs startx on any "tty*" line, which would
 * race with the X session belonging to tty1.
 */
const SHELL_ENVIRONMENT = `cd /home/${GUEST_USER}
export PATH=/home/${GUEST_USER}/.local/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
export DISPLAY=:0 EDITOR=vi PAGER='less -EM'
`;

const TERMINAL_SCRIPT = `#!/bin/sh
${SHELL_ENVIRONMENT}export PS1='\\u@\\h:\\w\\$ '
[ -f /tmp/.webos-terminal-size ] && stty $(cat /tmp/.webos-terminal-size)
exec su ${GUEST_USER}
`;

/*
 * The ready text is split by quotes so that `ps`, which shows this command line, does not contain it.
 * The pipe keeps this shell non-interactive (no prompts, no line editing) because its output is not
 * a terminal. Ctrl+C therefore ends it, and init starts a clean one.
 */
const AGENT_SCRIPT = `#!/bin/sh
${SHELL_ENVIRONMENT}stty -echo
exec su ${GUEST_USER} -c 'echo ___WEBOS_"AGENT"_READY___; sh 2>&1 | cat'
`;

export const GUEST_OVERLAY_ENTRIES: readonly CpioEntry[] = [
  { path: 'etc/inittab', mode: 0o644, content: INITTAB },
  { path: 'sbin/webos-terminal', mode: 0o755, content: TERMINAL_SCRIPT },
  { path: 'sbin/webos-agent', mode: 0o755, content: AGENT_SCRIPT },
];

export function concatBytes(chunks: readonly Uint8Array[]): Uint8Array {
  const result = new Uint8Array(chunks.reduce((total, chunk) => total + chunk.length, 0));
  let offset = 0;
  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += chunk.length;
  }
  return result;
}

export function padToAlignment(bytes: Uint8Array): Uint8Array {
  const padding = (CPIO_ALIGNMENT - (bytes.length % CPIO_ALIGNMENT)) % CPIO_ALIGNMENT;
  return padding === 0 ? bytes : concatBytes([bytes, new Uint8Array(padding)]);
}

function encodeEntry(entry: CpioEntry, inode: number): Uint8Array {
  const encoder = new TextEncoder();
  const name = encoder.encode(`${entry.path}\0`);
  const content = encoder.encode(entry.content);
  // ino mode uid gid nlink mtime filesize devmajor devminor rdevmajor rdevminor namesize check
  const fields = [inode, REGULAR_FILE | entry.mode, 0, 0, 1, 0, content.length, 0, 0, 0, 0, name.length, 0];
  const header = `070701${fields.map((field) => field.toString(16).padStart(8, '0')).join('')}`;
  return concatBytes([padToAlignment(concatBytes([encoder.encode(header), name])), padToAlignment(content)]);
}

export function buildCpioArchive(entries: readonly CpioEntry[]): Uint8Array {
  const trailer: CpioEntry = { path: 'TRAILER!!!', mode: 0, content: '' };
  return concatBytes([...entries, trailer].map((entry, index) => encodeEntry(entry, FIRST_INODE + index)));
}
