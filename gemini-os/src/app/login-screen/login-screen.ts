import { Component, EventEmitter, Output, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { PlayerAccount } from '../player-data';
import { CommonModule } from '@angular/common';
import { PlayerAccountService } from '../player-account.service';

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

  private playerAccountService = inject(PlayerAccountService);

  onLogin() {
    this.playerAccountService.playerAccounts$.subscribe(accounts => {
      const account = accounts.find(
        (acc) => acc.username === this.username && acc.password === this.password
      );

      if (account) {
        this.playerAccountService.setCurrentPlayerAccount(account);
        this.loggedIn.emit(account);
      } else {
        this.errorMessage = 'Invalid username or password.';
      }
    });
  }

  onCreateAccount() {
    if (!this.username || !this.password) {
      this.errorMessage = 'Username and password cannot be empty.';
      return;
    }

    this.playerAccountService.playerAccounts$.subscribe(accounts => {
      if (accounts.some((acc) => acc.username === this.username)) {
        this.errorMessage = 'Username already exists.';
        return;
      }

      const numAccounts = accounts.length;
      const newAccount: PlayerAccount = {
        objectId: `Player${numAccounts}`,
        username: this.username,
        password: this.password,
        color: '#FFFFFF',
        hairColor: this.generateRandomHexColor(), // Random hair color for new accounts
        uvShift: { x: (numAccounts % 8) * 0.125, y: Math.floor(numAccounts / 8) * 0.125 },
        inventory: {
          keys: 0,
          gold: 0,
          healthPotions: 0,
        },
      };

      this.playerAccountService.updatePlayerAccounts(currentAccounts => {
        currentAccounts.push(newAccount);
      });
      this.playerAccountService.setCurrentPlayerAccount(newAccount);
      this.loggedIn.emit(newAccount);
    });
  }

  private generateRandomHexColor(): string {
    return '#' + Math.floor(Math.random() * 16777215).toString(16).padStart(6, '0');
  }

  toggleNewAccountMode() {
    this.isNewAccount = !this.isNewAccount;
    this.errorMessage = '';
  }
}
