import React from 'react';
import type { EqPresetId, EqState } from '../types/music';
import type { Translations } from '../utils/i18n';
import { EQ_BANDS, EQ_MAX_GAIN, EQ_MIN_GAIN, formatDb } from '../utils/musicLogic';
import { IconClose, IconReset, IconSliders } from './Icons';
import { VisualizerCanvas } from './VisualizerCanvas';

interface EqualizerPanelProps {
  eq: EqState;
  isPlaying: boolean;
  t: Translations;
  onToggleEnabled: () => void;
  onBandChange: (index: number, gain: number) => void;
  onSelectPreset: (preset: Exclude<EqPresetId, 'custom'>) => void;
  onReset: () => void;
  onClose?: () => void;
}

const PRESET_ORDER: Array<Exclude<EqPresetId, 'custom'>> = [
  'flat',
  'bass-boost',
  'vocal',
  'rock',
  'electronic',
];

export const EqualizerPanel: React.FC<EqualizerPanelProps> = ({
  eq,
  isPlaying,
  t,
  onToggleEnabled,
  onBandChange,
  onSelectPreset,
  onReset,
  onClose,
}) => {
  return (
    <aside
      aria-label={t.equalizer}
      className="flex flex-col h-full glass-panel border-s border-[var(--border-subtle)] select-none"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[var(--border-subtle)] shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <IconSliders size={18} className="text-[var(--accent)] shrink-0" />
          <h2 className="text-sm font-semibold text-[var(--text-primary)] truncate">
            {t.equalizer}
          </h2>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            role="switch"
            aria-checked={eq.enabled}
            aria-label={`${t.equalizer} ${eq.enabled ? t.equalizerOn : t.equalizerOff}`}
            onClick={onToggleEnabled}
            className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 border ${
              eq.enabled
                ? 'bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--accent-border)]'
                : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
            }`}
          >
            {eq.enabled ? t.equalizerOn : t.equalizerOff}
          </button>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label={t.close}
              className="p-1.5 rounded-md text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
            >
              <IconClose size={16} />
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-5 flex flex-col gap-6">
        {/* Live Spectrum */}
        <section className="glass-card rounded-xl p-4">
          <div className="flex items-center justify-between mb-3 text-xs text-[var(--text-secondary)]">
            <span>{t.visualizer}</span>
            <span className="text-[var(--text-muted)]">
              {eq.enabled ? t.presets[eq.preset] : t.equalizerOff}
            </span>
          </div>
          <VisualizerCanvas isPlaying={isPlaying} height={64} barCount={28} label={t.visualizer} />
        </section>

        {/* 5-Band Sliders (always LTR so low->high and +dB up/-dB down never flip in RTL mode) */}
        <section>
          <div className="flex items-center justify-between mb-2.5 text-xs text-[var(--text-muted)]">
            <span>{t.eqRangeLabel}</span>
            <span dir="ltr" className="font-mono-num">
              -12 / +12 dB
            </span>
          </div>

          <div
            dir="ltr"
            className={`relative glass-card rounded-xl px-2 py-4 transition-opacity ${
              eq.enabled ? 'opacity-100' : 'opacity-45'
            }`}
          >
            <div className="grid grid-cols-5 gap-1 justify-items-center relative">
              {EQ_BANDS.map((band, index) => {
                const value = eq.gains[index] ?? 0;
                return (
                  <div key={band.id} className="flex flex-col items-center gap-2 w-full">
                    <span className="text-[11px] font-mono-num text-[var(--text-secondary)] h-4 leading-4">
                      {formatDb(value).replace(' dB', '')}
                    </span>

                    <div className="eq-slider-wrap">
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute left-0 right-0 top-1/2 -translate-y-1/2 border-t border-dashed border-white/10"
                      />
                      <input
                        type="range"
                        min={EQ_MIN_GAIN}
                        max={EQ_MAX_GAIN}
                        step={0.5}
                        value={value}
                        disabled={!eq.enabled}
                        aria-label={`${band.label} equalizer band`}
                        onChange={(e) => onBandChange(index, parseFloat(e.target.value))}
                        className="eq-vertical relative z-10"
                      />
                    </div>

                    <span className="text-[11px] font-mono-num text-[var(--text-muted)] whitespace-nowrap">
                      {band.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Presets */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-[var(--text-secondary)]">
              {t.presetsLabel}
            </span>
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] px-2 py-1 rounded-md hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
            >
              <IconReset size={13} />
              <span>{t.reset}</span>
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {PRESET_ORDER.map((presetId) => {
              const active = eq.preset === presetId;
              return (
                <button
                  key={presetId}
                  type="button"
                  onClick={() => onSelectPreset(presetId)}
                  aria-pressed={active}
                  className={`flex-auto px-3 py-2 rounded-lg text-xs font-medium text-center transition-colors cursor-pointer border whitespace-nowrap ${
                    active
                      ? 'bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--accent-border)]'
                      : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {t.presets[presetId]}
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </aside>
  );
};
