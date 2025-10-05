import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnDestroy, inject, Input } from '@angular/core';
import { ChatManager, ChatMessage } from '../chat-manager';
import { Subscription } from 'rxjs';
import { CommonModule } from '@angular/common';
import { PlayerAccount, DialogNode, DialogChoice } from '../player-data';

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
  responseOptions: DialogChoice[] = [];
  showResponseOptions: boolean = false;

  currentDialogNode: DialogNode | null = null;
  activeCharacter: PlayerAccount | null = null;
  errorMessage: string = '';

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
      // Only show response options if not in an active dialog
      this.showResponseOptions = this.currentDialogNode === null;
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

  startDialog(character: PlayerAccount) {
    this.activeCharacter = character;
    if (character.dialogTree && character.dialogTree['start']) {
      this.currentDialogNode = character.dialogTree['start'];
      this.chatManager.publishMessage({
        username: character.username,
        message: this.currentDialogNode.npcText,
        color: character.color,
      });
      this.responseOptions = this.currentDialogNode.choices;
      this.showResponseOptions = true;
    } else {
      this.chatManager.publishMessage({
        username: character.username,
        message: 'I have nothing to say.',
        color: character.color,
      });
      this.endDialog();
    }
    this.cdr.markForCheck();
  }

  selectResponse(choice: DialogChoice) {
    if (choice.locked) {
      this.errorMessage = 'This option is locked.'; // Assuming errorMessage exists
      return;
    }

    this.chatManager.publishMessage({
      username: this.loggedInPlayer?.username || 'Player',
      message: choice.text,
      color: this.loggedInPlayer?.color || '#FFFFFF',
    });

    if (choice.nextNodeId && this.activeCharacter?.dialogTree) {
      this.currentDialogNode = this.activeCharacter.dialogTree[choice.nextNodeId];
      this.chatManager.publishMessage({
        username: this.activeCharacter.username,
        message: this.currentDialogNode.npcText,
        color: this.activeCharacter.color,
      });
      this.responseOptions = this.currentDialogNode.choices;
    } else {
      this.endDialog();
    }
    this.cdr.markForCheck();
  }

  endDialog() {
    this.currentDialogNode = null;
    this.activeCharacter = null;
    this.responseOptions = [];
    this.showResponseOptions = false;
    this.cdr.markForCheck();
  }
}
