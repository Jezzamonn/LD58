import { Component, inject, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PlayerAccountService } from '../player-account.service';
import { PlayerAccount, Inventory } from '../player-data';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-inventory',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './inventory.html',
  styleUrl: './inventory.scss',
})
export class InventoryComponent implements OnInit, OnDestroy {
  private playerAccountService = inject(PlayerAccountService);
  playerInventory: Inventory | undefined;
  private playerSubscription: Subscription | undefined;

  ngOnInit() {
    this.playerSubscription = this.playerAccountService.currentPlayerAccount$.subscribe(
      (account: PlayerAccount | undefined) => {
        if (account) {
          this.playerInventory = account.inventory;
        } else {
          this.playerInventory = undefined;
        }
      }
    );
  }

  ngOnDestroy() {
    this.playerSubscription?.unsubscribe();
  }
}