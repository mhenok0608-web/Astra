import React, { useEffect, useState } from 'react';
import { BookOpen, CheckCircle2, Compass, Telescope } from 'lucide-react';
import { useFoundation } from '../context/FoundationContext';
import { OBSERVATORY_TARGETS, ObservatoryTarget } from '../data/referenceCatalog';
import { createId } from '../db/indexedDb';
import { EnvironmentHero, StarSparkle } from './DesignSystem';

const EARTH_IMG = '/src/assets/images/cosmos_observatory_earth_1796246163410.jpg';
const SPACE_IMG = '/src/assets/images/deep_space_nebula_survey_1796246167244.jpg';

export function ExplorationHubView() {
  const { data, saveJournalEntry, navigationIntent, clearNavigationIntent, navigateTo } =
    useFoundation();
  const [mode, setMode] = useState<'Earth Hub Observatory' | 'Deep Space Finder'>(
    'Earth Hub Observatory'
  );
  const targets = OBSERVATORY_TARGETS.filter((t) => t.mode === mode);
  const [selectedTarget, setSelectedTarget] = useState<ObservatoryTarget>(targets[0]);
  const [observationNotes, setObservationNotes] = useState('');
  const [imgError, setImgError] = useState(false);
  const [loggedBanner, setLoggedBanner] = useState<string | null>(null);

  const switchMode = (nextMode: 'Earth Hub Observatory' | 'Deep Space Finder') => {
    setMode(nextMode);
    setImgError(false);
    const nextTargets = OBSERVATORY_TARGETS.filter((t) => t.mode === nextMode);
    setSelectedTarget(nextTargets[0]);
    setLoggedBanner(null);
  };

  useEffect(() => {
    if (navigationIntent?.observatoryMode) {
      switchMode(navigationIntent.observatoryMode);
      clearNavigationIntent();
    }
  }, [navigationIntent, clearNavigationIntent]);

  const explorationLogs = data.journals.filter((j) => j.section === 'exploration');

  const handleLogObservation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!observationNotes.trim()) return;
    const now = new Date().toISOString();
    await saveJournalEntry(
      {
        id: createId('jrn_obs'),
        section: 'exploration',
        title: `${selectedTarget.name} (${selectedTarget.catalogId})`,
        date: now.slice(0, 10),
        status: 'completed',
        observatoryMode: mode,
        targetName: selectedTarget.name,
        coordinates: selectedTarget.coordinates,
        observationNotes: observationNotes.trim(),
        scientificContext: selectedTarget.scientificSummary,
        createdAt: now,
        updatedAt: now,
        history: [],
      },
      true
    );
    setObservationNotes('');
    setLoggedBanner(
      `Observation saved to Exploration Journal and linked to Activity Calendar (${selectedTarget.catalogId}).`
    );
  };

  return (
    <div className="space-y-6">
      <EnvironmentHero
        environment="exploration"
        compact
        kicker="Cosmos Legacy / UNIVERSE · Astronomical Observatory"
        title="Earth Hub Observatory & Deep Space Finder"
        description="Inspect planetary telemetry and extragalactic starfields. Viewing a celestial target never manufactures progress — log genuine scientific observations to record discoveries."
        actions={
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#0C1022]/65 border border-[#85BCEB]/30 backdrop-blur-xs">
            <button
              type="button"
              onClick={() => switchMode('Earth Hub Observatory')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                mode === 'Earth Hub Observatory'
                  ? 'bg-[#85BCEB] text-[#0B1224]'
                  : 'text-[#E3DCEB] hover:text-white'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              Earth Hub Observatory
            </button>
            <button
              type="button"
              onClick={() => switchMode('Deep Space Finder')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                mode === 'Deep Space Finder'
                  ? 'bg-[#85BCEB] text-[#0B1224]'
                  : 'text-[#E3DCEB] hover:text-white'
              }`}
            >
              <Telescope className="w-3.5 h-3.5" />
              Deep Space Finder
            </button>
          </div>
        }
      />

      {/* Observatory Viewport + Target Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <section className="lg:col-span-7 world-panel overflow-hidden flex flex-col">
          <div className="relative aspect-video w-full bg-[#070B18] overflow-hidden">
            {!imgError ? (
              <img
                src={mode === 'Earth Hub Observatory' ? EARTH_IMG : SPACE_IMG}
                alt={
                  mode === 'Earth Hub Observatory'
                    ? 'Low Earth Orbit atmospheric limb observation view'
                    : 'Deep-space optical telescope galaxy field survey'
                }
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#0F1930] via-[#131C3A] to-[#080C18] text-[#9CCAF0] text-xs font-mono">
                {mode} Optical Reference Viewport
              </div>
            )}
            <div
              key={selectedTarget.id}
              className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#080C18]/92 via-[#080C18]/50 to-transparent p-5 text-[#FAF6EE] motion-tab-enter"
            >
              <div className="text-[11px] font-mono text-[#E5B869] flex items-center gap-1.5">
                <StarSparkle className="w-2.5 h-2.5 star-twinkle" />
                <span>
                  {selectedTarget.catalogId} · {selectedTarget.coordinates}
                </span>
              </div>
              <div className="font-serif-display text-xl font-semibold mt-1">
                {selectedTarget.name}
              </div>
              <div className="text-xs text-[#C9D8EE] mt-0.5">{selectedTarget.domainTopic}</div>
            </div>
          </div>

          {/* Target Selector Strip */}
          <div className="p-4 border-t border-[#72608A]/14 dark:border-[#C4B5FD]/12 grid grid-cols-1 sm:grid-cols-3 gap-2.5 flex-1">
            {targets.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setSelectedTarget(t);
                  setLoggedBanner(null);
                }}
                className={`p-3 rounded-xl border text-left transition-all duration-150 cursor-pointer hover:-translate-y-0.5 active:translate-y-0 ${
                  selectedTarget.id === t.id
                    ? 'border-[#3F7CAE] dark:border-[#85BCEB] bg-[#3F7CAE]/10 dark:bg-[#85BCEB]/12 shadow-xs'
                    : 'border-[#72608A]/14 dark:border-[#C4B5FD]/12 bg-[#FAF6F0]/60 dark:bg-[#0F1427]/80 hover:border-[#B07E35]/40'
                }`}
              >
                <div className="text-[10px] font-mono text-[#3F7CAE] dark:text-[#85BCEB]">
                  {t.catalogId}
                </div>
                <div className="text-xs font-medium text-[#1E1B2E] dark:text-[#FAF6EE] mt-0.5 line-clamp-2">
                  {t.name}
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Scientific Context & Connected Observation Logger */}
        <section className="lg:col-span-5 world-panel p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div>
              <div className="text-xs font-mono text-[#9A6B26] dark:text-[#E5B869]">
                Reference Scientific Context
              </div>
              <h2 className="font-serif-display text-lg font-semibold text-[#1E1B2E] dark:text-[#FAF6EE] mt-0.5">
                {selectedTarget.name}
              </h2>
              <p className="text-xs text-[#58526E] dark:text-[#B8B3CF] leading-relaxed mt-2">
                {selectedTarget.scientificSummary}
              </p>
            </div>

            <div className="world-inset p-3.5 text-xs text-[#58526E] dark:text-[#C9C3DE]">
              <strong className="text-[#1E1B2E] dark:text-[#FAF6EE]">Suggested Inquiry:</strong>{' '}
              {selectedTarget.inquiryPrompt}
            </div>

            <form onSubmit={handleLogObservation} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-[#3C3752] dark:text-[#D5D0E6] mb-1">
                  Record Genuine Observation / Analysis
                </label>
                <textarea
                  rows={5}
                  required
                  value={observationNotes}
                  onChange={(e) => setObservationNotes(e.target.value)}
                  placeholder="Write your empirical observation, calculation, or literature synthesis..."
                  className="world-input w-full p-3 text-xs"
                />
              </div>
              <button
                type="submit"
                className="world-btn-primary w-full py-2.5 text-xs font-medium rounded-xl"
              >
                Log to Exploration Journal &amp; Activity Calendar
              </button>
            </form>

            {loggedBanner && (
              <div className="motion-tab-enter p-3 rounded-xl bg-[#4B7A63]/14 border border-[#4B7A63]/35 text-xs text-[#345B47] dark:text-[#9FD1B6] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 world-check-pop" />
                <span>{loggedBanner}</span>
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-[#72608A]/14 dark:border-[#C4B5FD]/12 flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B6485] dark:text-[#ADA7C7]">
            <div>
              Logged Exploration Observations:{' '}
              <span className="font-mono font-medium text-[#1E1B2E] dark:text-[#FAF6EE]">
                {explorationLogs.length}
              </span>
            </div>
            <button
              type="button"
              onClick={() => navigateTo('journals_library', { journalSection: 'exploration' })}
              className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-medium whitespace-nowrap"
            >
              <BookOpen className="w-3.5 h-3.5" />
              Open Exploration Journal
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
