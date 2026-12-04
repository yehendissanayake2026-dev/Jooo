import { useState } from 'react';
import { SceneArtwork } from '@/src/components/SceneArtwork';
import { PlayerState } from '@/src/types/game';
import { REALM_TIERS } from '@/src/data/cultivation';
import { formatAge } from '@/src/utils/engine';

interface TitleScreenProps {
  existingSave: { savedAt: string; state: PlayerState } | null;
  onStartNew: (name: string) => void;
  onContinue: () => void;
}

export function TitleScreen({ existingSave, onStartNew, onContinue }: TitleScreenProps) {
  const [name, setName] = useState('Su Xuan');

  const savedTier = existingSave ? REALM_TIERS[existingSave.state.realmIndex] : null;

  return (
    <div className="min-h-screen bg-[#0B0E13] text-[#E8E2D5]">
      <main className="mx-auto max-w-[1280px] px-6 py-8 lg:px-10 lg:py-12">
        <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
          <div className="flex flex-col justify-between rounded-xl border border-[#D8D0BE]/12 bg-[#121720] p-8 lg:col-span-5 lg:p-10">
            <div>
              <p className="text-xs tracking-wide text-[#2EB88A]">
                Donghua Xianxia Chronicle · Interactive Cultivation RPG
              </p>
              <h1
                className="mt-4 text-balance font-serif text-4xl font-semibold leading-tight text-[#F3EFE6] lg:text-5xl"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Ashes of the Heaven-Defying Bead
              </h1>
              <p className="mt-5 text-[15px] leading-relaxed text-[#B6B0A4]">
                Born in rain-soaked Stone-Creek Village with an inferior spirit root, you unearth a cracked obsidian
                bead capable of distilling heaven-and-earth aura. Walk the brutal path from outer-court firewood servant
                to sovereign beyond the clouds.
              </p>

              <div className="mt-8 space-y-4">
                <div>
                  <label htmlFor="cultivator-name" className="block text-xs font-medium text-[#A9A295]">
                    Cultivator Name
                  </label>
                  <input
                    id="cultivator-name"
                    type="text"
                    maxLength={24}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Su Xuan"
                    className="mt-2 w-full rounded-lg border border-[#D8D0BE]/18 bg-[#0B0E13] px-4 py-3 text-sm text-[#F3EFE6] placeholder-[#6E6A62] focus:border-[#2EB88A] focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => onStartNew(name)}
                    className="min-h-[44px] whitespace-nowrap rounded-lg bg-[#2EB88A] px-6 py-2.5 text-sm font-semibold text-[#08120E] transition-colors hover:bg-[#38CC9A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2EB88A]"
                  >
                    Start Game
                  </button>

                  {existingSave && savedTier && (
                    <button
                      type="button"
                      onClick={onContinue}
                      className="min-h-[44px] whitespace-nowrap rounded-lg border border-[#D4A853]/45 bg-[#191F2B] px-5 py-2.5 text-sm font-medium text-[#EBD49E] transition-colors hover:border-[#D4A853] hover:bg-[#212938] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4A853]"
                    >
                      Continue ({existingSave.state.protagonistName})
                    </button>
                  )}
                </div>

                {existingSave && savedTier && (
                  <p className="text-xs text-[#9C968A] tabular-nums">
                    Latest Save: {existingSave.state.protagonistName} · {savedTier.name} ({savedTier.stage}) ·{' '}
                    {formatAge(existingSave.state.ageYears, existingSave.state.ageMonths)}
                  </p>
                )}
              </div>
            </div>

            <div className="mt-10 border-t border-[#D8D0BE]/10 pt-5 text-xs text-[#8C867A]">
              <span>Four Story Acts</span>
              <span aria-hidden="true" className="mx-2">·</span>
              <span>Seven Cultivation Realms</span>
              <span aria-hidden="true" className="mx-2">·</span>
              <span>Three Fate Endings</span>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-[#D8D0BE]/12 lg:col-span-7">
            <SceneArtwork backdrop="title_cliff" className="h-[340px] lg:h-full lg:min-h-[540px]">
              <div className="absolute inset-x-0 bottom-0 p-6 lg:p-8">
                <p className="text-xs text-[#D4A853]">
                  Prologue · Eastern Zhao Mountains
                </p>
                <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-[#E2DDD2]">
                  “If Heaven decrees that a mortal root cannot soar, then I shall shatter the decree and refine the
                  stars themselves.”
                </p>
              </div>
            </SceneArtwork>
          </div>
        </div>

        <section aria-label="Core Gameplay Pillars" className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="rounded-xl border border-[#D8D0BE]/10 bg-[#121720] p-6">
            <h2 className="font-serif text-base font-semibold text-[#F3EFE6]" style={{ fontFamily: 'var(--font-display)' }}>
              01. Branching Xianxia Story
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#A39D91]">
              Navigate sect intrigue at Hengyue Mountain, survive the Falling Star Ruins, and walk the mortal snows to
              comprehend your own Dao before facing Heaven’s Messenger.
            </p>
          </div>

          <div className="rounded-xl border border-[#D8D0BE]/10 bg-[#121720] p-6">
            <h2 className="font-serif text-base font-semibold text-[#F3EFE6]" style={{ fontFamily: 'var(--font-display)' }}>
              02. The Heaven-Defying Bead
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#A39D91]">
              Meditate through passing years, purify fallen cultivator essence inside the Bead’s mist space, and temper
              your Dantian without fatal meridian impurities.
            </p>
          </div>

          <div className="rounded-xl border border-[#D8D0BE]/10 bg-[#121720] p-6">
            <h2 className="font-serif text-base font-semibold text-[#F3EFE6]" style={{ fontFamily: 'var(--font-display)' }}>
              03. Tribulations & Spirit Arts
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#A39D91]">
              Endure multi-wave Heavenly Lightning to ascend realms from Qi Condensation to Soul Formation, then wield
              flying swords and soul banners in tactical combat.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
