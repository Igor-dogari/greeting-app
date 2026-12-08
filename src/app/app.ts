import { Component, OnDestroy, inject, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { io, type Socket } from 'socket.io-client';
import { ChatBox } from './chat-box';
import { ChatProfile } from './chat-profile';

interface LiveGreeting {
  name: string;
  lang: string;
  greeting: string;
  createdAt: number;
}

export interface Language {
  code: string;
  label: string;
  flag: string;
  morning: string;
  afternoon: string;
  evening: string;
  hello: string;
}

/**
 * Offline fallback only — the source of truth for the language table is the
 * backend (GET /languages), loaded into the `languages` signal at startup.
 */
const FALLBACK_LANGUAGES: Language[] = [
  {
    code: 'en',
    label: 'English',
    flag: '🇬🇧',
    morning: 'Good morning',
    afternoon: 'Good afternoon',
    evening: 'Good evening',
    hello: 'Hello',
  },
];

@Component({
  selector: 'app-root',
  imports: [ChatBox, ChatProfile],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App implements OnDestroy {
  private readonly http = inject(HttpClient);
  private readonly api = 'http://localhost:3000';

  /** Language table served by the backend; starts with the offline fallback. */
  protected readonly languages = signal<Language[]>(FALLBACK_LANGUAGES);
  protected readonly lang = signal<Language>(FALLBACK_LANGUAGES[0]);
  protected readonly name = signal('');
  protected readonly now = signal(new Date());
  /** Greeting text served by the NestJS backend; null until/unless the API answers. */
  protected readonly serverGreeting = signal<string | null>(null);
  protected readonly apiOnline = signal<boolean | null>(null);
  /** Live stats pushed by the NestJS Socket.IO gateway. */
  protected readonly liveStats = signal<{ total: number; recent: LiveGreeting[] } | null>(null);
  private socket: Socket | undefined;

  private timer = setInterval(() => this.now.set(new Date()), 1000);

  constructor() {
    this.loadLanguages();
    this.fetchServerGreeting();
    this.connectSocket();
  }

  /** The language table comes from the backend — it is the single source of truth. */
  private loadLanguages(): void {
    this.http.get<Language[]>(`${this.api}/languages`).subscribe({
      next: (langs) => {
        if (!Array.isArray(langs) || langs.length === 0) return;
        this.languages.set(langs);
        // keep the user's current language if it still exists in the table
        this.lang.update((cur) => langs.find((l) => l.code === cur.code) ?? langs[0]);
      },
      error: () => undefined, // backend offline — keep the fallback table
    });
  }

  ngOnDestroy(): void {
    clearInterval(this.timer);
    this.socket?.close();
  }

  /** Subscribe to live greeting stats over WebSockets (silent if the API is offline). */
  private connectSocket(): void {
    try {
      this.socket = io(this.api, { transports: ['websocket', 'polling'] });
      this.socket.on('greetings:update', (stats: { total: number; recent: LiveGreeting[] }) => {
        this.liveStats.set(stats);
      });
    } catch {
      // backend offline — the local greeting logic still works
    }
  }

  /** Ask the NestJS API for the greeting; fall back to local logic on error. */
  private fetchServerGreeting(): void {
    this.http
      .get<{ greeting: string }>(`${this.api}/greetings`, { params: { lang: this.lang().code } })
      .subscribe({
        next: (res) => {
          this.serverGreeting.set(res.greeting);
          this.apiOnline.set(true);
        },
        error: () => {
          this.serverGreeting.set(null);
          this.apiOnline.set(false);
        },
      });
  }

  protected readonly partOfDay = computed<'morning' | 'afternoon' | 'evening'>(() => {
    const h = this.now().getHours();
    if (h < 12) return 'morning';
    if (h < 18) return 'afternoon';
    return 'evening';
  });

  protected readonly greeting = computed(
    () => this.serverGreeting() ?? this.lang()[this.partOfDay()],
  );
  protected readonly displayName = computed(() => this.name().trim() || 'friend');
  protected readonly clock = computed(() =>
    this.now().toLocaleTimeString(this.lang().code, {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }),
  );

  protected onNameInput(event: Event): void {
    this.name.set((event.target as HTMLInputElement).value);
  }

  protected selectLanguage(lang: Language): void {
    this.lang.set(lang);
    this.fetchServerGreeting();
  }

  protected readonly apiStatus = computed(() => {
    const state = this.apiOnline();
    return state === null
      ? 'API: checking…'
      : state
        ? 'API: connected 🟢'
        : 'API: offline (local greeting)';
  });

  protected wave(): void {
    // little easter egg: clicking the emoji says hi in every language, briefly
    this.name.set('');
  }
}
