import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';

export interface ChatMessage {
  username: string;
  message: string;
  color: string;
}

@Injectable({
  providedIn: 'root',
})
export class ChatManager {
  private messagesSource = new Subject<ChatMessage>();
  messages$ = this.messagesSource.asObservable();

  publishMessage(message: ChatMessage) {
    this.messagesSource.next(message);
  }
}
