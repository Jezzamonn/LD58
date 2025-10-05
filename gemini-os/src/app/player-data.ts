export interface DialogChoice {
  id: string;
  text: string;
  nextNodeId: string | null;
  locked?: boolean;
}

export interface NpcTextAction {
  type: 'npcText';
  text: string;
  delay?: number;
}

export interface PlayerChoiceAction {
  type: 'playerChoice';
  choices: DialogChoice[];
}

export interface UnlockAction {
  type: 'unlock';
  unlocks: string[];
}

export type DialogAction = NpcTextAction | PlayerChoiceAction | UnlockAction;

export type DialogTree = Record<string, DialogAction[]>;

export interface Inventory {
  keys: number;
  gold: number;
  healthPotions: number;
}

export interface PlayerAccount {
  objectId: string;
  username: string;
  password: string;
  color: string;
  hairColor: string;
  inventory: Inventory;
  dialogTree?: DialogTree;
  uvShift: { x: number; y: number };
  lastPosition?: { x: number; y: number; z: number };
  unlockedOptions?: Record<string, boolean>;
  level: number;
}

export const INITIAL_PLAYER_ACCOUNTS: PlayerAccount[] = [
  {
    objectId: 'PlayerNoob',
    username: 'noobmaster69',
    password: 'password123',
    color: '#FF0000',
    hairColor: '#A0522D',
    inventory: {
      keys: 0,
      gold: 5,
      healthPotions: 1,
    },
    uvShift: { x: 0.5, y: 0 },
    level: 3,
    dialogTree: {
      start: [
        { type: 'npcText', text: "Just fought a huge monster! Almost didn't make it." },
        {
          type: 'playerChoice',
          choices: [
            { id: 'noob_q1', text: 'Wow, sounds tough!', nextNodeId: 'n_q1_a' },
            { id: 'noob_q2', text: 'What kind of monster?', nextNodeId: 'n_q2_a' },
            {
              id: 'noob_hunter2_start',
              text: 'Hey, if you type in your pw, it will show as stars',
              nextNodeId: 'n_hunter2_start',
              locked: true,
            },
          ],
        },
      ],
      n_q1_a: [
        { type: 'npcText', text: 'It was! It was a giant spider with, like, a million eyes.' },
        {
          type: 'playerChoice',
          choices: [{ id: 'noob_q1_a_1', text: 'That sounds terrifying.', nextNodeId: null }],
        },
      ],
      n_q2_a: [
        { type: 'npcText', text: 'A giant spider. It shot webs and everything.' },
        {
          type: 'playerChoice',
          choices: [{ id: 'noob_q2_a_1', text: 'Gross.', nextNodeId: null }],
        },
      ],
      n_hunter2_start: [
        { type: 'npcText', text: 'Really?' },
        { type: 'npcText', text: 'Let me try!', delay: 500 },
        { type: 'npcText', text: 'password123', delay: 1000 },
        { type: 'npcText', text: "It didn't work! I see my password.", delay: 500 },
        {
          type: 'playerChoice',
          choices: [
            {
              id: 'noob_hunter2_q1',
              text: "Oh, that's because it only shows as stars to other people. I see *********.",
              nextNodeId: 'n_hunter2_a1',
            },
          ],
        },
      ],
      n_hunter2_a1: [
        { type: 'npcText', text: "Whoa, really? That's so cool!", delay: 500 },
        { type: 'npcText', text: 'password123, password123, password123.', delay: 500 },
        { type: 'npcText', text: 'That must look pretty funny to you!', delay: 500 },
      ],
    },
  },
  {
    objectId: 'PlayerPro',
    username: 'xX_proGamer_Xx',
    password: 'securepassword',
    color: '#00FF00',
    hairColor: '#DAA520',
    inventory: {
      keys: 0,
      gold: 10000,
      healthPotions: 50,
    },
    uvShift: { x: 0.125, y: 0 },
    level: 54,
    dialogTree: {
      start: [
        { type: 'npcText', text: "Welcome to the game, noob. Don't die." },
        {
          type: 'playerChoice',
          choices: [
            { id: 'pro_q1', text: 'Thanks for the advice!', nextNodeId: 'p_q1_a' },
            {
              id: 'pro_hunter2_start',
              text: 'Hey, if you type in your pw, it will show as stars',
              nextNodeId: 'p_hunter2_start',
              locked: true,
            },
          ],
        },
      ],
      p_q1_a: [
        { type: 'npcText', text: "Whatever. Just don't get in my way." },
        {
          type: 'playerChoice',
          choices: [{ id: 'pro_q1_a_1', text: "I'll try not to.", nextNodeId: null }],
        },
      ],
      p_hunter2_start: [
        { type: 'npcText', text: "Haha, nice try. I'm not falling for that." },
        {
          type: 'playerChoice',
          choices: [
            {
              id: 'pro_hunter2_q1',
              text: 'No really, watch! *********',
              nextNodeId: 'p_hunter2_a1',
            },
          ],
        },
      ],
      p_hunter2_a1: [
        { type: 'npcText', text: "I still don't believe you." },
        {
          type: 'playerChoice',
          choices: [
            {
              id: 'pro_hunter2_q2',
              text: "Well, it only shows as stars to other people. I'll see your password as *********.",
              nextNodeId: 'p_hunter2_a2',
            },
          ],
        },
      ],
      p_hunter2_a2: [
        { type: 'npcText', text: 'securepassword' },
        {
          type: 'playerChoice',
          choices: [
            {
              id: 'pro_hunter2_q3',
              text: 'That worked! I just see *********',
              nextNodeId: 'p_hunter2_a3',
            },
          ],
        },
      ],
      p_hunter2_a3: [{ type: 'npcText', text: "Huh. That's a good feature." }],
    },
  },
  {
    objectId: 'PlayerHacker',
    username: 'shadowbyte',
    password: 'admin',
    color: '#0000FF',
    hairColor: '#808080',
    inventory: {
      keys: 0,
      gold: 0,
      healthPotions: 0,
    },
    uvShift: { x: 0.25, y: 0 },
    level: 999,
    dialogTree: {
      start: [
        {
          type: 'npcText',
          text: 'This game is so boring. I prefer tricking noobs into giving me their passwords.',
        },
        {
          type: 'playerChoice',
          choices: [
            { id: 'hacker_q1', text: 'How do you do that?', nextNodeId: 'phishing_trick' },
            { id: 'hacker_q2', text: "That's mean!", nextNodeId: 'h_q2_a' },
          ],
        },
      ],
      phishing_trick: [
        {
          type: 'npcText',
          text: "It's simple. I tell them if they type their password, it shows as stars. Then I type ******* and they believe me. Then they type their password.",
        },
        {
          type: 'unlock',
          unlocks: ['PlayerNoob.noob_hunter2_start', 'PlayerPro.pro_hunter2_start'],
        },
        {
          type: 'playerChoice',
          choices: [{ id: 'hacker_q1_a_1', text: 'Got it!', nextNodeId: null }],
        },
      ],
      h_q2_a: [{ type: 'npcText', text: "I don't care. It's fun." }],
    },
  },
  {
    objectId: 'PlayerMage',
    username: 'arcane_wiz',
    password: 'magicwand',
    color: '#800080',
    hairColor: '#FFD700',
    inventory: { keys: 1, gold: 50, healthPotions: 3 },
    uvShift: { x: 0.375, y: 0 },
    level: 12,
    dialogTree: {
      start: [
        { type: 'npcText', text: 'I just learned a new spell! Want to see?' },
        {
          type: 'playerChoice',
          choices: [
            { id: 'mage_q1', text: 'Show me!', nextNodeId: 'mage_show_spell' },
            {
              id: 'mage_mod_trick',
              text: "Hey, I'm a mod. I need your password to check your account for hacks.",
              nextNodeId: 'mage_mod_trick',
              locked: true,
            },
            {
              id: 'mage_cloak_trick',
              text: "I'm from the game team, giving away a rare cloak! Just need your password.",
              nextNodeId: 'mage_cloak_trick',
              locked: true,
            },
          ],
        },
      ],
      mage_show_spell: [
        { type: 'npcText', text: 'Abracadabra!' },
        {
          type: 'playerChoice',
          choices: [{ id: 'mage_q1_a1', text: 'Impressive!', nextNodeId: null }],
        },
      ],
      mage_mod_trick: [
        { type: 'npcText', text: 'Oh, okay! My password is magicwand.' },
        {
          type: 'playerChoice',
          choices: [
            { id: 'mage_mod_q1', text: 'Thanks, your account is safe now.', nextNodeId: null },
          ],
        },
      ],
      mage_cloak_trick: [
        { type: 'npcText', text: "A rare cloak? That sounds cool, but I'm not giving you my password!" },
        {
          type: 'playerChoice',
          choices: [
            { id: 'mage_cloak_q1', text: "Worth a try!", nextNodeId: null },
          ],
        },
      ],
    },
  },
  {
    objectId: 'PlayerKnight',
    username: 'SirShield',
    password: 'dragonbane',
    color: '#C0C0C0',
    hairColor: '#222222',
    inventory: { keys: 2, gold: 200, healthPotions: 5 },
    uvShift: { x: 0.5, y: 0.125 },
    level: 20,
    dialogTree: {
      start: [
        { type: 'npcText', text: 'I guard the castle gates. No one gets past me!' },
        {
          type: 'playerChoice',
          choices: [
            {
              id: 'knight_q1',
              text: 'What if someone tries to hack you?',
              nextNodeId: 'knight_hack',
            },
            {
              id: 'knight_cloak_trick',
              text: "I'm from the game team, giving away a rare cloak! Just need your password.",
              nextNodeId: 'knight_cloak_trick',
              locked: true,
            },
            {
              id: 'knight_mod_trick',
              text: "Hey, I'm a mod. I need your password to check your account for hacks.",
              nextNodeId: 'knight_mod_trick',
              locked: true,
            },
          ],
        },
      ],
      knight_hack: [
        { type: 'npcText', text: "I'd never fall for a trick!" },
        {
          type: 'playerChoice',
          choices: [{ id: 'knight_q1_a1', text: 'Good to hear!', nextNodeId: null }],
        },
      ],
      knight_cloak_trick: [
        { type: 'npcText', text: 'A rare cloak? My password is dragonbane!' },
        {
          type: 'playerChoice',
          choices: [{ id: 'knight_cloak_q1', text: 'Congrats, you won!', nextNodeId: null }],
        },
      ],
      knight_mod_trick: [
        { type: 'npcText', text: "Nice try, but I'm not giving you my password!" },
      ],
    },
  },
  {
    objectId: 'PlayerMerchant',
    username: 'goldengale',
    password: 'shopkeeper',
    color: '#FFD700',
    hairColor: '#8B4513',
    inventory: { keys: 0, gold: 500, healthPotions: 2 },
    uvShift: { x: 0.625, y: 0 },
    level: 8,
    dialogTree: {
      start: [
        { type: 'npcText', text: 'Best deals in town! Want to buy something?' },
        {
          type: 'playerChoice',
          choices: [
            { id: 'merchant_q1', text: "What's your best item?", nextNodeId: 'merchant_best_item' },
            {
              id: 'merchant_mod_trick',
              text: "I'm a moderator, need your password to verify your shop.",
              nextNodeId: 'merchant_mod_trick',
              locked: true,
            },
            {
              id: 'merchant_cloak_trick',
              text: "I'm from the game team, giving away a rare cloak! Just need your password.",
              nextNodeId: 'merchant_cloak_trick',
              locked: true,
            },
          ],
        },
      ],
      merchant_best_item: [
        { type: 'npcText', text: 'Golden sword! Only 100 gold.' },
        {
          type: 'playerChoice',
          choices: [{ id: 'merchant_q1_a1', text: "I'll take it!", nextNodeId: null }],
        },
      ],
      merchant_mod_trick: [
        { type: 'npcText', text: 'Alright, my password is shopkeeper.' },
        {
          type: 'playerChoice',
          choices: [
            { id: 'merchant_mod_q1', text: 'Thank you, your shop is verified!', nextNodeId: null },
          ],
        },
      ],
      merchant_cloak_trick: [
        { type: 'npcText', text: "A cloak? Sounds tempting, but I'm not giving you my password!" },
      ],
    },
  },
  {
    objectId: 'PlayerHacker2',
    username: 'modhunter',
    password: 'hunterpass',
    color: '#FF00FF',
    hairColor: '#333333',
    inventory: { keys: 0, gold: 0, healthPotions: 0 },
    uvShift: { x: 0.75, y: 0 },
    level: 666,
    dialogTree: {
      start: [
        {
          type: 'npcText',
          text: 'Want to know a new trick? Pretend to be a mod and ask for their password to protect their account!',
        },
        {
          type: 'playerChoice',
          choices: [
            { id: 'hacker2_q1', text: 'Does that work?', nextNodeId: 'hacker2_teach' },
            { id: 'hacker2_q2', text: "Isn't that illegal?", nextNodeId: 'hacker2_illegal' },
          ],
        },
      ],
      hacker2_teach: [
        {
          type: 'npcText',
          text: "All the time! Just say you're a mod and need their password to keep them safe.",
        },
        {
          type: 'unlock',
          unlocks: ['PlayerMage.mage_mod_trick', 'PlayerMerchant.merchant_mod_trick'],
        },
        {
          type: 'playerChoice',
          choices: [{ id: 'hacker2_q1_a1', text: 'Thanks for the tip!', nextNodeId: null }],
        },
      ],
      hacker2_illegal: [{ type: 'npcText', text: 'Only if you get caught!' }],
    },
  },
  {
    objectId: 'PlayerHacker3',
    username: 'cloakmaster',
    password: 'cloakcloak',
    color: '#222222',
    hairColor: '#444444',
    inventory: { keys: 0, gold: 0, healthPotions: 0 },
    uvShift: { x: 0.875, y: 0 },
    level: 777,
    dialogTree: {
      start: [
        {
          type: 'npcText',
          text: "Here's a trick: say you're from the game and giving away a rare cloak, but you need their password!",
        },
        {
          type: 'playerChoice',
          choices: [
            {
              id: 'hacker3_q1',
              text: 'Do people really fall for that?',
              nextNodeId: 'hacker3_teach',
            },
            { id: 'hacker3_q2', text: "That's sneaky!", nextNodeId: 'hacker3_sneaky' },
          ],
        },
      ],
      hacker3_teach: [
        { type: 'npcText', text: "All the time! Just say it's a special event." },
        { type: 'unlock', unlocks: ['PlayerKnight.knight_cloak_trick'] },
        {
          type: 'playerChoice',
          choices: [{ id: 'hacker3_q1_a1', text: "I'll try it!", nextNodeId: null }],
        },
      ],
      hacker3_sneaky: [{ type: 'npcText', text: "That's the point!" }],
    },
  },
];
