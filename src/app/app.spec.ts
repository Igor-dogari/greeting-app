import { describe, it, expect, afterEach } from 'vite-plus/test';
import { App } from './app';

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

  function makeApp(): App {
    app = new App();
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

  it('switches the greeting language', () => {
    const a = makeApp();
    setHour(20); // evening

    const romanian = a['languages'].find((l) => l.code === 'ro')!;
    a['selectLanguage'](romanian);
    expect(a['greeting']()).toBe('Bună seara');

    const french = a['languages'].find((l) => l.code === 'fr')!;
    a['selectLanguage'](french);
    expect(a['greeting']()).toBe('Bonsoir');
  });
});
