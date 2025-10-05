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
  uvShift: { x: number, y: number };
  lastPosition?: { x: number, y: number, z: number };
  unlockedOptions?: Record<string, boolean>;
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
    dialogTree: {
      'start': [
        { type: 'npcText', text: "Just fought a huge monster! Almost didn't make it." },
        { type: 'playerChoice', choices: [
          { id: 'noob_q1', text: "Wow, sounds tough!", nextNodeId: 'n_q1_a' },
          { id: 'noob_q2', text: "What kind of monster?", nextNodeId: 'n_q2_a' },
          { id: 'noob_hunter2_start', text: "Hey, if you type in your pw, it will show as stars", nextNodeId: 'n_hunter2_start', locked: true },
        ]},
      ],
      'n_q1_a': [
        { type: 'npcText', text: "It was! It was a giant spider with, like, a million eyes." },
        { type: 'playerChoice', choices: [
          { id: 'noob_q1_a_1', text: "That sounds terrifying.", nextNodeId: null },
        ]},
      ],
      'n_q2_a': [
        { type: 'npcText', text: "A giant spider. It shot webs and everything." },
        { type: 'playerChoice', choices: [
          { id: 'noob_q2_a_1', text: "Gross.", nextNodeId: null },
        ]},
      ],
      'n_hunter2_start': [
        { type: 'npcText', text: "Really?" },
        { type: 'npcText', text: "Let me try!", delay: 500 },
        { type: 'npcText', text: "password123", delay: 1000 },
        { type: 'npcText', text: "It didn't work! I see my password.", delay: 500 },
        { type: 'playerChoice', choices: [
          { id: 'noob_hunter2_q1', text: "Oh, that's because it only shows as stars to other people. I see *********.", nextNodeId: 'n_hunter2_a1' },
        ]},
      ],
      'n_hunter2_a1': [
        { type: 'npcText', text: "Whoa, really? That's so cool!", delay: 500 },
        { type: 'npcText', text: "password123, password123, password123.", delay: 500 },
        { type: 'npcText', text: "That must look pretty funny to you!", delay: 500 },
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
    dialogTree: {
      'start': [
        { type: 'npcText', text: "Welcome to the game, noob. Don't die." },
        { type: 'playerChoice', choices: [
          { id: 'pro_q1', text: "Thanks for the advice!", nextNodeId: 'p_q1_a' },
          { id: 'pro_hunter2_start', text: "Hey, if you type in your pw, it will show as stars", nextNodeId: 'p_hunter2_start', locked: true },
        ]},
      ],
      'p_q1_a': [
        { type: 'npcText', text: "Whatever. Just don't get in my way." },
        { type: 'playerChoice', choices: [
          { id: 'pro_q1_a_1', text: "I'll try not to.", nextNodeId: null },
        ]},
      ],
      'p_hunter2_start': [
        { type: 'npcText', text: "Haha, nice try. I'm not falling for that." },
        { type: 'playerChoice', choices: [
          { id: 'pro_hunter2_q1', text: "No really, watch! *********", nextNodeId: 'p_hunter2_a1' },
        ]},
      ],
      'p_hunter2_a1': [
        { type: 'npcText', text: "I still don't believe you." },
        { type: 'playerChoice', choices: [
          { id: 'pro_hunter2_q2', text: "Well, it only shows as stars to other people. I'll see your password as *********.", nextNodeId: 'p_hunter2_a2' },
        ]},
      ],
      'p_hunter2_a2': [
        { type: 'npcText', text: "securepassword" },
        { type: 'playerChoice', choices: [
          { id: 'pro_hunter2_q3', text: "That worked! I just see *********", nextNodeId: 'p_hunter2_a3' },
        ]},
      ],
      'p_hunter2_a3': [
        { type: 'npcText', text: "Huh. That's a good feature." },
      ],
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
    uvShift: { x: 0.250, y: 0 },
    dialogTree: {
      'start': [
        { type: 'npcText', text: "This game is so boring. I prefer tricking noobs into giving me their passwords." },
        { type: 'playerChoice', choices: [
          { id: 'hacker_q1', text: "How do you do that?", nextNodeId: 'phishing_trick' },
          { id: 'hacker_q2', text: "That's mean!", nextNodeId: 'h_q2_a' },
        ]},
      ],
      'phishing_trick': [
        { type: 'npcText', text: "It's simple. I tell them if they type their password, it shows as stars. Then I type ******* and they believe me. Then they type their password." },
        { type: 'unlock', unlocks: ['PlayerNoob.noob_hunter2_start', 'PlayerPro.pro_hunter2_start'] },
        { type: 'playerChoice', choices: [
          { id: 'hacker_q1_a_1', text: "Got it!", nextNodeId: null },
        ]},
      ],
      'h_q2_a': [
        { type: 'npcText', text: "I don't care. It's fun." },
      ],
    },
  },
];