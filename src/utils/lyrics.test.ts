import test from 'node:test';
import assert from 'node:assert/strict';
import {
  findActiveLyricIndex,
  isLyricFileName,
  matchLyricToTrack,
  parseLyrics,
} from './lyrics';

test('isLyricFileName detects .lrc and .txt files', () => {
  assert.equal(isLyricFileName('song.lrc'), true);
  assert.equal(isLyricFileName('LYRICS.TXT'), true);
  assert.equal(isLyricFileName('song.mp3'), false);
  assert.equal(isLyricFileName('readme'), false);
});

test('parseLyrics parses synced LRC timestamps including multi-tag lines and offset', () => {
  const raw = `
[ti:Tehran Nights]
[ar:Epic Studio]
[offset:0]
[00:00.00] First line
[00:04.50] شب‌های تهران
[00:09.250][00:13.00] Repeated chorus
  `;
  const parsed = parseLyrics(raw);
  assert.equal(parsed.isSynced, true);
  assert.equal(parsed.lines.length, 4);
  assert.equal(parsed.lines[0].text, 'First line');
  assert.equal(parsed.lines[1].time, 4.5);
  assert.equal(parsed.lines[1].text, 'شب‌های تهران');
  assert.equal(parsed.lines[2].time, 9.25);
  assert.equal(parsed.lines[3].time, 13);
});

test('parseLyrics falls back cleanly to plain unsynced text', () => {
  const raw = 'Line one\nLine two\n\nLine four';
  const parsed = parseLyrics(raw);
  assert.equal(parsed.isSynced, false);
  assert.equal(parsed.lines.length, 4);
  assert.equal(parsed.lines[0].time, -1);
  assert.equal(parsed.lines[2].text, '');
});

test('findActiveLyricIndex tracks playback position accurately', () => {
  const { lines } = parseLyrics('[00:00.00] A\n[00:05.00] B\n[00:10.00] C');
  assert.equal(findActiveLyricIndex(lines, 0), 0);
  assert.equal(findActiveLyricIndex(lines, 4.2), 0);
  assert.equal(findActiveLyricIndex(lines, 5.1), 1);
  assert.equal(findActiveLyricIndex(lines, 12.0), 2);
  assert.equal(findActiveLyricIndex([], 3), -1);
});

test('matchLyricToTrack matches exact relative path first then basename', () => {
  const byPath = new Map([['album/track1', 'exact match']]);
  const byBase = new Map([
    ['track1', 'base match'],
    ['persian_song', 'متن آهنگ'],
  ]);

  assert.equal(matchLyricToTrack('album/track1.mp3', 'track1.mp3', byPath, byBase), 'exact match');
  assert.equal(matchLyricToTrack('other/track1.mp3', 'track1.mp3', byPath, byBase), 'base match');
  assert.equal(
    matchLyricToTrack('persian/persian_song.flac', 'persian_song.flac', byPath, byBase),
    'متن آهنگ'
  );
  assert.equal(matchLyricToTrack('other/missing.mp3', 'missing.mp3', byPath, byBase), undefined);
});
