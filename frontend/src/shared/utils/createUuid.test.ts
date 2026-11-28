import { afterEach, describe, expect, it, vi } from 'vitest';
import { createUuid } from './createUuid';

const UUID_PATTERN = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

describe('createUuid', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('should return an identifier in the UUID format', () => {
    expect(createUuid()).toMatch(UUID_PATTERN);
  });

  it('should return a different identifier every time', () => {
    expect(createUuid()).not.toBe(createUuid());
  });

  describe('when the page is not served from a secure context', () => {
    it('should build the identifier from random bytes', () => {
      vi.stubGlobal('crypto', {
        getRandomValues: (bytes: Uint8Array): Uint8Array =>
          bytes.map((_byte, index) => index),
      });

      expect(createUuid()).toBe('00010203-0405-0607-0809-0a0b0c0d0e0f');
    });
  });
});
