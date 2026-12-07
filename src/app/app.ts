import { Component, OnDestroy, inject, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';

interface Language {
  code: string;
  label: string;
  flag: string;
  morning: string;
  afternoon: string;
  evening: string;
  hello: string;
}

const LANGUAGES: Language[] = [
  {
    code: 'en',
    label: 'English',
    flag: '🇬🇧',
    morning: 'Good morning',
    afternoon: 'Good afternoon',
    evening: 'Good evening',
    hello: 'Hello',
  },
  {
    code: 'ro',
    label: 'Română',
    flag: '🇲🇩',
    morning: 'Bună dimineața',
    afternoon: 'Bună ziua',
    evening: 'Bună seara',
    hello: 'Salut',
  },
  {
    code: 'ru',
    label: 'Русский',
    flag: '🇷🇺',
    morning: 'Доброе утро',
    afternoon: 'Добрый день',
    evening: 'Добрый вечер',
    hello: 'Привет',
  },
  {
    code: 'fr',
    label: 'Français',
    flag: '🇫🇷',
    morning: 'Bonjour',
    afternoon: 'Bon après-midi',
    evening: 'Bonsoir',
    hello: 'Salut',
  },
  {
    code: 'es',
    label: 'Español',
    flag: '🇪🇸',
    morning: 'Buenos días',
    afternoon: 'Buenas tardes',
    evening: 'Buenas noches',
    hello: 'Hola',
  },
];

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App implements OnDestroy {
  private readonly http = inject(HttpClient);
  private readonly api = 'http://localhost:3000';

  protected readonly languages = LANGUAGES;
  protected readonly lang = signal<Language>(LANGUAGES[0]);
  protected readonly name = signal('');
  protected readonly now = signal(new Date());
  /** Greeting text served by the NestJS backend; null until/unless the API answers. */
  protected readonly serverGreeting = signal<string | null>(null);
  protected readonly apiOnline = signal<boolean | null>(null);

  private timer = setInterval(() => this.now.set(new Date()), 1000);

  constructor() {
    this.fetchServerGreeting();
  }

  ngOnDestroy(): void {
    clearInterval(this.timer);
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
