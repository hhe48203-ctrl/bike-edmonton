import assert from 'node:assert/strict';
import test from 'node:test';
import { startLink } from '../src/places/start-places.ts';

test('startLink drops unrelated query parameters and fragment', (t) => {
  const prevDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'location');
  Object.defineProperty(globalThis, 'location', {
    configurable: true,
    value: new URL('https://example.org/game/?ride=back&fly=old&debug=1#demo'),
  });
  t.after(() => {
    if (prevDescriptor) {
      Object.defineProperty(globalThis, 'location', prevDescriptor);
    } else {
      delete globalThis.location;
    }
  });

  assert.equal(startLink('high-level'), 'https://example.org/game/?fly=high-level');
});

test('startLink keeps & and # inside one encoded fly parameter', (t) => {
  const prevDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'location');
  Object.defineProperty(globalThis, 'location', {
    configurable: true,
    value: new URL('https://example.org/game/?token=secret#private'),
  });
  t.after(() => {
    if (prevDescriptor) {
      Object.defineProperty(globalThis, 'location', prevDescriptor);
    } else {
      delete globalThis.location;
    }
  });

  const place = 'valley&debug=1#frag';
  const link = startLink(place);
  const parsed = new URL(link);

  assert.equal(parsed.origin, 'https://example.org');
  assert.equal(parsed.pathname, '/game/');
  assert.equal(parsed.hash, '');
  assert.deepEqual(Array.from(parsed.searchParams.keys()), ['fly']);
  assert.equal(parsed.searchParams.get('fly'), place);
});
