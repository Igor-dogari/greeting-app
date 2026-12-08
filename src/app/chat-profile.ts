import { Component, HostListener, inject } from '@angular/core';
import { ChatService } from './chat.service';

/**
 * Thin view for the profile window: one user's own data (identity, message
 * stats, recent messages). Like the rest of the app, all state lives in the
 * ChatService signal store — the window exists exactly when `profile()` is set.
 */
@Component({
  selector: 'app-chat-profile',
  templateUrl: './chat-profile.html',
  styleUrl: './chat-profile.css',
})
export class ChatProfile {
  protected readonly chat = inject(ChatService);
  protected readonly profile = this.chat.profile;

  /** Epoch ms → locale time string; null renders as an em dash. */
  protected formatTime(ts: number | null): string {
    return ts == null ? '—' : new Date(ts).toLocaleTimeString();
  }

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    if (this.profile()) this.chat.closeProfile();
  }
}
