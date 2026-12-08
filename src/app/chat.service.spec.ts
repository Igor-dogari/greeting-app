import { describe, it, expect, vi, afterEach } from 'vite-plus/test';
import { ChatService, type UserProfile } from './chat.service';

/** Stand-in for the profile payload GET /chat/users/aria/profile returns. */
const ARIA_PROFILE: UserProfile = {
  id: 'aria',
  name: 'Aria',
  avatar: '🦊',
  style: 'hype',
  isVisitor: false,
  messageCount: 2,
  firstSeen: 1000,
  lastSeen: 2000,
  recentMessages: [
    { author: 'aria', name: 'Aria', avatar: '🦊', text: 'first', createdAt: 1000 },
    { author: 'aria', name: 'Aria', avatar: '🦊', text: 'second', createdAt: 2000 },
  ],
};

describe('ChatService (profile window)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  /** Stub global fetch: profile URLs get `profileBody`, everything else gets []. */
  function stubFetch(profileBody: UserProfile | null) {
    vi.stubGlobal('fetch', (url: string) => {
      const isProfile = String(url).includes('/profile');
      const ok = isProfile ? profileBody !== null : true;
      const body = isProfile ? profileBody : [];
      return Promise.resolve({ ok, json: () => Promise.resolve(body) });
    });
  }

  it("openProfile loads the selected user's own data into the store", async () => {
    stubFetch(ARIA_PROFILE);
    const svc = new ChatService();
    await svc.openProfile('aria');
    expect(svc.profile()).toMatchObject({
      id: 'aria',
      name: 'Aria',
      style: 'hype',
      messageCount: 2,
    });
    expect(svc.profile()?.recentMessages).toHaveLength(2);
  });

  it('closeProfile clears the profile window', async () => {
    stubFetch(ARIA_PROFILE);
    const svc = new ChatService();
    await svc.openProfile('aria');
    expect(svc.profile()).not.toBeNull();
    svc.closeProfile();
    expect(svc.profile()).toBeNull();
  });

  it('keeps the window closed when the backend cannot answer', async () => {
    stubFetch(null);
    const svc = new ChatService();
    await svc.openProfile('aria');
    expect(svc.profile()).toBeNull();
  });
});
