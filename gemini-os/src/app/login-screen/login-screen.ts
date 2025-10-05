import { Component, EventEmitter, Output, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ProgramStateManager } from '../program-state';
import { INITIAL_PLAYER_ACCOUNTS, PlayerAccount } from '../player-data';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-login-screen',
  standalone: true,
  imports: [FormsModule, CommonModule],
  templateUrl: './login-screen.html',
  styleUrl: './login-screen.scss',
})
export class LoginScreenComponent {
  @Output() loggedIn = new EventEmitter<PlayerAccount>();

  username = '';
  password = '';
  errorMessage = '';
  isNewAccount = false;

  private programStateManager = inject(ProgramStateManager);
  private playerAccounts: PlayerAccount[] = [];

  ngOnInit() {
    this.loadPlayerAccounts();
  }

  loadPlayerAccounts() {
    const savedAccounts = this.programStateManager.loadState('playerAccounts');
    if (savedAccounts) {
      this.playerAccounts = savedAccounts;
    } else {
      this.playerAccounts = [...INITIAL_PLAYER_ACCOUNTS];
      this.programStateManager.saveState('playerAccounts', this.playerAccounts);
    }
  }

  onLogin() {
    const account = this.playerAccounts.find(
      (acc) => acc.username === this.username && acc.password === this.password
    );

    if (account) {
      this.loggedIn.emit(account);
    } else {
      this.errorMessage = 'Invalid username or password.';
    }
  }

  onCreateAccount() {
    if (!this.username || !this.password) {
      this.errorMessage = 'Username and password cannot be empty.';
      return;
    }

    if (this.playerAccounts.some((acc) => acc.username === this.username)) {
      this.errorMessage = 'Username already exists.';
      return;
    }

    const newAccount: PlayerAccount = {
      objectId: 'PlayerCharacter',
      username: this.username,
      password: this.password,
    };
    this.playerAccounts.push(newAccount);
    this.programStateManager.saveState('playerAccounts', this.playerAccounts);
    this.loggedIn.emit(newAccount);
  }

  toggleNewAccountMode() {
    this.isNewAccount = !this.isNewAccount;
    this.errorMessage = '';
  }
}
