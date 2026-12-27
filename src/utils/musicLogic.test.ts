import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addTrackToPlaylist,
  clampGain,
  clampSeekTime,
  clampVolume,
  cycleRepeatMode,
  detectMatchingPreset,
  EQ_PRESETS,
  filterTracks,
  formatDb,
  formatTime,
  getNextTrackIndex,
  getPrevTrackIndex,
  isAudioFileName,
  parseTrackTitleAndArtist,
  removeTrackFromPlaylist,
  validatePlaylistName,
} from './musicLogic';
import type { Playlist, Track } from '../types/music';

const sampleTracks: Track[] = [
  {
    id: '1',
    key: 'rock/alpha.mp3::100',
    fileName: 'Artist One - Midnight Echo.mp3',
    relativePath: 'rock/alpha.mp3',
    folderName: 'rock',
    title: 'Midnight Echo',
    artist: 'Artist One',
    extension: '.mp3',
    size: 100,
    duration: 215,
    url: 'blob:1',
  },
  {
    id: '2',
    key: 'persian/shab.flac::200',
    fileName: 'شب‌های تهران.flac',
    relativePath: 'persian/shab.flac',
    folderName: 'persian',
    title: 'شب‌های تهران',
    artist: 'Tehran Ensemble',
    extension: '.flac',
    size: 200,
    duration: 185,
    url: 'blob:2',
  },
];

test('isAudioFileName accepts supported offline formats and rejects others', () => {
  assert.equal(isAudioFileName('song.mp3'), true);
  assert.equal(isAudioFileName('TRACK.FLAC'), true);
  assert.equal(isAudioFileName('voice.m4a'), true);
  assert.equal(isAudioFileName('ambient.wav'), true);
  assert.equal(isAudioFileName('loop.ogg'), true);
  assert.equal(isAudioFileName('cover.jpg'), false);
  assert.equal(isAudioFileName('notes.txt'), false);
  assert.equal(isAudioFileName('noext'), false);
});

test('parseTrackTitleAndArtist handles artist-title, numeric prefixes, and Persian names', () => {
  assert.deepEqual(parseTrackTitleAndArtist('Pink Floyd - Time.mp3', 'Classic'), {
    title: 'Time',
    artist: 'Pink Floyd',
  });
  assert.deepEqual(parseTrackTitleAndArtist('01 - Sunrise_Intro.wav', 'Album'), {
    title: 'Sunrise Intro',
    artist: 'Album',
  });
  assert.deepEqual(parseTrackTitleAndArtist('02. باران پاییزی.mp3', 'Persian'), {
    title: 'باران پاییزی',
    artist: 'Persian',
  });
});

test('formatTime formats mm:ss and h:mm:ss cleanly', () => {
  assert.equal(formatTime(0), '0:00');
  assert.equal(formatTime(-5), '0:00');
  assert.equal(formatTime(NaN), '0:00');
  assert.equal(formatTime(65), '1:05');
  assert.equal(formatTime(3661), '1:01:01');
});

test('clamp helpers enforce bounds safely', () => {
  assert.equal(clampSeekTime(-10, 120), 0);
  assert.equal(clampSeekTime(150, 120), 120);
  assert.equal(clampSeekTime(42, 0), 0);
  assert.equal(clampVolume(1.8), 1);
  assert.equal(clampVolume(-0.5), 0);
  assert.equal(clampGain(19), 12);
  assert.equal(clampGain(-15), -12);
  assert.equal(clampGain(2.3), 2.5);
});

test('EQ presets detect accurately and format dB labels', () => {
  assert.equal(detectMatchingPreset(EQ_PRESETS.flat), 'flat');
  assert.equal(detectMatchingPreset(EQ_PRESETS['bass-boost']), 'bass-boost');
  assert.equal(detectMatchingPreset(EQ_PRESETS.vocal), 'vocal');
  assert.equal(detectMatchingPreset(EQ_PRESETS.rock), 'rock');
  assert.equal(detectMatchingPreset(EQ_PRESETS.electronic), 'electronic');
  assert.equal(detectMatchingPreset([1, 2, 3, 4, 5]), 'custom');
  assert.equal(formatDb(0), '0 dB');
  assert.equal(formatDb(4), '+4 dB');
  assert.equal(formatDb(-2.5), '-2.5 dB');
});

test('cycleRepeatMode cycles off -> all -> one -> off', () => {
  assert.equal(cycleRepeatMode('off'), 'all');
  assert.equal(cycleRepeatMode('all'), 'one');
  assert.equal(cycleRepeatMode('one'), 'off');
});

test('getNextTrackIndex and getPrevTrackIndex respect shuffle and repeat modes', () => {
  assert.equal(getNextTrackIndex(0, 3, { shuffle: false, repeat: 'off', fromTrackEnd: true }), 1);
  assert.equal(getNextTrackIndex(2, 3, { shuffle: false, repeat: 'off', fromTrackEnd: true }), null);
  assert.equal(getNextTrackIndex(2, 3, { shuffle: false, repeat: 'all', fromTrackEnd: true }), 0);
  assert.equal(getNextTrackIndex(1, 3, { shuffle: false, repeat: 'one', fromTrackEnd: true }), 1);
  assert.equal(getNextTrackIndex(1, 3, { shuffle: false, repeat: 'one', fromTrackEnd: false }), 2);
  assert.equal(getNextTrackIndex(1, 3, { shuffle: true, repeat: 'off', randomValue: 0.4 }), 2);
  assert.equal(getPrevTrackIndex(0, 3, { shuffle: false, repeat: 'off' }), 0);
  assert.equal(getPrevTrackIndex(0, 3, { shuffle: false, repeat: 'all' }), 2);
  assert.equal(getPrevTrackIndex(2, 3, { shuffle: false, repeat: 'off' }), 1);
});

test('filterTracks matches English, Persian, artist, and folder names', () => {
  assert.equal(filterTracks(sampleTracks, '').length, 2);
  assert.equal(filterTracks(sampleTracks, 'midnight').length, 1);
  assert.equal(filterTracks(sampleTracks, 'تهران').length, 1);
  assert.equal(filterTracks(sampleTracks, 'persian').length, 1);
  assert.equal(filterTracks(sampleTracks, 'nonexistent').length, 0);
});

test('playlist validation and track membership helpers work immutably', () => {
  const existing: Playlist[] = [
    { id: 'p1', name: 'Favorites', trackKeys: ['rock/alpha.mp3::100'], createdAt: 1, updatedAt: 1 },
  ];
  assert.equal(validatePlaylistName('', existing).error, 'empty');
  assert.equal(validatePlaylistName('favorites', existing).error, 'duplicate');
  assert.equal(validatePlaylistName('Favorites', existing, 'p1').valid, true);
  assert.equal(validatePlaylistName('x'.repeat(50), existing).error, 'tooLong');
  assert.equal(validatePlaylistName('  Night Drive  ', existing).name, 'Night Drive');

  const added = addTrackToPlaylist(existing, 'p1', 'persian/shab.flac::200');
  assert.equal(added[0].trackKeys.length, 2);
  assert.equal(existing[0].trackKeys.length, 1); // immutable

  const deduped = addTrackToPlaylist(added, 'p1', 'persian/shab.flac::200');
  assert.equal(deduped[0].trackKeys.length, 2);

  const removed = removeTrackFromPlaylist(deduped, 'p1', 'rock/alpha.mp3::100');
  assert.deepEqual(removed[0].trackKeys, ['persian/shab.flac::200']);
});
