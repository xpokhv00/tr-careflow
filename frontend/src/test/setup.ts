import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterAll, afterEach, beforeAll, expect, vi } from 'vitest';
import '../i18n/i18n';
import { sessionStore } from '../api/session';
import { server } from './server';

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

beforeAll(() => {
  server.listen({ onUnhandledFrame: 'error' });
  server.events.on('request:unhandled', ({ request }) => {
    unhandledRequests.push(`${request.method} ${request.url}`);
  });
});

afterEach(() => {
  cleanup();
  server.resetHandlers();
  sessionStore.clear();
  expect(unhandledRequests.splice(0)).toEqual([]);
});

afterAll(() => {
  server.close();
});
