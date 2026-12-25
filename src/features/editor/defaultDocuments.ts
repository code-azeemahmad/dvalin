/** The documents that come with the desktop. */
export const DEFAULT_DOCUMENTS = [
  {
    id: 'readme',
    title: 'ReadMe.txt',
    content: `===================================================================
                       WELCOME TO DVALIN OS
                  Created & Designed by Azeem Ahmad
===================================================================

Dvalin OS is a modern web-based desktop environment hosting a 
GENUINE 32-bit x86 Linux operating system running right in your
browser via WebAssembly and v86 emulation!

KEY CAPABILITIES & ARCHITECTURE:
--------------------------------
1. REAL LINUX KERNEL:
   - Operating System: Tiny Core Linux 17.1 (i686)
   - Linux Kernel: 6.18.35-tinycore
   - Hardware: Emulated x86 PC with 128MB RAM, SeaBIOS, VGA BIOS
   - Shell: BusyBox Ash Shell with standard GNU/Linux toolchain

2. TERMINAL (Bottom Dock '>_'):
   - Execute real Linux commands directly in the guest!
   - Try running:
       * uname -a          (View Linux kernel build details)
       * ls -la /          (Inspect the root filesystem)
       * cat /proc/cpuinfo (View emulated x86 CPU details)
       * free -m           (Inspect system memory usage)
       * ps                (View active guest processes)
       * top               (Interactive process monitor)

3. FILE EXPLORER (Vintage PC icon):
   - Browse virtual guest directories and storage files.

4. CALCULATOR (Desktop icon):
   - Retro pixel calculator with complete arithmetic operations.

5. MESSAGES (Bottom Dock icon with red badge):
   - 6 new incoming messages from Durin and system daemons.

6. CONTROL PANEL:
   - Customize wallpaper, sound, display scale, and system snapshots.

Enjoy exploring Dvalin OS!
`,
  },
  {
    id: 'journal',
    title: "Durin's Journal.txt",
    content: `===================================================================
                    DURIN'S PERSONAL JOURNAL
===================================================================

[Day 1 - The Spark]
Today I set out to build Dvalin OS. Most web desktops are just fake
React mockups that echo static strings. I wanted something real—a true
x86 machine booting genuine Linux in the browser. 

[Day 5 - The Kernel Boots]
SeaBIOS fired up, VGA BIOS initialized, and then... "Linux version 6.18"!
Seeing Tiny Core Linux take over the virtual hardware was magical.
The ash shell works, /proc is populated, and memory is managed by the
real kernel.

[Day 12 - Pixel Sunset]
I designed the desktop interface with a retro pixel sunset backdrop.
The warm oranges and purples remind me of classic operating systems from
the late 90s, but with modern smoothness.

[Day 20 - Release]
Everything is connected: real Linux commands in the Terminal, file
management, retro calculator, messaging, and snapshot persistence.
If you're reading this, welcome to the machine!

- Durin
`,
  },
];
