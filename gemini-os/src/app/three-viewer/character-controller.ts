import { Character } from './character';
import { World } from './world';
import { PlayerAccountService } from '../player-account.service';
import { Monster } from './monster';

export interface CharacterController {
  update(timeStep: number): void;
  // Potentially other methods for handling input, events, etc.
}
