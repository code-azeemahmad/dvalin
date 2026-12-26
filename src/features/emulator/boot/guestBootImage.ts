import { isoHasPath, readIsoFile, replaceIsoFiles } from './iso9660.ts';
import { GUEST_HOST, GUEST_OVERLAY_ENTRIES, GUEST_USER, buildCpioArchive, concatBytes, padToAlignment } from './initrdOverlay.ts';

/** Bump when the overlay or boot method changes: older snapshots then stop matching. */
export const GUEST_BOOT_VERSION = 'serial-2';

const INITRD_PATH = '/boot/core.gz';
const BOOT_CONFIG_PATH = '/boot/isolinux/isolinux.cfg';

/** The ISO's own default boot entry, without its menu. */
function createBootConfig(kernelOptions: string): string {
  return `DEFAULT webos
PROMPT 0
LABEL webos
KERNEL /boot/vmlinuz
INITRD ${INITRD_PATH}
APPEND ${kernelOptions}
`;
}

/**
 * Returns a copy of a Tiny Core ISO that starts serial shells and boots without a menu.
 * The kernel and Tiny Core's initrd are unmodified; the overlay is appended to the initrd.
 *
 * The VM boots this from its CD drive. Do not pass the kernel to v86 directly instead: v86 loads
 * such a kernel only once, so it crashes when the guest reboots.
 */
export function buildGuestIso(iso: Uint8Array): Uint8Array {
  const initrd = concatBytes([padToAlignment(readIsoFile(iso, INITRD_PATH)), buildCpioArchive(GUEST_OVERLAY_ENTRIES)]);
  const identity = `loglevel=3 user=${GUEST_USER} host=${GUEST_HOST}`;
  const kernelOptions = isoHasPath(iso, '/cde') ? `${identity} cde` : identity;
  return replaceIsoFiles(
    iso,
    new Map([
      [INITRD_PATH, initrd],
      [BOOT_CONFIG_PATH, new TextEncoder().encode(createBootConfig(kernelOptions))],
    ])
  );
}
