import clsx from 'clsx';
import React, { useCallback, useEffect, useState } from 'react';
import { TbBoxMargin } from 'react-icons/tb';
import { RxLineHeight } from 'react-icons/rx';
import { PiGear } from 'react-icons/pi';
import { useEnv } from '@/context/EnvContext';
import { useReaderStore } from '@/store/readerStore';
import { useBookViewState } from '@/app/reader/hooks/useBookViewState';
import { useSettingsStore } from '@/store/settingsStore';
import { useTranslation } from '@/hooks/useTranslation';
import { saveViewSettings } from '@/helpers/settings';
import Slider from '@/components/Slider';
import type { ViewSettings } from '@/types/book';

// Values are mapped from Folio's six named book styles (js/type/styles.js).
// The reader also applies each style's text-measure proportion responsively;
// print-only running heads, drop caps and optical typesetting are separate work.
const FOLIO_LAYOUTS = {
  novel: { label: 'Novel', fontFamily: 'Folio Garamond', fontCategory: 'serif', defaultFont: 'Serif', fontSize: 15.2, lineHeight: 1.26, paragraphMargin: 0, wordSpacing: 3.8, textIndent: 1.2, fullJustification: true, hyphenation: true },
  essay: { label: 'Essay', fontFamily: 'Folio Source', fontCategory: 'serif', defaultFont: 'Serif', fontSize: 13.07, lineHeight: 1.46, paragraphMargin: 0, wordSpacing: 3.27, textIndent: 1.2, fullJustification: true, hyphenation: true },
  modern: { label: 'Modern', fontFamily: 'Folio Inter', fontCategory: 'sans', defaultFont: 'Sans Serif', fontSize: 11.87, lineHeight: 1.6, paragraphMargin: 0.5, wordSpacing: 2.97, textIndent: 0, fullJustification: false, hyphenation: false },
  classic: { label: 'Classic', fontFamily: 'Folio Baskerville', fontCategory: 'serif', defaultFont: 'Serif', fontSize: 11.6, lineHeight: 1.5, paragraphMargin: 0, wordSpacing: 2.9, textIndent: 1.2, fullJustification: true, hyphenation: true },
  study: { label: 'Study', fontFamily: 'Folio Termes', fontCategory: 'serif', defaultFont: 'Serif', fontSize: 13.33, lineHeight: 1.24, paragraphMargin: 0, wordSpacing: 3.33, textIndent: 1.2, fullJustification: true, hyphenation: true },
  antique: { label: 'Antique', fontFamily: 'Folio Old Standard', fontCategory: 'serif', defaultFont: 'Serif', fontSize: 13.87, lineHeight: 1.18, paragraphMargin: 0, wordSpacing: 3.47, textIndent: 1.7, fullJustification: true, hyphenation: true },
} as const;

const FONT_SIZE_LIMITS = {
  MIN: 8,
  MAX: 30,
  DEFAULT: 16,
} as const;

const LINE_HEIGHT_LIMITS = {
  MIN: 8,
  MAX: 24,
  DEFAULT: 16,
  MULTIPLIER: 10,
} as const;

const MARGIN_CONSTANTS = {
  MAX_MARGIN_PX: 88,
  MAX_GAP_PERCENT: 10,
  MARGIN_RATIO: 50,
} as const;

interface FontLayoutPanelProps {
  bookKey: string;
  actionTab: string;
  bottomOffset: string;
  marginIconSize: number;
  forceMobileLayout: boolean;
  // Keeps the panel clear of iPhone Duo's side status strip (#6307).
  insetStyle?: React.CSSProperties;
}

