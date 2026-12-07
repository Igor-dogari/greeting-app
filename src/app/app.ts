import { Component, OnDestroy, signal, computed } from '@angular/core';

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
  { code: 'en', label: 'English', flag: '🇬🇧', morning: 'Good morning', afternoon: 'Good afternoon', evening: 'Good evening', hello: 'Hello' },
  { code: 'ro', label: 'Română', flag: '🇲🇩', morning: 'Bună dimineața', afternoon: 'Bună ziua', evening: 'Bună seara', hello: 'Salut' },
  { code: 'ru', label: 'Русский', flag: '🇷🇺', morning: 'Доброе утро', afternoon: 'Добрый день', evening: 'Добрый вечер', hello: 'Привет' },
  { code: 'fr', label: 'Français', flag: '🇫🇷', morning: 'Bonjour', afternoon: 'Bon après-midi', evening: 'Bonsoir', hello: 'Salut' },
  { code: 'es', label: 'Español', flag: '🇪🇸', morning: 'Buenos días', afternoon: 'Buenas tardes', evening: 'Buenas noches', hello: 'Hola' },
];

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App implements OnDestroy {
  protected readonly languages = LANGUAGES;
  protected readonly lang = signal<Language>(LANGUAGES[0]);
  protected readonly name = signal('');
  protected readonly now = signal(new Date());

  private timer = setInterval(() => this.now.set(new Date()), 1000);

  ngOnDestroy(): void {
    clearInterval(this.timer);
  }

  protected readonly partOfDay = computed<'morning' | 'afternoon' | 'evening'>(() => {
    const h = this.now().getHours();
    if (h < 12) return 'morning';
    if (h < 18) return 'afternoon';
    return 'evening';
  });

  protected readonly greeting = computed(() => this.lang()[this.partOfDay()]);
  protected readonly displayName = computed(() => this.name().trim() || 'friend');
  protected readonly clock = computed(() =>
    this.now().toLocaleTimeString(this.lang().code, { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  );

  protected onNameInput(event: Event): void {
    this.name.set((event.target as HTMLInputElement).value);
  }

  protected selectLanguage(lang: Language): void {
    this.lang.set(lang);
  }

  protected wave(): void {
    // little easter egg: clicking the emoji says hi in every language, briefly
    this.name.set('');
  }
}