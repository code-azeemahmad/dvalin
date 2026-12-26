import { getReply, WELCOME_MESSAGES } from './durin';
import { makeSmallTalk } from './replies';
import type { Conversation, SeedMessage } from './types';

const them = (daysAgo: number, time: string, text: string): SeedMessage => ({ isMine: false, text, daysAgo, time });
const me = (daysAgo: number, time: string, text: string): SeedMessage => ({ isMine: true, text, daysAgo, time });

const DURIN: Conversation = {
  id: 'durin',
  name: 'Durin',
  address: 'Your guide to Dvalin OS',
  startsUnread: true,
  messages: WELCOME_MESSAGES.map((text) => ({ isMine: false, text, daysAgo: 0 })),
  rounds: [
    [
      { text: 'How do I change the wallpaper?', answers: [getReply('wallpaper')] },
      { text: 'Where do deleted files go?', answers: [getReply('trash')] },
    ],
    [
      { text: 'What does the year dial do?', answers: [getReply('browser')] },
      { text: 'How does the music work?', answers: [getReply('music')] },
    ],
  ],
  answer: getReply,
};

const NOOR: Conversation = {
  id: 'noor',
  name: 'Noor',
  address: 'noor@plumhouse.example',
  startsUnread: true,
  messages: [
    them(5, '19:02', "Mum's birthday is two weeks away and we have no plan"),
    them(5, '19:03', 'And before you say it, a card is not a plan'),
    me(5, '19:20', 'I was going to say a very good card'),
    them(5, '19:21', 'Surprise dinner. My place. She thinks she is coming over to fix my curtains.'),
    me(5, '19:24', 'Are your curtains broken?'),
    them(5, '19:25', 'They will be by then'),
    me(3, '12:10', 'I asked Uncle Sami. He can come, but he cannot keep a secret.'),
    them(3, '12:14', 'Then he gets the wrong time and we call him from the door'),
    me(3, '12:15', 'You are frightening sometimes'),
    them(1, '20:41', 'OK, last big thing: the cake'),
    them(1, '20:42', 'She loves lemon, but Dad always got her the walnut one from the station bakery'),
    them(1, '20:42', 'You choose. I have been staring at this for an hour.'),
  ],
  rounds: [
    [
      { text: 'Lemon. It is her day.', answers: ['Lemon it is', 'I will ask them to put one walnut on top. She will know why.'] },
      { text: "Walnut, like Dad's", answers: ['I hoped you would say that', 'She will cry. Good crying. I am buying napkins.'] },
    ],
    [
      { text: 'I can pick up the cake', answers: ['Saturday at four, and hold it FLAT', 'We do not talk about the cake of last year, but we both remember it'] },
      { text: 'I will bring the music', answers: ['Yes! Her old wedding songs, please', 'And nothing by that band your friend Pip is in. Sorry, Pip.'] },
    ],
    [
      { text: 'What do I tell her until then?', answers: ['That you are busy with work', 'She will believe it. You always look tired.'] },
      { text: 'You are a good sister', answers: ['I know', 'You are not bad either. Do not tell anyone I wrote that.'] },
    ],
  ],
  answer: makeSmallTalk({
    hello: 'Hi! Are you calling about the party or are you hungry?',
    thanks: 'Thank me by being on time',
    question: 'Ask me again after the party, my head is full of cake',
    other: ['Noted. It is on the list, and the list is long.', 'You sound just like Dad', 'Ha! OK, but stay with me, we have a party to plan'],
  }),
};

