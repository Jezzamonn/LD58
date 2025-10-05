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
    }
    return this.game;
  }

  public initializeGame(player: PlayerAccount): Promise<void> {
    if (this.initializePromise) {
      return this.initializePromise;
    }
    this.initializePromise = this._initializeGame(player);
    return this.initializePromise;
  }

  private async _initializeGame(player: PlayerAccount): Promise<void> {
    const game = this.getGame();
    await game.initialize(this.playerAccountService, player.objectId);
  }
}