import test from 'node:test';
import assert from 'node:assert/strict';
import { parseVideoUrl, videoKey } from '../src/lib/videos.ts';

test('normalizes canonical YouTube watch, short and Shorts URLs', () => {
  const expected = {
    provider: 'youtube',
    id: 'dQw4w9WgXcQ',
    watch_url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    embed_url: 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ',
  };

  assert.deepEqual(parseVideoUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ'), expected);
  assert.deepEqual(
    parseVideoUrl('https://youtube.com/watch?v=dQw4w9WgXcQ&t=42s'),
    expected,
  );
  assert.deepEqual(parseVideoUrl('https://youtu.be/dQw4w9WgXcQ'), expected);
  assert.deepEqual(parseVideoUrl('https://www.youtube.com/shorts/dQw4w9WgXcQ'), expected);
});

test('normalizes Aparat watch URLs and uses the official embed endpoint', () => {
  const expected = {
    provider: 'aparat',
    id: 'axylso9',
    watch_url: 'https://www.aparat.com/v/axylso9',
    embed_url: 'https://www.aparat.com/video/video/embed/videohash/axylso9/vt/frame',
  };

  assert.deepEqual(parseVideoUrl('https://www.aparat.com/v/axylso9'), expected);
  assert.deepEqual(parseVideoUrl('https://aparat.com/v/axylso9/'), expected);
  assert.deepEqual(parseVideoUrl('https://www.aparat.com/v/axylso9?playlist=1'), expected);
});

test('rejects unsupported hosts, protocols, paths and malformed ids', () => {
  const invalid = [
    '',
    'not a url',
    'http://www.youtube.com/watch?v=dQw4w9WgXcQ',
    'http://www.aparat.com/v/axylso9',
    'https://youtube.com.evil.example/watch?v=dQw4w9WgXcQ',
    'https://evil.example/watch?v=dQw4w9WgXcQ',
    'https://youtube.com@evil.example/watch?v=dQw4w9WgXcQ',
    'https://www.youtube.com:8443/watch?v=dQw4w9WgXcQ',
    'https://www.youtube.com/watch?v=short',
    'https://www.youtube.com/embed/dQw4w9WgXcQ',
    'https://www.youtube.com/playlist?list=PL123',
    'https://youtu.be/dQw4w9WgXcQ/extra',
    'https://www.aparat.com/v/abc',
    'https://www.aparat.com/v/abcdefghijk',
    'https://www.aparat.com/v/axylso9/extra',
    'https://www.aparat.com/video/video/embed/videohash/axylso9/vt/frame',
    'https://www.aparat.com.evil.example/v/axylso9',
    'javascript:alert(1)',
  ];

  for (const value of invalid) {
    assert.equal(parseVideoUrl(value), null, `expected rejection: ${value}`);
  }
});

test('videoKey deduplicates equivalent URLs across forms', () => {
  const fromWatch = parseVideoUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
  const fromShort = parseVideoUrl('https://youtu.be/dQw4w9WgXcQ');

  assert.ok(fromWatch && fromShort);
  assert.equal(videoKey(fromWatch), videoKey(fromShort));
});
