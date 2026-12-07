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
  readonly lastMessage = computed<ChatMessage | null>(() => {
    const list = this.messages();
    return list.length > 0 ? list[list.length - 1] : null;
  });
  readonly users = signal<ChatUser[]>([]);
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

  toggleOpen(): void {
    this.open.update((v) => !v);
  }
}
