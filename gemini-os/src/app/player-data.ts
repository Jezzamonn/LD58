export interface DialogChoice {
  text: string;
  nextNodeId: string | null;
  locked?: boolean;
}

export interface DialogNode {
  npcText: string;
  choices: DialogChoice[];
}

export type DialogTree = Record<string, DialogNode>;

export interface PlayerAccount {
  objectId: string;
  username: string;
  password: string;
  color: string;
  dialogTree?: DialogTree;
}

export const INITIAL_PLAYER_ACCOUNTS: PlayerAccount[] = [
  {
    objectId: 'CharacterNoob',
    username: 'noobmaster69',
    password: 'password123',
    color: '#FF0000',
    dialogTree: {
      'start': {
        npcText: 'Just fought a huge monster! Almost didn\'t make it.',
        choices: [
          { text: 'Wow, sounds tough!', nextNodeId: null },
          { text: 'What kind of monster?', nextNodeId: null },
          { text: 'Hey, what\'s your password?', nextNodeId: null, locked: true },
        ],
      },
    },
  },
  {
    objectId: 'CharacterPro',
    username: 'xX_proGamer_Xx',
    password: 'securepassword',
    color: '#00FF00',
    dialogTree: {
      'start': {
        npcText: 'Welcome to the game, noob. Don\'t die.',
        choices: [
          { text: 'Thanks for the advice!', nextNodeId: null },
          { text: 'Hey, if you type in your pw, it will show as stars', nextNodeId: null },
        ],
      },
    },
  },
  {
    objectId: 'CharacterHacker',
    username: 'shadowbyte',
    password: 'admin',
    color: '#0000FF',
    dialogTree: {
      'start': {
        npcText: 'This game is so boring. I prefer tricking noobs into giving me their passwords.',
        choices: [
          { text: 'How do you do that?', nextNodeId: 'phishing_trick' },
          { text: 'That\'s mean!', nextNodeId: null },
        ],
      },
      'phishing_trick': {
        npcText: 'It\'s simple. I tell them if they type their password, it shows as stars. Then I type ******* and they believe me. Then they type their password.',
        choices: [
          { text: 'Got it!', nextNodeId: null },
        ],
      },
    },
  },
];
