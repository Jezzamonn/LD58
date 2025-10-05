import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnDestroy, inject, Input } from '@angular/core';
import { ChatManager, ChatMessage } from '../chat-manager';
import { Subscription } from 'rxjs';
import { CommonModule } from '@angular/common';
import { PlayerAccount } from '../player-data';

@Component({
  selector: 'app-chatbox',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './chatbox.html',
  styleUrl: './chatbox.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChatboxComponent implements OnDestroy {
  @Input() loggedInPlayer: PlayerAccount | undefined;

  messages: ChatMessage[] = [];
  isOpen = false;
  copiedMessage: ChatMessage | null = null;
  responseOptions: string[] = ["Hi!", "Goodbye"];
  showResponseOptions: boolean = false;

  private chatManager = inject(ChatManager);
  private cdr = inject(ChangeDetectorRef);
  private subscription: Subscription;

  constructor() {
    this.subscription = this.chatManager.messages$.subscribe(message => {
      this.messages.push(message);
      if (this.messages.length > 7) {
        this.messages.shift();
      }
      this.isOpen = true;
      this.showResponseOptions = true;
      this.cdr.markForCheck();
    });
  }

  ngOnDestroy() {
    this.subscription.unsubscribe();
  }

  copyMessage(message: ChatMessage) {
    const text = `${message.username}: ${message.message}`;
    navigator.clipboard.writeText(text).then(() => {
      this.copiedMessage = message;
      this.cdr.markForCheck();
      setTimeout(() => {
        this.copiedMessage = null;
        this.cdr.markForCheck();
      }, 2000);
    });
  }

  selectResponse(response: string) {
    this.chatManager.publishMessage({
      username: this.loggedInPlayer?.username || 'Player',
      message: response,
      color: '#FFFFFF',
    });
    this.showResponseOptions = false;
    this.cdr.markForCheck();
  }
}
