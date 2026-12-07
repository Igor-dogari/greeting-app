import { Component, ElementRef, effect, inject, signal, viewChild } from '@angular/core';
import { ChatService } from './chat.service';

@Component({
  selector: 'app-chat-box',
  templateUrl: './chat-box.html',
  styleUrl: './chat-box.css',
})
export class ChatBox {
  /** localStorage key so the chat stays open across reloads and app restarts. */
  private static readonly OPEN_KEY = 'chat-open';

  protected readonly chat = inject(ChatService);
  protected readonly open = signal(ChatBox.readOpenState());
  protected readonly draft = signal('');

  private static readOpenState(): boolean {
    try {
      return localStorage.getItem(ChatBox.OPEN_KEY) === 'true';
    } catch {
      return false;
    }
  }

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
    this.open.update((v) => {
      const next = !v;
      try {
        localStorage.setItem(ChatBox.OPEN_KEY, String(next));
      } catch {
        // storage unavailable — open state simply won't persist
      }
      return next;
    });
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
