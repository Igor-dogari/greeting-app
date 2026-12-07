import { describe, it, expect, afterEach } from 'vite-plus/test';
import '@angular/compiler'; // enables the JIT fallback for partially-compiled library services (BrowserXhr)
import { Injector, runInInjectionContext } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { of, throwError, Observable } from 'rxjs';
import { App, type Language } from './app';

/** Stand-in for the language table the backend serves at GET /languages. */
const LANG_FIXTURE: Language[] = [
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
    code: 'fr',
    label: 'Français',
    flag: '🇫🇷',
    morning: 'Bonjour',
    afternoon: 'Bon après-midi',
    evening: 'Bonsoir',
    hello: 'Salut',
  },
];

/** Mock that serves the language fixture for /languages and fails everything else. */
function languagesThenOffline(): (url: string) => Observable<unknown> {
  return (url) =>
    url.includes('/languages') ? of(LANG_FIXTURE) : throwError(() => new Error('API offline'));
}

/**
 * Unit tests for the greetings component logic (signals + computed).
 * The component's protected members are reached via bracket access —
 * this is standard TS element-access and keeps the component API clean.
 */
describe('App (greetings component)', () => {
  let app: App | undefined;

  afterEach(() => {
    app?.ngOnDestroy(); // stops the live-clock interval
    app = undefined;
  });

  /**
   * The component injects HttpClient, so it must be constructed inside an
   * injection context. We provide a mock HttpClient: by default it fails,
   * which exercises the local-fallback path.
   */
  function makeApp(get?: (url: string) => Observable<unknown>): App {
    const mock = {
      get: get ?? (() => throwError(() => new Error('API offline'))),
    };
    const injector = Injector.create({
      providers: [{ provide: HttpClient, useValue: mock }],
    });
    app = runInInjectionContext(injector, () => new App());
    return app;
  }

  function setHour(h: number): void {
    (app as App & { now: { set(v: Date): void } }).now.set(new Date(2026, 0, 1, h, 0, 0));
  }

  it('greets a nameless visitor as "friend" with a time-of-day greeting', () => {
    const a = makeApp();

    setHour(9); // morning
    expect(a['displayName']()).toBe('friend');
    expect(a['greeting']()).toBe('Good morning');

    setHour(14); // afternoon
    expect(a['greeting']()).toBe('Good afternoon');

    setHour(21); // evening
    expect(a['greeting']()).toBe('Good evening');
  });

  it('uses the typed name in the greeting, trimming whitespace', () => {
    const a = makeApp();

    a['onNameInput']({ target: { value: '  Igor  ' } } as unknown as Event);
    expect(a['displayName']()).toBe('Igor');

    // clearing the input falls back to the default
    a['onNameInput']({ target: { value: '   ' } } as unknown as Event);
    expect(a['displayName']()).toBe('friend');
  });

  it('switches the greeting language using the backend language table', () => {
    const a = makeApp(languagesThenOffline());
    setHour(20); // evening

    // the table came from the backend, not from a hardcoded constant
    expect(a['languages']()).toHaveLength(3);

    const romanian = a['languages']().find((l) => l.code === 'ro')!;
    a['selectLanguage'](romanian);
    expect(a['greeting']()).toBe('Bună seara');

    const french = a['languages']().find((l) => l.code === 'fr')!;
    a['selectLanguage'](french);
    expect(a['greeting']()).toBe('Bonsoir');
  });

  it('falls back to English when the language table cannot be loaded', () => {
    const a = makeApp(); // every request fails → offline fallback
    expect(a['languages']().map((l) => l.code)).toEqual(['en']);
    setHour(10);
    expect(a['greeting']()).toBe('Good morning');
  });

  it('prefers the greeting served by the NestJS backend', () => {
    const a = makeApp(() => of({ greeting: 'Salut din server' }));
    expect(a['greeting']()).toBe('Salut din server');
    expect(a['apiStatus']()).toContain('connected');
  });
});