const RUNA: Conversation = {
  id: 'runa',
  name: 'Runa',
  address: 'runa@northpath.example',
  startsUnread: false,
  messages: [
    them(6, '08:15', 'I found the old lighthouse on a map from 1911'),
    them(6, '08:16', 'It is not on any map after that'),
    me(6, '08:40', 'Maybe because it fell into the sea'),
    them(6, '08:41', 'Or because nobody walked far enough to look'),
    me(6, '08:45', 'How far is far enough?'),
    them(6, '08:46', 'Eleven kilometres. There is a beach halfway, and I will carry the soup.'),
    me(4, '17:30', 'I am in, for the soup'),
    them(4, '17:32', 'Saturday then. The tide is low until two, so we have to be past the rocks by noon.'),
    me(2, '21:05', 'My boots have a hole in them'),
    them(2, '21:07', 'A small hole or a window?'),
    me(2, '21:08', 'A small window'),
    them(1, '18:20', 'I have a spare pair, a bit big. Wear two pairs of socks.'),
    them(1, '18:21', 'Early train or late train? The early one is at 6:52.'),
  ],
  rounds: [
    [
      { text: 'Early train', answers: ['Good. We will have the beach to ourselves.', 'I will wave from the last carriage. Look for the green hood.'] },
      { text: 'Late train, please', answers: ['Fine, but then we walk fast', 'And you carry the soup. Fair is fair.'] },
    ],
    [
      { text: 'What if it rains?', answers: ['Then the lighthouse looks better', 'I packed a sheet of canvas and two bad jokes. We will manage.'] },
      { text: 'What should I bring?', answers: ['A torch, dry socks and something sweet', 'The map says there are 94 steps. The torch is for step 40, where the window is gone.'] },
    ],
    [
      { text: 'Do you think it still stands?', answers: ['A fisherman told me he steers by it on foggy days', 'Nobody steers by a thing that is not there'] },
      { text: 'See you Saturday', answers: ['See you Saturday', 'Sleep early. That was not a joke, that was one of the rules.'] },
    ],
  ],
  answer: makeSmallTalk({
    hello: 'Hey! I am drying the tent in my kitchen. How are you?',
    thanks: 'Any time. You would do the same for me, only slower.',
    question: 'Good question. Let us talk about it on the walk, we have eleven kilometres.',
    other: ['I will write that in the margin of the map', 'You can tell me the long version on the beach', 'Ha. Keep that one for the steep part.'],
  }),
};

const PIP: Conversation = {
  id: 'pip',
  name: 'Pip',
  address: 'pip@tinrooftrio.example',
  startsUnread: false,
  messages: [
    them(8, '23:48', 'are you awake'),
    them(8, '23:48', 'i wrote a song'),
    me(7, '07:30', 'I was not awake. What is it about?'),
    them(7, '11:15', 'the sound a fridge makes when you are home alone'),
    me(7, '11:20', 'So a love song'),
    them(7, '11:21', 'EXACTLY. finally someone gets it'),
    me(4, '16:02', 'I listened to the recording. The quiet part in the middle is lovely.'),
    them(4, '16:05', 'that is where i dropped the microphone'),
    me(4, '16:06', 'Keep it'),
    them(4, '16:06', 'keeping it'),
    them(2, '15:40', 'we play it on friday at the tin roof and it still has no name'),
    them(2, '15:41', 'two ideas: "Cold Light" or "Hum". the drummer wants "Fridge". help'),
  ],
  rounds: [
    [
      { text: 'Cold Light', answers: ['ooh yes. sounds like we own black coats', 'nobody in this band owns a black coat but we can borrow'] },
      { text: 'Hum', answers: ['three letters. fits on the poster AND i can spell it', 'the drummer says it is fine. he said it in a very sad voice'] },
    ],
    [
      { text: 'Can I come on Friday?', answers: ['you are on the list. you ARE the list', 'doors at eight, we start at nine, so really half past nine'] },
      { text: 'Are you nervous?', answers: ['no', 'yes', 'i practised the bow at the end more than the song'] },
    ],
    [
      { text: 'Drop the microphone again', answers: ['on purpose this time. that is called art', 'i will tape a pillow to the floor. art with a budget'] },
      { text: 'You will be great', answers: ['ok now i have something in my eye', 'it is probably the scarf'] },
    ],
  ],
  answer: makeSmallTalk({
    hello: 'hey hey! quick, sing something',
    thanks: 'no problem. i will put you in the thank-yous, very small letters',
    question: 'no idea but i could write a chorus about it',
    other: ['that is a lyric. i am writing that down', 'say it again but slower, i am finding the chord', 'wait the fridge just did a new sound. ok go on'],
  }),
};

