import { AfterViewChecked, Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { ChatService } from './chat.service';

@Component({
  selector: 'app-chat-box',
  templateUrl: './chat-box.html',
  styleUrl: './chat-box.css',
})
export class ChatBox implements AfterViewChecked {
  protected readonly chat = inject(ChatService);
  /** Open/closed state lives in the ChatService signal store, not here. */
  protected readonly open = this.chat.open;
  protected readonly draft = signal('');

  private listRef = viewChild<ElementRef<HTMLElement>>('list');

  /** Content height of the last checked render, used to detect growth. */
  private lastContentHeight = 0;

  ngAfterViewChecked(): void {
    const el = this.listRef()?.nativeElement;
    if (!el) return;

    // Whenever new content is rendered (a mocked user replied, or the panel
    // was just opened), pin the view to the bottom so the newest message
    // is visible. Comparing heights avoids fighting the user's own scrolling
    // while the content is unchanged.
    if (el.scrollHeight !== this.lastContentHeight) {
      this.lastContentHeight = el.scrollHeight;
      el.scrollTop = el.scrollHeight;
    }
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
