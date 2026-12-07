import { Component, ElementRef, effect, inject, signal, viewChild } from '@angular/core';
import { ChatService } from './chat.service';

@Component({
  selector: 'app-chat-box',
  templateUrl: './chat-box.html',
  styleUrl: './chat-box.css',
})
export class ChatBox {
  protected readonly chat = inject(ChatService);
  /** Open/closed state lives in the ChatService signal store, not here. */
  protected readonly open = this.chat.open;
  protected readonly draft = signal('');

  private listRef = viewChild<ElementRef<HTMLElement>>('list');

  constructor() {
    // keep the message list pinned to the bottom as new messages arrive
    effect(() => {
      this.chat.messages().length;
      const el = this.listRef()?.nativeElement;
      if (el) el.scrollTop = el.scrollHeight;
    });
  }

  protected toggle(): void {
    this.chat.toggleOpen();
  }

  protected onInput(event: Event): void {
    this.draft.set((event.target as HTMLInputElement).value);
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter') this.send();
  }

  protected send(): void {
    const text = this.draft().trim();
    if (!text) return;
    this.chat.send(text);
    this.draft.set('');
  }
}
