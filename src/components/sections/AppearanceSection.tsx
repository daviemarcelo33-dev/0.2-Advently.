import {Monitor, Moon, Palette, RotateCcw, Sun} from 'lucide-react';
import React from 'react';
import {useAdvently} from '../../context/AdventlyContext';
import type {FeedDensity, NavStyle, TextScale, ThemeMode, ThemePalette} from '../../types/advently';
import {BrandMark} from '../BrandMark';

const PALETTES: {id: ThemePalette; label: string; swatch: string; accent: string}[] = [
  {id: 'ocean', label: 'Ocean', swatch: '#0284c7', accent: '#4f46e5'},
  {id: 'forest', label: 'Forest', swatch: '#15803d', accent: '#0d9488'},
  {id: 'sunset', label: 'Sunset', swatch: '#c2410c', accent: '#be123c'},
  {id: 'royal', label: 'Royal', swatch: '#6d28d9', accent: '#2563eb'},
  {id: 'midnight', label: 'Midnight', swatch: '#1d4ed8', accent: '#0891b2'},
  {id: 'custom', label: 'Custom', swatch: '#0ea5e9', accent: '#6366f1'},
];

export const AppearanceSection: React.FC = () => {
  const {state, updateAppearance, resetAppearance, showToast, supabaseConnected} = useAdvently();
  const ap = state.appearance;

  return (
    <div className="space-y-6 max-w-3xl">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold flex items-center gap-2">
            <Palette className="h-6 w-6 adv-primary-text" /> Appearance & Themes
          </h1>
          <p className="text-sm adv-muted">
            Personalise colours, mode, text size, and layout. Official ADVENTLY icon stays consistent across every theme.
          </p>
        </div>
        <button
          type="button"
          onClick={resetAppearance}
          className="min-h-[42px] px-4 rounded-xl border adv-border text-sm font-medium inline-flex items-center gap-2 cursor-pointer hover:adv-surface-subtle"
        >
          <RotateCcw className="h-4 w-4" />
          Reset default
        </button>
      </header>

      {/* Live Preview */}
      <section className="rounded-2xl border adv-border adv-surface p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <BrandMark size="md" />
          <span className="text-xs adv-muted">Live Theme Preview</span>
        </div>
        <div className="rounded-xl adv-surface-subtle p-4 space-y-2">
          <div className="font-display font-bold text-base">Still Waters Before the Storm</div>
          <p className="text-sm adv-muted">
            Adjust colours, contrast, and text size below to see changes immediately with accessible contrast.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <span className="px-3.5 py-2 rounded-xl adv-primary-bg text-xs font-semibold">Primary Action</span>
            <span className="px-3.5 py-2 rounded-xl adv-primary-soft text-xs font-semibold">Accent Highlight</span>
          </div>
        </div>
      </section>

      {/* Mode */}
      <section className="rounded-2xl border adv-border adv-surface p-5 space-y-3">
        <h2 className="font-semibold text-sm">Colour Mode</h2>
        <div className="grid grid-cols-3 gap-2.5">
          {[
            {id: 'light', label: 'Light', icon: Sun},
            {id: 'dark', label: 'Dark', icon: Moon},
            {id: 'system', label: 'System', icon: Monitor},
          ].map((m) => {
            const Icon = m.icon;
            const active = ap.mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => updateAppearance({mode: m.id as ThemeMode})}
                className={`min-h-[48px] rounded-xl border text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer ${
                  active ? 'border-[var(--adv-primary)] adv-primary-soft' : 'adv-border hover:adv-surface-subtle'
                }`}
              >
                <Icon className="h-4 w-4" />
                {m.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Themes / Palettes */}
      <section className="rounded-2xl border adv-border adv-surface p-5 space-y-3">
        <h2 className="font-semibold text-sm">Theme Palette</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {PALETTES.map((p) => {
            const active = ap.palette === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => updateAppearance({palette: p.id})}
                className={`min-h-[52px] px-3.5 rounded-xl border flex items-center gap-3 text-sm font-medium cursor-pointer ${
                  active ? 'border-[var(--adv-primary)] adv-primary-soft' : 'adv-border hover:adv-surface-subtle'
                }`}
              >
                <span className="flex items-center -space-x-1 shrink-0">
                  <span className="h-5 w-5 rounded-full border border-white/50" style={{backgroundColor: p.id === 'custom' ? ap.customPrimary : p.swatch}} />
                  <span className="h-5 w-5 rounded-full border border-white/50" style={{backgroundColor: p.id === 'custom' ? ap.customAccent : p.accent}} />
                </span>
                <span>{p.label}</span>
              </button>
            );
          })}
        </div>

        {ap.palette === 'custom' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t adv-border">
            <label className="flex items-center justify-between text-sm">
              <span>Custom Primary Colour</span>
              <input
                type="color"
                value={ap.customPrimary}
                onChange={(e) => updateAppearance({customPrimary: e.target.value})}
                className="h-10 w-14 rounded-lg cursor-pointer"
              />
            </label>
            <label className="flex items-center justify-between text-sm">
              <span>Custom Accent Colour</span>
              <input
                type="color"
                value={ap.customAccent}
                onChange={(e) => updateAppearance({customAccent: e.target.value})}
                className="h-10 w-14 rounded-lg cursor-pointer"
              />
            </label>
          </div>
        )}
      </section>

      {/* Typography, Feed Density, Nav Style */}
      <section className="rounded-2xl border adv-border adv-surface p-5 space-y-5">
        <div className="space-y-2">
          <h2 className="font-semibold text-sm">Text Size</h2>
          <div className="grid grid-cols-4 gap-2">
            {(['compact', 'normal', 'large', 'xl'] as TextScale[]).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => updateAppearance({textScale: s})}
                className={`min-h-[42px] rounded-xl border text-xs font-medium capitalize cursor-pointer ${
                  ap.textScale === s ? 'adv-primary-bg border-transparent' : 'adv-border hover:adv-surface-subtle'
                }`}
              >
                {s === 'xl' ? 'Extra Large' : s}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <h2 className="font-semibold text-sm">Feed Appearance</h2>
          <div className="grid grid-cols-3 gap-2">
            {(['compact', 'comfortable', 'editorial'] as FeedDensity[]).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => updateAppearance({feedDensity: d})}
                className={`min-h-[42px] rounded-xl border text-xs font-medium capitalize cursor-pointer ${
                  ap.feedDensity === d ? 'adv-primary-bg border-transparent' : 'adv-border hover:adv-surface-subtle'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <h2 className="font-semibold text-sm">Navigation Appearance</h2>
          <div className="grid grid-cols-3 gap-2">
            {(['labeled', 'minimal', 'floating'] as NavStyle[]).map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => updateAppearance({navStyle: n})}
                className={`min-h-[42px] rounded-xl border text-xs font-medium capitalize cursor-pointer ${
                  ap.navStyle === n ? 'adv-primary-bg border-transparent' : 'adv-border hover:adv-surface-subtle'
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>

        <div className="pt-3 border-t adv-border space-y-3 text-sm">
          <label className="flex items-center justify-between cursor-pointer">
            <span>High contrast borders & muted text</span>
            <input type="checkbox" checked={ap.highContrast} onChange={(e) => updateAppearance({highContrast: e.target.checked})} />
          </label>
          <label className="flex items-center justify-between cursor-pointer">
            <span>Reduce motion & transitions</span>
            <input type="checkbox" checked={ap.reducedMotion} onChange={(e) => updateAppearance({reducedMotion: e.target.checked})} />
          </label>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs adv-muted">
          {supabaseConnected
            ? 'Preferences sync across devices via Supabase.'
            : 'Saved automatically on this device. Connect Supabase to sync across devices.'}
        </p>
        <button
          type="button"
          onClick={() => showToast('Appearance preferences saved.', 'success')}
          className="min-h-[44px] px-5 rounded-xl adv-primary-bg text-sm font-medium cursor-pointer"
        >
          Save preferences
        </button>
      </div>
    </div>
  );
};
