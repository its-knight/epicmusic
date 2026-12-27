import type { Track } from '../types/music';
import { createTrackKey } from './musicLogic';

interface SampleSpec {
  fileName: string;
  title: string;
  artist: string;
  album: string;
  folderName: string;
  durationSec: number;
  chords: number[][];
  tempoBpm: number;
  waveform: 'warm' | 'pluck' | 'pad' | 'pulse';
  lyricsRaw?: string;
}

const SAMPLE_SPECS: SampleSpec[] = [
  {
    fileName: 'شب‌های تهران (Tehran Nights).wav',
    title: 'شب‌های تهران (Tehran Nights)',
    artist: 'Epic Studio Sessions',
    album: 'Nocturne Glass Vol. 1',
    folderName: 'Samples',
    durationSec: 18,
    chords: [
      [146.83, 220.0, 261.63, 329.63],
      [174.61, 220.0, 261.63, 329.63],
      [130.81, 196.0, 246.94, 293.66],
      [110.0, 164.81, 220.0, 261.63],
    ],
    tempoBpm: 92,
    waveform: 'warm',
    lyricsRaw: `[00:00.00] شب‌های تهران زیر نور آرام شهر
[00:04.20] در امتداد خیابان‌های خیس و نقره‌ای
[00:08.50] City lights drift across the glass
[00:12.60] Echoes fade until the morning sky
[00:15.80] تا صبح روشن بیدار می‌مانیم`,
  },
  {
    fileName: 'Midnight Horizon.wav',
    title: 'Midnight Horizon',
    artist: 'Analog Drift',
    album: 'Neon Frequencies',
    folderName: 'Samples',
    durationSec: 16,
    chords: [
      [130.81, 196.0, 261.63, 311.13],
      [103.83, 155.56, 207.65, 261.63],
      [116.54, 174.61, 233.08, 293.66],
      [98.0, 146.83, 196.0, 233.08],
    ],
    tempoBpm: 112,
    waveform: 'pulse',
    lyricsRaw: `[00:00.00] Static hums beneath the midnight line
[00:03.80] Signals crossing over neon rain
[00:07.60] Hold the frequency before it fades
[00:11.60] We chase the horizon into blue`,
  },
  {
    fileName: 'نوای آرامش (Quiet Echo).wav',
    title: 'نوای آرامش (Quiet Echo)',
    artist: 'Acoustic Lab',
    album: 'Glass Harmonics',
    folderName: 'Samples',
    durationSec: 18,
    chords: [
      [164.81, 246.94, 329.63, 392.0],
      [130.81, 196.0, 261.63, 329.63],
      [146.83, 220.0, 293.66, 369.99],
      [123.47, 185.0, 246.94, 329.63],
    ],
    tempoBpm: 76,
    waveform: 'pad',
    lyricsRaw: `[00:00.00] سکوت شب پر از نوای نرم باد
[00:04.50] آرامش موج می‌زند میان سایه‌ها
[00:09.20] Quiet notes floating on the air
[00:13.80] دلی آرام و آسمانی بی‌کران`,
  },
  {
    fileName: 'Copper Skyline.wav',
    title: 'Copper Skyline',
    artist: 'Nocturne Tape',
    album: 'Instrumental Sketches',
    folderName: 'Samples',
    durationSec: 16,
    chords: [
      [110.0, 164.81, 220.0, 246.94],
      [146.83, 220.0, 261.63, 349.23],
      [174.61, 220.0, 261.63, 329.63],
      [164.81, 246.94, 329.63, 392.0],
    ],
    tempoBpm: 104,
    waveform: 'pluck',
    // Intentionally left without lyrics so users can test "No lyrics found" + paste/load lyrics
  },
];

function createWavBlob(spec: SampleSpec): Blob {
  const sampleRate = 22050;
  const totalSamples = Math.floor(sampleRate * spec.durationSec);
  const buffer = new ArrayBuffer(44 + totalSamples * 2);
  const view = new DataView(buffer);

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i += 1) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + totalSamples * 2, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(36, 'data');
  view.setUint32(40, totalSamples * 2, true);

  const chordDuration = spec.durationSec / spec.chords.length;
  const beatDur = 60 / spec.tempoBpm;

  for (let i = 0; i < totalSamples; i += 1) {
    const t = i / sampleRate;
    const chordIdx = Math.min(spec.chords.length - 1, Math.floor(t / chordDuration));
    const localChordT = t - chordIdx * chordDuration;
    const chord = spec.chords[chordIdx];

    const masterEnv = Math.min(1, t / 0.6) * Math.min(1, (spec.durationSec - t) / 1.2);
    const chordEnv =
      Math.min(1, localChordT / 0.28) * Math.min(1, (chordDuration - localChordT) / 0.45);

    let sample = 0;
    const bassFreq = chord[0] * 0.5;
    sample += Math.sin(2 * Math.PI * bassFreq * t) * 0.24 * chordEnv;

    if (spec.waveform === 'pulse' || spec.waveform === 'warm') {
      const beatT = t % beatDur;
      if (beatT < 0.18) {
        const kickEnv = Math.exp(-beatT * 24);
        const kickFreq = 52 + 85 * Math.exp(-beatT * 36);
        sample += Math.sin(2 * Math.PI * kickFreq * beatT) * kickEnv * 0.28;
      }
    }

    for (let v = 0; v < chord.length; v += 1) {
      const freq = chord[v];
      if (spec.waveform === 'pad') {
        const detune = Math.sin(2 * Math.PI * (freq * 1.003) * t);
        sample += (Math.sin(2 * Math.PI * freq * t) * 0.11 + detune * 0.06) * chordEnv;
      } else if (spec.waveform === 'pluck') {
        const arpPeriod = beatDur * 0.5;
        const step = Math.floor(t / arpPeriod) % chord.length;
        if (step === v) {
          const stepT = t % arpPeriod;
          const env = Math.exp(-stepT * 7.5);
          sample +=
            (Math.sin(2 * Math.PI * freq * 2 * t) + 0.35 * Math.sin(2 * Math.PI * freq * 4 * t)) *
            0.18 *
            env;
        }
        sample += Math.sin(2 * Math.PI * freq * t) * 0.055 * chordEnv;
      } else {
        const mod = 0.5 + 0.5 * Math.sin(2 * Math.PI * 0.35 * t + v);
        sample +=
          (Math.sin(2 * Math.PI * freq * t) + 0.25 * Math.sin(2 * Math.PI * freq * 2 * t)) *
          (0.08 + mod * 0.03) *
          chordEnv;
      }
    }

    const clipped = Math.tanh(sample * masterEnv * 1.25) * 0.85;
    view.setInt16(44 + i * 2, Math.max(-32767, Math.min(32767, Math.round(clipped * 32767))), true);
  }

  return new Blob([buffer], { type: 'audio/wav' });
}

export function generateSampleTracks(): Track[] {
  return SAMPLE_SPECS.map((spec) => {
    const blob = createWavBlob(spec);
    const relativePath = `Samples/${spec.fileName}`;
    const key = createTrackKey(relativePath, blob.size);
    return {
      id: `sample-${key}`,
      key,
      fileName: spec.fileName,
      relativePath,
      folderName: spec.folderName,
      title: spec.title,
      artist: spec.artist,
      album: spec.album,
      extension: '.wav',
      size: blob.size,
      duration: spec.durationSec,
      url: URL.createObjectURL(blob),
      lyricsRaw: spec.lyricsRaw,
      isSample: true,
    };
  });
}
