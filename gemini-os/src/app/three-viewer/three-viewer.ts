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

@Component({
  selector: 'app-three-viewer',
  standalone: true,
  imports: [ChatboxComponent, LoginScreenComponent, CommonModule],
  templateUrl: './three-viewer.html',
  styleUrls: ['./three-viewer.scss']
})
export class ThreeViewerComponent implements AfterViewInit, OnDestroy {
  @ViewChild('rendererContainer') rendererContainer!: ElementRef;
  @ViewChild(ChatboxComponent) chatboxComponent!: ChatboxComponent;
  @Input() window!: Window;

  game!: Game;
  isLoggedIn: boolean = false;
  loggedInPlayer: PlayerAccount | undefined;
  private allPlayerAccounts: PlayerAccount[] = [];

  private chatManager = inject(ChatManager);
  private playerAccountService = inject(PlayerAccountService);
  private gameService = inject(GameService);
  private renderLoopHandle: number | undefined;

  constructor() {
    this.playerAccountService.playerAccounts$.subscribe(accounts => {
      this.allPlayerAccounts = accounts;
    });
  }

  ngAfterViewInit(): void {
    // Game is initialized after successful login
  }

  ngOnDestroy(): void {
    if (this.game) {
      this.game.unsetContainer();
    }
    if (this.renderLoopHandle) {
      cancelAnimationFrame(this.renderLoopHandle);
    }
  }

  onLoggedIn(player: PlayerAccount) {
    this.isLoggedIn = true;
    this.loggedInPlayer = player;
    setTimeout(async () => {
      await this.gameService.initializeGame(player);
      this.game = this.gameService.getGame();
      this.game.setContainer(this.rendererContainer.nativeElement);
      this.runRenderLoop();
    });
  }

  private runRenderLoop() {
    if (this.game) {
      this.game.render();
      this.renderLoopHandle = requestAnimationFrame(() => this.runRenderLoop());
    }
  }

  onCanvasClick(event: MouseEvent) {
    if (!this.game) {
      return;
    }
    const clickedPlayer = this.game.onCanvasClick(event);
    if (clickedPlayer) {
      this.chatboxComponent.startDialog(clickedPlayer);
    }
  }
}
