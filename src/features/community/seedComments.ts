import type { PortraitId } from './portraits';

/** Written for the OS. The source is always shown, so nobody takes these for real visitors. */
export interface SeedComment {
  id: string;
  name: string;
  source: string;
  portrait: PortraitId;
  message: string;
  createdAt: string;
}

const GENSHIN = 'Genshin Impact';

/** Newest first */
export const SEED_COMMENTS: readonly SeedComment[] = [
  { id: 'seed-venti', name: 'Venti', source: GENSHIN, portrait: 'venti', message: 'You named it after Dvalin? He is going to be so smug about this. 🎶', createdAt: '2026-12-26T06:12:00Z' },
  { id: 'seed-hu-tao', name: 'Hu Tao', source: GENSHIN, portrait: 'huTao', message: 'Lovely place! The Trash could use a proper funeral service, though. Call me! 👻', createdAt: '2026-12-26T04:44:00Z' },
  { id: 'seed-jinx', name: 'Jinx', source: 'Arcane', portrait: 'jinx', message: 'Knocked down every letter the crab made. He just rebuilt them. I like him. 💥', createdAt: '2026-12-25T21:37:00Z' },
  { id: 'seed-zhongli', name: 'Zhongli', source: GENSHIN, portrait: 'zhongli', message: 'A well-made desktop, like good stone, rewards patience. I appear to have forgotten my wallet.', createdAt: '2026-12-25T19:05:00Z' },
  { id: 'seed-link', name: 'Link', source: 'The Legend of Zelda', portrait: 'link', message: '... !', createdAt: '2026-12-25T17:20:00Z' },
  { id: 'seed-paimon', name: 'Paimon', source: GENSHIN, portrait: 'paimon', message: 'Paimon looked in every folder and there is NO food in here!', createdAt: '2026-12-25T15:58:00Z' },
  { id: 'seed-glados', name: 'GLaDOS', source: 'Portal', portrait: 'glados', message: 'This was a triumph. I am noting the lack of deadly lasers.', createdAt: '2026-12-25T13:31:00Z' },
  { id: 'seed-nahida', name: 'Nahida', source: GENSHIN, portrait: 'nahida', message: 'I typed "dream" and a little crab built it for me. 🌱', createdAt: '2026-12-25T11:16:00Z' },
  { id: 'seed-geralt', name: 'Geralt', source: 'The Witcher', portrait: 'geralt', message: 'Hmm. Nice dragon. Not taking the contract.', createdAt: '2026-12-25T09:42:00Z' },
  { id: 'seed-raiden', name: 'Raiden Shogun', source: GENSHIN, portrait: 'raiden', message: 'The calculator is acceptable. It does not cook either.', createdAt: '2026-12-25T08:03:00Z' },
  { id: 'seed-kirby', name: 'Kirby', source: 'Kirby', portrait: 'kirby', message: 'Poyo! 🌟', createdAt: '2026-12-25T07:27:00Z' },
  { id: 'seed-luffy', name: 'Luffy', source: 'One Piece', portrait: 'luffy', message: 'The music player is awesome! Do you have meat? 🍖', createdAt: '2026-12-25T06:50:00Z' },
];