export const FontLayoutPanel: React.FC<FontLayoutPanelProps> = ({
  bookKey,
  actionTab,
  bottomOffset,
  marginIconSize,
  forceMobileLayout,
  insetStyle,
}) => {
  const _ = useTranslation();
  const [folioPreset, setFolioPreset] = useState('');
  const { envConfig, appService } = useEnv();
  const getView = useReaderStore((s) => s.getView);
  const getViewSettings = useReaderStore((s) => s.getViewSettings);
  const setHoveredBookKey = useReaderStore((s) => s.setHoveredBookKey);
  useBookViewState(bookKey);
  const { setSettingsDialogBookKey, setSettingsDialogOpen, setRequestedPanel } = useSettingsStore();
  const viewSettings = getViewSettings(bookKey);
  const view = getView(bookKey);

  // Keep the selector in sync when the panel is reopened or settings are
  // changed elsewhere. Only mark a preset when all of its defining values
  // still match; a manual tweak returns the selector to the neutral state.
  useEffect(() => {
    if (!viewSettings) return;
    const matchingPreset = Object.entries(FOLIO_LAYOUTS).find(([, preset]) =>
      viewSettings[preset.fontCategory === 'serif' ? 'serifFont' : 'sansSerifFont'] === preset.fontFamily &&
      viewSettings.defaultFont === preset.defaultFont &&
      viewSettings.defaultFontSize === preset.fontSize &&
      viewSettings.lineHeight === preset.lineHeight &&
      viewSettings.paragraphMargin === preset.paragraphMargin &&
      viewSettings.wordSpacing === preset.wordSpacing &&
      viewSettings.textIndent === preset.textIndent &&
      viewSettings.fullJustification === preset.fullJustification &&
      viewSettings.hyphenation === preset.hyphenation &&
      viewSettings.overrideFont === true &&
      viewSettings.overrideLayout === true &&
      viewSettings.useBookLayout === false
    );
    setFolioPreset(matchingPreset?.[0] ?? '');
  }, [viewSettings]);

  const handleFontSizeChange = useCallback(
    async (value: number) => {
      const currentSettings = getViewSettings(bookKey);
      const preset = currentSettings
        ? Object.values(FOLIO_LAYOUTS).find(
            (candidate) =>
              currentSettings.defaultFont === candidate.defaultFont &&
              currentSettings[
                candidate.fontCategory === 'serif' ? 'serifFont' : 'sansSerifFont'
              ] === candidate.fontFamily,
          )
        : undefined;
      if (preset && preset.fontSize > 0) {
        // Folio tightens leading slightly as type grows, while keeping its
        // word space proportional to the em size. Preserve both relationships
        // when the reader adjusts the preset's font-size slider.
        const sizeScale = value / preset.fontSize;
        const leadingScale = sizeScale > 1 ? 1 - (sizeScale - 1) * 0.14 : 1;
        await saveViewSettings(
          envConfig,
          bookKey,
          'lineHeight',
          preset.lineHeight * leadingScale,
        );
        await saveViewSettings(
          envConfig,
          bookKey,
          'wordSpacing',
          preset.wordSpacing * sizeScale,
        );
      }
      await saveViewSettings(envConfig, bookKey, 'defaultFontSize', value);
    },
    [envConfig, bookKey, getViewSettings],
  );

  const handleMarginChange = useCallback(
    (value: number) => {
      const currentViewSettings = getViewSettings(bookKey);
      if (!currentViewSettings) return;

      const { MAX_MARGIN_PX, MAX_GAP_PERCENT } = MARGIN_CONSTANTS;
      const marginPx = Math.round((value / 100) * MAX_MARGIN_PX);
      const gapPercent = Math.round((value / 100) * MAX_GAP_PERCENT);

      currentViewSettings.marginTopPx = marginPx;
      currentViewSettings.marginBottomPx = marginPx / 2;
      currentViewSettings.marginLeftPx = marginPx / 2;
      currentViewSettings.marginRightPx = marginPx / 2;

      saveViewSettings(envConfig, bookKey, 'gapPercent', gapPercent, false, false);
      view?.renderer.setAttribute('margin', `${marginPx}px`);
      view?.renderer.setAttribute('gap', `${gapPercent}%`);

      if (currentViewSettings?.scrolled) {
        view?.renderer.setAttribute('flow', 'scrolled');
      }
    },
    [envConfig, bookKey, view, getViewSettings],
  );

  const handleLineHeightChange = useCallback(
    (value: number) => {
      saveViewSettings(envConfig, bookKey, 'lineHeight', value / LINE_HEIGHT_LIMITS.MULTIPLIER);
    },
    [envConfig, bookKey],
  );

  const handleFolioPresetChange = useCallback(
    async (presetId: string) => {
      setFolioPreset(presetId);
      const preset = FOLIO_LAYOUTS[presetId as keyof typeof FOLIO_LAYOUTS];
      if (!preset) return;
      const changes: [keyof ViewSettings, ViewSettings[keyof ViewSettings]][] = [
        [preset.fontCategory === 'serif' ? 'serifFont' : 'sansSerifFont', preset.fontFamily],
        ['defaultFont', preset.defaultFont],
        ['fontWeight', 400],
        ['defaultFontSize', preset.fontSize],
        ['lineHeight', preset.lineHeight],
        ['paragraphMargin', preset.paragraphMargin],
        // Folio's base composition uses a 0.25em word space; Readest stores it in CSS px.
        ['wordSpacing', preset.wordSpacing],
        ['textIndent', preset.textIndent],
        ['letterSpacing', 0],
        ['wordSpacing', 0],
        ['fullJustification', preset.fullJustification],
        ['hyphenation', preset.hyphenation],
        ['overrideFont', true],
        ['overrideLayout', true],
        // Folio presets must override the EPUB's own paragraph rules; Readest
        // skips these styles entirely while "Use Book Layout" is enabled.
        ['useBookLayout', false],
      ];
      for (const [key, value] of changes) {
        await saveViewSettings(envConfig, bookKey, key, value as never);
      }
    },
    [envConfig, bookKey],
  );

  const handleOpenSettings = useCallback(() => {
    setHoveredBookKey('');
    setSettingsDialogBookKey(bookKey);
    setRequestedPanel('Font');
    setSettingsDialogOpen(true);
  }, [
    bookKey,
    setHoveredBookKey,
    setSettingsDialogBookKey,
    setRequestedPanel,
    setSettingsDialogOpen,
  ]);

  const getMarginProgressValue = useCallback((marginPx: number, gapPercent: number) => {
    const { MAX_MARGIN_PX, MAX_GAP_PERCENT, MARGIN_RATIO } = MARGIN_CONSTANTS;
    return (marginPx / MAX_MARGIN_PX + gapPercent / MAX_GAP_PERCENT) * MARGIN_RATIO;
  }, []);

  const classes = clsx(
    'footerbar-font-mobile not-eink:bg-base-200 eink:bg-base-100 absolute flex w-full flex-col items-center gap-y-8 px-4 transition-all',
    'eink:border-base-content eink:border-t',
    !forceMobileLayout && 'sm:hidden',
    // Paddings stay constant in both states (the slide is transform-only) so
    // offsetHeight always reports the panel's settled height; the TTS mini
    // player measures it to stack above the expanded panel.
    'pb-4 pt-8',
    actionTab === 'font'
      ? 'pointer-events-auto translate-y-0 ease-out'
      : 'pointer-events-none invisible translate-y-full overflow-hidden ease-in',
  );

  return (
    <div
      className={classes}
      style={{
        bottom: appService?.isAndroidApp
          ? `calc(env(safe-area-inset-bottom) + 64px)`
          : bottomOffset,
        ...insetStyle,
      }}
    >
      <Slider
        label={_('Font Size')}
        initialValue={viewSettings?.defaultFontSize ?? FONT_SIZE_LIMITS.DEFAULT}
        bubbleLabel={`${viewSettings?.defaultFontSize ?? FONT_SIZE_LIMITS.DEFAULT}`}
        minLabel='A'
        maxLabel='A'
        minClassName='text-xs'
        maxClassName='text-base'
        onChange={handleFontSizeChange}
        min={FONT_SIZE_LIMITS.MIN}
        max={FONT_SIZE_LIMITS.MAX}
      />
      <div className='flex w-full flex-col gap-2'>
        <label className='text-sm font-medium' htmlFor='folio-layout-preset'>Folio typography & layout</label>
        <select
          id='folio-layout-preset'
          className='select select-bordered select-sm w-full'
          value={folioPreset}
          onChange={(event) => void handleFolioPresetChange(event.target.value)}
        >
          <option value=''>Choose a Folio book style…</option>
          {Object.entries(FOLIO_LAYOUTS).map(([id, preset]) => (
            <option key={id} value={id}>{preset.label}</option>
          ))}
        </select>
        <p className='text-xs text-base-content/60'>Applies Folio's typography, spacing, indentation, justification, hyphenation and responsive text measure.</p>
      </div>
      <div className='flex w-full items-center justify-between gap-x-6'>
        <Slider
          label={_('Page Margin')}
          initialValue={getMarginProgressValue(
            viewSettings?.marginTopPx ?? 44,
            viewSettings?.gapPercent ?? 5,
          )}
          bubbleElement={<TbBoxMargin size={marginIconSize} />}
          minLabel={_('Small')}
          maxLabel={_('Large')}
          step={10}
          onChange={handleMarginChange}
        />
        <Slider
          label={_('Line Spacing')}
          initialValue={(viewSettings?.lineHeight ?? 1.6) * LINE_HEIGHT_LIMITS.MULTIPLIER}
          bubbleElement={<RxLineHeight size={marginIconSize} />}
          minLabel={_('Small')}
          maxLabel={_('Large')}
          min={LINE_HEIGHT_LIMITS.MIN}
          max={LINE_HEIGHT_LIMITS.MAX}
          onChange={handleLineHeightChange}
        />
      </div>
      {/* -mt-4 halves the container's gap-y-8 above this row: the sliders are
          peers of each other, this is a trailing escape hatch and reads better
          tucked closer. `self-end` follows `dir`, so it mirrors in RTL. */}
      <button
        type='button'
        className='btn btn-ghost btn-sm text-base-content/70 -mt-4 h-8 min-h-8 gap-1.5 self-end px-2 font-normal'
        onClick={handleOpenSettings}
      >
        <PiGear size={16} />
        {_('More Settings')}
      </button>
    </div>
  );
};
