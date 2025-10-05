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

  constructor() {
    this.loadPlayerAccounts();
  }

  private loadPlayerAccounts() {
    const savedAccounts = this.programStateManager.loadState('playerAccounts');
    if (savedAccounts) {
      this._playerAccounts.next(savedAccounts);
    } else {
      this._playerAccounts.next([...INITIAL_PLAYER_ACCOUNTS]);
      this.programStateManager.saveState('playerAccounts', this._playerAccounts.value);
    }
  }

  updatePlayerAccounts(modifier: (accounts: PlayerAccount[]) => void) {
    const currentAccounts = this._playerAccounts.value;
    modifier(currentAccounts);
    this._playerAccounts.next(currentAccounts);
    this.programStateManager.saveState('playerAccounts', currentAccounts);
  }
}
