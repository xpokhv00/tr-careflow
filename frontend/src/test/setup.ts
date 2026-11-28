import './ui5/environment';
import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterAll, afterEach, beforeAll, expect, vi } from 'vitest';
import '../i18n/i18n';
import { pacientEditLockStore } from '../api/pacientEditLockStore';
import { sessionStore } from '../api/session';
import { ui5Ready } from '../app/configureUi5';
import { server } from './server';
import { pretendToBeDesktopForUi5 } from './ui5/pretendToBeDesktop';
import { installUi5RenderingFlush } from './ui5/waitForUi5';

const unhandledRequests: Array<string> = [];

class ResizeObserverStub implements ResizeObserver {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}

window.ResizeObserver = ResizeObserverStub;
window.matchMedia = (query: string): MediaQueryList => ({
  matches: false,
  media: query,
  onchange: null,
  addEventListener: vi.fn(),
  removeEventListener: vi.fn(),
  addListener: vi.fn(),
  removeListener: vi.fn(),
  dispatchEvent: vi.fn(),
});
Element.prototype.scrollIntoView = vi.fn();
// Charts animate the SVG `transform` attribute, which jsdom does not parse.
Object.defineProperty(SVGElement.prototype, 'transform', {
  value: { baseVal: { consolidate: (): null => null } },
});
URL.createObjectURL = (): string => 'blob:test';
URL.revokeObjectURL = (): void => {};
installUi5RenderingFlush();

beforeAll(async () => {
  await ui5Ready;
  pretendToBeDesktopForUi5();
  server.listen({ onUnhandledFrame: 'error' });
  server.events.on('request:unhandled', ({ request }) => {
    unhandledRequests.push(`${request.method} ${request.url}`);
  });
});

afterEach(() => {
  // An edit lock that a test leaves behind is dropped before the unmount,
  // which would otherwise release it with a request after the test has ended.
  pacientEditLockStore.clear();
  cleanup();
  server.resetHandlers();
  sessionStore.clear();
  expect(unhandledRequests.splice(0)).toEqual([]);
});

afterAll(() => {
  server.close();
});
