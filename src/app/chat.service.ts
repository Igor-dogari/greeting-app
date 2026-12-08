import { Injectable, computed, signal } from '@angular/core';
import { io, type Socket } from 'socket.io-client';

export interface ChatMessage {
  author: string;
  name: string;
  avatar: string;
  text: string;
  createdAt: number;
}

export interface ChatUser {
  id: string;
  name: string;
  avatar: string;
}

/** Profile-window payload served by GET /chat/users/:id/profile. */
export interface UserProfile {
  id: string;
  name: string;
  avatar: string;
  /** Reply style — mocked participants only; the visitor has none. */
  style?: string;
  isVisitor: boolean;
  messageCount: number;
  firstSeen: number | null;
  lastSeen: number | null;
  /** The user's most recent messages, oldest first. */
  recentMessages: ChatMessage[];
}

/**
 * Signal store for the group chat with mocked users.
 * Messages arrive over Socket.IO; history is seeded from the REST API.
 * All UI state (open/closed, messages, typing, connection) lives in signals,
 * which is what makes the zoneless app update.
 */
@Injectable({ providedIn: 'root' })
export class ChatService {
  private readonly api = 'http://localhost:3000';

  /** Whether the chat panel is open — pure in-memory signal state. */
  readonly open = signal(false);

  readonly messages = signal<ChatMessage[]>([]);
  /** The most recent message in the conversation, or null when empty. */
  readonly lastMessage = computed<ChatMessage | null>(() => this.messages().at(-1) ?? null);
  readonly users = signal<ChatUser[]>([]);
  /** The profile-window payload for the selected user; null when no window is open. */
  readonly profile = signal<UserProfile | null>(null);
  readonly connected = signal(false);
  readonly typingNames = signal<string[]>([]);

  private socket: Socket | undefined;
  private typingTimers = new Map<string, ReturnType<typeof setTimeout>>();

  constructor() {
    this.loadHistory();
    this.connect();
  }

  private loadHistory(): void {
    fetch(`${this.api}/chat/messages`)
      .then((r) => (r.ok ? r.json() : []))
      .then((rows: ChatMessage[]) => this.messages.set(rows))
      .catch(() => undefined);
    fetch(`${this.api}/chat/users`)
      .then((r) => (r.ok ? r.json() : []))
      .then((users: ChatUser[]) => this.users.set(users))
      .catch(() => undefined);
  }

  private connect(): void {
    try {
      this.socket = io(this.api, { transports: ['websocket', 'polling'] });
      this.socket.on('connect', () => this.connected.set(true));
      this.socket.on('disconnect', () => this.connected.set(false));
      this.socket.on('connect_error', () => this.connected.set(false));
      this.socket.on('chat:message', (m: ChatMessage) => this.receive(m));
      this.socket.on('chat:typing', (p: { name: string; typing: boolean }) => this.setTyping(p));
    } catch {
      // backend offline — chat simply stays disconnected
    }
  }

  private receive(m: ChatMessage): void {
    this.messages.update((list) => [...list, m].slice(-200));
    this.clearTyping(m.name);
    // keep an open profile window live when its user speaks
    if (this.profile()?.id === m.author) void this.openProfile(m.author);
  }

  private setTyping(p: { name: string; typing: boolean }): void {
    this.clearTyping(p.name, false);
    if (p.typing) {
      this.typingNames.update((names) => (names.includes(p.name) ? names : [...names, p.name]));
      // safety net: clear the indicator if the reply never lands
      const timer = setTimeout(() => this.clearTyping(p.name), 6000);
      this.typingTimers.set(p.name, timer);
    }
  }

  private clearTyping(name: string, removeTimer = true): void {
    if (removeTimer) {
      const timer = this.typingTimers.get(name);
      if (timer) clearTimeout(timer);
      this.typingTimers.delete(name);
    }
    this.typingNames.update((names) => names.filter((n) => n !== name));
  }

  send(text: string): void {
    this.socket?.emit('chat:send', { text });
  }

  /** Open a user's profile window: their own data comes from the backend. */
  openProfile(id: string): Promise<void> {
    return fetch(`${this.api}/chat/users/${encodeURIComponent(id)}/profile`)
      .then((r) => (r.ok ? r.json() : null))
      .then((p: UserProfile | null) => this.profile.set(p))
      .catch(() => this.profile.set(null));
  }

  closeProfile(): void {
    this.profile.set(null);
  }

  toggleOpen(): void {
    this.open.update((v) => !v);
  }
}
