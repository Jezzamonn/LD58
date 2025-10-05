export interface PlayerAccount {
  objectId: string;
  username: string;
  password: string;
}

export const INITIAL_PLAYER_ACCOUNTS: PlayerAccount[] = [
  {
    objectId: 'CharacterNoob',
    username: 'noobmaster69',
    password: 'password123'
  },
  {
    objectId: 'CharacterPro',
    username: 'xX_proGamer_Xx',
    password: 'securepassword'
  },
  {
    objectId: 'CharacterHacker',
    username: 'shadowbyte',
    password: 'admin'
  }
];
