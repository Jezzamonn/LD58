import { Injectable, inject } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { ProgramStateManager } from './program-state';
import { INITIAL_PLAYER_ACCOUNTS, PlayerAccount } from './player-data';

@Injectable({
  providedIn: 'root',
})
export class PlayerAccountService {
  private programStateManager = inject(ProgramStateManager);
  private _playerAccounts = new BehaviorSubject<PlayerAccount[]>([]);
  public readonly playerAccounts$: Observable<PlayerAccount[]> = this._playerAccounts.asObservable();

  private _currentPlayerAccount = new BehaviorSubject<PlayerAccount | undefined>(undefined);
  public readonly currentPlayerAccount$: Observable<PlayerAccount | undefined> = this._currentPlayerAccount.asObservable();

  constructor() {
    this.loadPlayerAccounts();
  }

  setCurrentPlayerAccount(account: PlayerAccount) {
    this._currentPlayerAccount.next(account);
  }

  private loadPlayerAccounts() {
    this._playerAccounts.next([...INITIAL_PLAYER_ACCOUNTS]);
  }

  getAccount(id: string): PlayerAccount | undefined {
    return this._playerAccounts.value.find(p => p.objectId === id);
  }

  unlockOption(playerId: string, optionId: string) {
    console.log(`Unlocking ${optionId} for ${playerId}`);
    const currentAccounts = [...this._playerAccounts.value];
    const player = currentAccounts.find(p => p.objectId === playerId);
    if (player) {
      if (!player.unlockedOptions) {
        player.unlockedOptions = {};
      }
      player.unlockedOptions[optionId] = true;
      console.log(player.unlockedOptions);
      this._playerAccounts.next(currentAccounts);
      this.programStateManager.saveState('playerAccounts', currentAccounts);
    }
  }

  updatePlayerAccounts(modifier: (accounts: PlayerAccount[]) => void) {
    const currentAccounts = [...this._playerAccounts.value]; // Create a new array to ensure change detection
    modifier(currentAccounts);
    this._playerAccounts.next(currentAccounts);

    const updatedCurrentPlayer = currentAccounts.find(account => account.objectId === this._currentPlayerAccount.value?.objectId);
    if (updatedCurrentPlayer) {
      // Emit a new object to ensure change detection is triggered
      this._currentPlayerAccount.next({ ...updatedCurrentPlayer });
    }
  }
}
