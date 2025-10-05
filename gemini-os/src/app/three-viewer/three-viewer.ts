import { Component, ViewChild, ElementRef, AfterViewInit, Input, inject, OnDestroy } from '@angular/core';
import { Window } from '../window-manager';
import { Game } from './game';
import { ChatboxComponent } from './chatbox';
import { ChatManager } from '../chat-manager';
import { LoginScreenComponent } from '../login-screen/login-screen';
import { PlayerAccount } from '../player-data';
import { PlayerAccountService } from '../player-account.service';
import { GameService } from '../game.service';

import { CommonModule } from '@angular/common';
import { InventoryComponent } from '../inventory/inventory';

@Component({
  selector: 'app-three-viewer',
  standalone: true,
  imports: [ChatboxComponent, LoginScreenComponent, CommonModule, InventoryComponent],
  templateUrl: './three-viewer.html',
  styleUrls: ['./three-viewer.scss']
})
export class ThreeViewerComponent implements OnDestroy, AfterViewInit {
  @ViewChild('rendererContainer') set rendererContainer(container: ElementRef) {
    if (container) {
      this.game.setContainer(container.nativeElement);
      this.runRenderLoop();
    }
  }
  @ViewChild(ChatboxComponent) chatboxComponent!: ChatboxComponent;
  @Input() window!: Window;

  game!: Game;
  isLoggedIn: boolean = false;
  loggedInPlayer: PlayerAccount | undefined;
  isPlayerDead: boolean = false;
  private allPlayerAccounts: PlayerAccount[] = [];

  private chatManager = inject(ChatManager);
  private playerAccountService = inject(PlayerAccountService);
  private gameService = inject(GameService);
  private renderLoopHandle: number | undefined;

  @ViewChild('messageDisplay') messageDisplay!: ElementRef<HTMLDivElement>;
  private messageTimeout: any;

  constructor() {
    this.game = this.gameService.getGame();
    this.playerAccountService.playerAccounts$.subscribe(accounts => {
      this.allPlayerAccounts = accounts;
    });
  }

  ngAfterViewInit(): void {
    this.game.showMessage = this.showMessage.bind(this);
  }

  ngOnDestroy(): void {
    if (this.game) {
      this.game.logout();
      this.game.unsetContainer();
    }
    if (this.renderLoopHandle) {
      cancelAnimationFrame(this.renderLoopHandle);
    }
  }

  onLoggedIn(player: PlayerAccount) {
    this.isLoggedIn = true;
    this.loggedInPlayer = player;
    this.game.login(player);
  }

  respawn() {
    if (this.loggedInPlayer) {
      this.game.login(this.loggedInPlayer);
      this.isPlayerDead = false;
    }
  }

  private runRenderLoop() {
    if (this.game) {
      this.game.render();
      if (this.game.playerCharacter?.isDead) {
        this.isPlayerDead = true;
      }
    } else {
      this.isPlayerDead = false;
    }
    this.renderLoopHandle = requestAnimationFrame(() => this.runRenderLoop());
  }

  showMessage(message: string) {
    if (this.messageDisplay) {
      clearTimeout(this.messageTimeout);
      this.messageDisplay.nativeElement.textContent = message;
      this.messageDisplay.nativeElement.style.display = 'block';
      this.messageTimeout = setTimeout(() => {
        this.messageDisplay.nativeElement.style.display = 'none';
      }, 5000);
    }
  }

  onCanvasClick(event: MouseEvent) {
    if (!this.game || this.isPlayerDead) {
      return;
    }
    const clickedPlayer = this.game.onCanvasClick(event);
    if (clickedPlayer) {
      this.chatboxComponent.startDialog(clickedPlayer);
    }
  }
}
