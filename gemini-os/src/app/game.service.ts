import { Injectable, inject } from '@angular/core';
import { Game } from './three-viewer/game';
import { PlayerAccountService } from './player-account.service';
import { PlayerAccount } from './player-data';

@Injectable({
  providedIn: 'root'
})
export class GameService {
  public game: Game | undefined;
  private playerAccountService = inject(PlayerAccountService);
  private initializePromise: Promise<void> | undefined;

  public getGame(): Game {
    if (!this.game) {
      this.game = new Game();
      this.initializeGame(); // Initialize immediately
    }
    return this.game;
  }

  private initializeGame(): Promise<void> {
    if (this.initializePromise) {
      return this.initializePromise;
    }
    this.initializePromise = this._initializeGame();
    return this.initializePromise;
  }

  private async _initializeGame(): Promise<void> {
    // The game is created in getGame, so this.game is defined.
    await this.game!.initialize(this.playerAccountService);
  }
}