const IMANI: Conversation = {
  id: 'imani',
  name: 'Dr. Imani Osei',
  address: 'i.osei@oldharbour-library.example',
  startsUnread: false,
  messages: [
    them(12, '10:00', 'Good morning. "The Lamp Keepers" was due back at the library nine days ago.'),
    me(12, '13:22', 'I am so sorry! I will bring it tomorrow.'),
    them(12, '13:30', 'Thank you. No fine if it comes back with all its pages.'),
    me(11, '16:45', 'I left it at the front desk. There was a folded note inside, at page 112. It is not mine.'),
    them(10, '09:12', 'I have the note here. It is a list of five dates and the word "again" after each one.'),
    them(10, '09:14', 'The paper is much older than your loan, so you are no longer a suspect.'),
    me(10, '09:30', 'I was a suspect?'),
    them(10, '09:31', 'Everyone with an overdue book is a suspect.'),
    me(6, '18:04', 'Did you find out what the dates are?'),
    them(5, '11:40', 'Four of them are nights when the harbour lamp went out. They are in the old newspapers.'),
    them(5, '11:42', 'The fifth date is not in any newspaper, because it is next month. Would you like to help me look into it?'),
  ],
  rounds: [
    [
      { text: 'Of course. Where do we start?', answers: ['With the lending card. Someone borrowed this book on each of the four dates.', 'The name was rubbed out each time, but never quite well enough.'] },
      { text: 'This sounds like a bad idea', answers: ['It is an excellent idea with bad lighting.', 'I will bring a lamp. You only have to bring the curiosity you returned the book with.'] },
    ],
    [
      { text: 'Who borrowed it?', answers: ['The initials are E. H. There was a clockmaker of that name by the harbour.', 'His grandson still has the shop, I believe. Halvard. Do you know him?'] },
      { text: 'Could it be a joke?', answers: ['Then it is a joke someone told slowly, over forty years.', 'I respect that kind of patience. I still want to know the ending.'] },
    ],
    [
      { text: 'I will ask Halvard', answers: ['Please do. Ask about the harbour, not about the note. People tell you more that way.', 'And borrow something while you are here. On time, this time.'] },
      { text: 'Let us watch the lamp together', answers: ['It is in my diary. Bring gloves, the reading room roof is cold at night.', 'I will tell the night guard we are counting owls.'] },
    ],
  ],
  answer: makeSmallTalk({
    hello: 'Good day. The library is open until six, and so am I.',
    thanks: 'You are most welcome. A returned book is thanks enough.',
    question: 'I would rather look that up than guess. Give me a day.',
    other: ['Interesting. I have made a note of it, with the date.', 'There is a book about that. There is always a book about that.', 'I see. Let us keep to the evidence for now.'],
  }),
};

const HALVARD: Conversation = {
  id: 'halvard',
  name: 'Halvard',
  address: 'halvard@harbourclocks.example',
  startsUnread: false,
  messages: [
    me(14, '10:05', "Hello, do you repair old wall clocks? It was my grandfather's and it stopped last winter."),
    them(14, '14:30', 'I do. Bring it lying down, not standing. And bring the key.'),
    me(13, '09:10', 'It is on your counter now. Thank you for looking at it.'),
    them(9, '16:20', 'I have opened it. Nothing is broken. It is only full of dust and one small button.'),
    me(9, '16:31', 'A button?'),
    them(9, '16:33', 'Brown, four holes. From a coat, I think. It lay under the pendulum and stopped it.'),
    me(9, '16:40', 'My grandfather lost a coat button the year I was born. He told that story every Christmas.'),
    them(9, '16:52', 'Then the clock kept it for him.'),
    them(7, '11:05', 'It runs now. Four minutes fast each day, but I am bringing it down slowly.'),
    me(7, '12:00', 'That is wonderful news'),
    them(3, '15:15', 'Ten seconds a day now. That is as honest as a clock of that age can be.'),
    them(3, '15:18', 'One question before I close it. The chime is loud. Shall I soften it?'),
  ],
  rounds: [
    [
      { text: 'Leave it loud, as it was', answers: ['Good. A house should know what time it is.', 'I will warn the neighbours. Yours, not mine.'] },
      { text: 'A little softer, please', answers: ['Then I put felt on the hammer. It can be taken off again.', 'It will sound like it is in the next room.'] },
    ],
    [
      { text: 'What about the button?', answers: ['It is in a small envelope, tied to the key.', 'Or I can put it back where it does no harm. Some things belong inside the clock.'] },
      { text: 'What do I owe you?', answers: ['Forty for the work. Nothing for the button.', 'And you must wind it on Sundays. That is part of the price.'] },
    ],
    [
      { text: 'Was the shop always yours?', answers: ["My grandfather's first. He also looked after the harbour lamp.", 'He never spoke about it much. He only wound the clocks twice on certain nights.'] },
      { text: 'I will collect it on Monday', answers: ['Monday is good. Come before four, the light is better.', 'I will have it ticking when you walk in.'] },
    ],
  ],
  answer: makeSmallTalk({
    hello: 'Good day. One moment, I have a spring between my fingers.',
    thanks: 'It is my work, and I like my work.',
    question: 'Hm. I must take that apart before I can answer it.',
    other: ['Yes. There is no hurry. Clocks taught me that.', 'I read it twice. I will think about it while I polish.', 'Good. I will write it on the ticket.'],
  }),
};

/** All people and stories are invented. */
export const CONVERSATIONS: readonly Conversation[] = [DURIN, NOOR, RUNA, PIP, IMANI, HALVARD];
