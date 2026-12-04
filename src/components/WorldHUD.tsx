import { WORLD_QUESTS, WORLD_REALMS } from '@/src/data/worldData';
import { PlayerWorldProfile, WorldHudSnapshot } from '@/src/types/world';

interface WorldHUDProps {
  profile: PlayerWorldProfile;
  hud: WorldHudSnapshot;
  hudCollapsed: boolean;
  mobileControls: boolean;
  muted: boolean;
  onToggleCollapse: () => void;
  onToggleMobileControls: () => void;
  onCastArt: (index: 0 | 1 | 2) => void;
  onToggleMeditation: () => void;
  onInteract: () => void;
  onOpenBreakthrough: () => void;
  onOpenQuests: () => void;
  onOpenBag: () => void;
  onFastTravel: (x: number, z: number, label: string) => void;
  onToggleMute: () => void;
}

export function WorldHUD({
  profile,
  hud,
  hudCollapsed,
  mobileControls,
  muted,
  onToggleCollapse,
  onToggleMobileControls,
  onCastArt,
  onToggleMeditation,
  onInteract,
  onOpenBreakthrough,
  onOpenQuests,
  onOpenBag,
  onFastTravel,
  onToggleMute,
}: WorldHUDProps) {
  const tier = WORLD_REALMS[profile.realmIndex];
  const nextTier = WORLD_REALMS[profile.realmIndex + 1];
  const qiPct = Math.min(100, Math.round((profile.qi / tier.maxQi) * 100));
  const hpPct = Math.max(0, Math.round((profile.hp / profile.maxHp) * 100));
  const readyBreakthrough = profile.qi >= tier.maxQi && Boolean(nextTier);

  const activeQuest = WORLD_QUESTS.find((q) => profile.quests.activeQuestIds.includes(q.id));

  const getQuestProgressText = () => {
    if (!activeQuest) return 'All main sect decrees completed — roam and ascend.';
    if (activeQuest.type === 'collect_item' && activeQuest.targetId) {
      const count = profile.inventory[activeQuest.targetId] || 0;
      return `${activeQuest.title} (${Math.min(count, activeQuest.requiredCount)}/${activeQuest.requiredCount})`;
    }
    if (activeQuest.type === 'kill_monsters') {
      return `${activeQuest.title} (${Math.min(profile.quests.killsTotal, activeQuest.requiredCount)}/${activeQuest.requiredCount})`;
    }
    return activeQuest.title;
  };

  const toRadar = (val: number) => 56 + (val / 118) * 50;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 select-none">
      {/* Top-Left: Cultivator Vitals & Realm */}
      <div className="pointer-events-auto absolute top-3 left-3 w-[198px] rounded-xl border border-[#D8D0BE]/14 bg-[#0D121A]/92 p-3 text-[#E8E2D5] sm:top-4 sm:left-4 sm:w-[296px] sm:p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-1">
          <span className="font-serif text-xs font-semibold text-[#F3EFE6] sm:text-sm" style={{ fontFamily: 'var(--font-display)' }}>
            {profile.name}
          </span>
          <span className="text-[11px] font-medium text-[#2EB88A] sm:text-xs">
            {tier.name}
          </span>
        </div>

        <div className="mt-2 space-y-1.5 text-[11px] sm:mt-3 sm:space-y-2 sm:text-xs">
          <div>
            <div className="flex justify-between">
              <span className="text-[#9E978B]">HP</span>
              <span className="font-mono tabular-nums">
                {profile.hp}/{profile.maxHp}
              </span>
            </div>
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#1B222F]">
              <div className="h-full bg-[#C94A4A]" style={{ width: `${hpPct}%` }} />
            </div>
          </div>

          <div>
            <div className="flex justify-between">
              <span className="text-[#9E978B]">Qi</span>
              <span className="font-mono text-[#2EB88A] tabular-nums">
                {qiPct}%
              </span>
            </div>
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#1B222F]">
              <div className="h-full bg-[#2EB88A]" style={{ width: `${qiPct}%` }} />
            </div>
          </div>
        </div>

        <div className="mt-2 flex items-center justify-between border-t border-[#D8D0BE]/10 pt-2 font-mono text-[10px] text-[#C7C1B5] tabular-nums sm:mt-3 sm:pt-2.5 sm:text-[11px]">
          <span>Spirit {profile.spirit}</span>
          <span className="text-[#D4A853]">Stones {profile.spiritStones}</span>
          <span className="hidden sm:inline">Bead {profile.beadCharge}%</span>
        </div>

        {profile.sectBounty > 0 && (
          <p className="mt-1.5 text-[10px] font-medium text-[#E07575] sm:text-[11px]">
            Bounty Lv.{profile.sectBounty}
          </p>
        )}
      </div>

      {/* Top-Center: Zone Title & Target Reticle */}
      <div className="pointer-events-none absolute top-3 left-1/2 hidden -translate-x-1/2 text-center md:block">
        <div className="rounded-lg border border-[#D8D0BE]/12 bg-[#0D121A]/88 px-4 py-1.5 text-xs text-[#E8E2D5]">
          {hud.zoneLabel}
        </div>

        {hud.targetMonster && (
          <div className="mt-2.5 w-72 rounded-lg border border-[#C94A4A]/45 bg-[#0D121A]/94 px-4 py-2.5 text-left">
            <div className="flex items-baseline justify-between gap-2 text-xs">
              <span className="font-semibold text-[#F3EFE6]">{hud.targetMonster.name}</span>
              <span className="font-mono text-[11px] text-[#E8E2D5] tabular-nums">
                {hud.targetMonster.hp}/{hud.targetMonster.maxHp}
              </span>
            </div>
            <p className="text-[11px] text-[#C94A4A]">{hud.targetMonster.realmLabel}</p>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#1C2330]">
              <div
                className="h-full bg-[#C94A4A]"
                style={{ width: `${Math.max(0, Math.round((hud.targetMonster.hp / hud.targetMonster.maxHp) * 100))}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Mobile Compact Target Bar (visible < md) */}
      {hud.targetMonster && (
        <div className="pointer-events-none fixed top-36 left-1/2 w-56 -translate-x-1/2 rounded-lg border border-[#C94A4A]/45 bg-[#0D121A]/92 px-3 py-1.5 md:hidden">
          <div className="flex justify-between text-[11px]">
            <span className="truncate font-semibold text-[#F3EFE6]">{hud.targetMonster.name}</span>
            <span className="font-mono text-[#E8E2D5] tabular-nums">
              {hud.targetMonster.hp}/{hud.targetMonster.maxHp}
            </span>
          </div>
          <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#1C2330]">
            <div
              className="h-full bg-[#C94A4A]"
              style={{ width: `${Math.max(0, Math.round((hud.targetMonster.hp / hud.targetMonster.maxHp) * 100))}%` }}
            />
          </div>
        </div>
      )}

      {/* Top-Right: Mobile Quick Menu (< sm) + Desktop Radar & Objective */}
      <div className="pointer-events-auto absolute top-3 right-3 flex flex-col items-end gap-2 sm:hidden">
        <div className="flex items-center gap-1.5">
          {readyBreakthrough && (
            <button
              type="button"
              onClick={onOpenBreakthrough}
              className="min-h-[38px] rounded-lg bg-[#D4A853] px-2.5 text-[11px] font-semibold text-[#110D06]"
            >
              Ascend
            </button>
          )}
          <button
            type="button"
            onClick={onOpenQuests}
            className="min-h-[38px] rounded-lg border border-[#D8D0BE]/18 bg-[#0D121A]/92 px-2.5 text-[11px] font-medium text-[#E8E2D5]"
          >
            Quests
          </button>
          <button
            type="button"
            onClick={onOpenBag}
            className="min-h-[38px] rounded-lg border border-[#D8D0BE]/18 bg-[#0D121A]/92 px-2.5 text-[11px] font-medium text-[#E8E2D5]"
          >
            Bag
          </button>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onFastTravel(-40, -28, 'Hengyue Sect')}
            className="min-h-[32px] rounded bg-[#0D121A]/90 px-2 text-[10px] text-[#D4A853]"
          >
            Sect
          </button>
          <button
            type="button"
            onClick={() => onFastTravel(28, 6, 'Whispering Forest')}
            className="min-h-[32px] rounded bg-[#0D121A]/90 px-2 text-[10px] text-[#2EB88A]"
          >
            Forest
          </button>
          <button
            type="button"
            onClick={() => onFastTravel(-44, 52, 'Falling Star Ruins')}
            className="min-h-[32px] rounded bg-[#0D121A]/90 px-2 text-[10px] text-[#E07575]"
          >
            Ruins
          </button>
          <button
            type="button"
            onClick={onToggleMobileControls}
            className="min-h-[32px] rounded border border-[#D8D0BE]/15 bg-[#0D121A]/90 px-2 text-[10px] text-[#9E978B]"
          >
            {mobileControls ? 'Pad On' : 'Pad Off'}
          </button>
        </div>
      </div>

      <div className="pointer-events-auto absolute top-4 right-4 hidden w-[278px] rounded-xl border border-[#D8D0BE]/14 bg-[#0D121A]/92 p-3.5 sm:block">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-medium text-[#D4A853]">Current Objective</p>
            <p className="mt-1 text-xs leading-snug text-[#E8E2D5]">{getQuestProgressText()}</p>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => onFastTravel(-40, -28, 'Hengyue Sect')}
                className="rounded bg-[#19212E] px-2 py-1 text-[10px] font-medium text-[#C7C1B5] hover:bg-[#232E40]"
              >
                To Sect
              </button>
              <button
                type="button"
                onClick={() => onFastTravel(28, 6, 'Whispering Forest')}
                className="rounded bg-[#19212E] px-2 py-1 text-[10px] font-medium text-[#C7C1B5] hover:bg-[#232E40]"
              >
                To Forest
              </button>
              <button
                type="button"
                onClick={() => onFastTravel(-44, 52, 'Falling Star Ruins')}
                className="rounded bg-[#19212E] px-2 py-1 text-[10px] font-medium text-[#C7C1B5] hover:bg-[#232E40]"
              >
                To Ruins
              </button>
            </div>
          </div>

          <svg viewBox="0 0 112 112" className="h-24 w-24 shrink-0 rounded-lg border border-[#D8D0BE]/12 bg-[#080B10]">
            <circle cx={toRadar(-48)} cy={toRadar(-38)} r="10" fill="rgba(212,168,83,0.16)" />
            <circle cx={toRadar(55)} cy={toRadar(8)} r="16" fill="rgba(46,184,138,0.12)" />
            <circle cx={toRadar(-56)} cy={toRadar(58)} r="12" fill="rgba(201,74,74,0.14)" />

            {hud.resources.map(
              (r) =>
                r.ready && (
                  <circle
                    key={r.uid}
                    cx={toRadar(r.x)}
                    cy={toRadar(r.z)}
                    r="1.8"
                    fill={r.kind === 'spirit_vein' ? '#5AE8C2' : '#96E6B3'}
                  />
                )
            )}

            {hud.monsters.map(
              (m) =>
                m.alive && (
                  <circle key={m.uid} cx={toRadar(m.x)} cy={toRadar(m.z)} r="2.2" fill="#E05A5A" />
                )
            )}

            {hud.npcs.map(
              (n) =>
                !n.defeated && (
                  <rect
                    key={n.id}
                    x={toRadar(n.x) - 2}
                    y={toRadar(n.z) - 2}
                    width="4"
                    height="4"
                    fill={n.hostile ? '#FF5252' : '#D4A853'}
                  />
                )
            )}

            <circle cx={toRadar(hud.playerX)} cy={toRadar(hud.playerZ)} r="3.2" fill="#FFFFFF" />
          </svg>
        </div>

        {mobileControls && (
          <div className="mt-2.5 flex flex-wrap items-center justify-end gap-1.5 border-t border-[#D8D0BE]/10 pt-2">
            {readyBreakthrough && (
              <button
                type="button"
                onClick={onOpenBreakthrough}
                className="rounded bg-[#D4A853] px-2.5 py-1 text-[11px] font-semibold text-[#110D06]"
              >
                Breakthrough
              </button>
            )}
            <button
              type="button"
              onClick={onOpenQuests}
              className="rounded bg-[#19212E] px-2.5 py-1 text-[11px] text-[#E8E2D5]"
            >
              Quests
            </button>
            <button
              type="button"
              onClick={onOpenBag}
              className="rounded bg-[#19212E] px-2.5 py-1 text-[11px] text-[#E8E2D5]"
            >
              Bag
            </button>
            <button
              type="button"
              onClick={onToggleMobileControls}
              className="rounded bg-[#19212E] px-2.5 py-1 text-[11px] text-[#9E978B]"
            >
              Hide Pad
            </button>
          </div>
        )}
      </div>

      {/* Desktop Context Interaction Prompt (Mobile has its own thumb button in MobileControls) */}
      {hud.nearbyPrompt && !mobileControls && (
        <div className="pointer-events-auto fixed bottom-28 left-1/2 -translate-x-1/2">
          <button
            type="button"
            onClick={onInteract}
            className="rounded-lg border border-[#D4A853]/55 bg-[#121720]/96 px-5 py-2.5 text-center transition-colors hover:border-[#D4A853] hover:bg-[#19212E]"
          >
            <div className="text-xs font-semibold text-[#F3EFE6]">{hud.nearbyPrompt.label}</div>
            <div className="text-[11px] text-[#D4A853]">{hud.nearbyPrompt.sublabel}</div>
          </button>
        </div>
      )}

      {/* Desktop Unified Collapsible Bottom Control Dock (hidden when Touch Pad is active so thumb zones stay clear) */}
      {!mobileControls && (
        <div className="pointer-events-auto fixed bottom-4 left-1/2 flex w-[min(940px,95vw)] -translate-x-1/2 flex-col items-center">
          <button
            type="button"
            onClick={onToggleCollapse}
            className="mb-1.5 rounded-t-md border border-b-0 border-[#D8D0BE]/14 bg-[#0D121A]/94 px-3.5 py-1 text-[11px] font-medium text-[#A9A295] hover:text-[#F3EFE6]"
          >
            {hudCollapsed ? 'Show Controls (H)' : 'Hide Controls (H)'}
          </button>

          {!hudCollapsed && (
            <div className="flex w-full flex-wrap items-center justify-between gap-2 rounded-xl border border-[#D8D0BE]/14 bg-[#0D121A]/94 px-4 py-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onCastArt(0)}
                  className="min-h-[38px] whitespace-nowrap rounded-lg bg-[#1A2332] px-3 py-1.5 text-xs font-medium text-[#F3EFE6] hover:bg-[#243146]"
                >
                  [1] Sword Slash
                </button>
                <button
                  type="button"
                  disabled={hud.artCooldowns[1] > 0}
                  onClick={() => onCastArt(1)}
                  className="min-h-[38px] whitespace-nowrap rounded-lg bg-[#1A2332] px-3 py-1.5 text-xs font-medium text-[#EBD49E] hover:bg-[#243146] disabled:opacity-45"
                >
                  [2] Bead Seal {hud.artCooldowns[1] > 0 ? `(${hud.artCooldowns[1].toFixed(1)}s)` : ''}
                </button>
                <button
                  type="button"
                  disabled={hud.artCooldowns[2] > 0}
                  onClick={() => onCastArt(2)}
                  className="min-h-[38px] whitespace-nowrap rounded-lg bg-[#1A2332] px-3 py-1.5 text-xs font-medium text-[#7CECC5] hover:bg-[#243146] disabled:opacity-45"
                >
                  [3] Sword Ray {hud.artCooldowns[2] > 0 ? `(${hud.artCooldowns[2].toFixed(1)}s)` : ''}
                </button>
                <button
                  type="button"
                  onClick={onToggleMeditation}
                  className={`min-h-[38px] whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    hud.isMeditating
                      ? 'bg-[#2EB88A] text-[#08120E]'
                      : 'border border-[#2EB88A]/40 bg-[#10241D] text-[#8CE6C6] hover:bg-[#173329]'
                  }`}
                >
                  {hud.isMeditating ? '[M] Meditating...' : '[M] Meditate'}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {readyBreakthrough && (
                  <button
                    type="button"
                    onClick={onOpenBreakthrough}
                    className="min-h-[38px] whitespace-nowrap rounded-lg bg-[#D4A853] px-3.5 py-1.5 text-xs font-semibold text-[#110D06] hover:bg-[#E4B966]"
                  >
                    Breakthrough
                  </button>
                )}
                <button
                  type="button"
                  onClick={onOpenQuests}
                  className="min-h-[38px] whitespace-nowrap rounded-lg border border-[#D8D0BE]/16 px-3 py-1.5 text-xs font-medium text-[#E8E2D5] hover:bg-[#1A2332]"
                >
                  Quests
                </button>
                <button
                  type="button"
                  onClick={onOpenBag}
                  className="min-h-[38px] whitespace-nowrap rounded-lg border border-[#D8D0BE]/16 px-3 py-1.5 text-xs font-medium text-[#E8E2D5] hover:bg-[#1A2332]"
                >
                  Bag & Bead
                </button>
                <button
                  type="button"
                  onClick={onToggleMobileControls}
                  className="min-h-[38px] whitespace-nowrap rounded-lg border border-[#D8D0BE]/16 px-3 py-1.5 text-xs font-medium text-[#9E978B] hover:text-[#E8E2D5]"
                >
                  Touch Pad
                </button>
                <button
                  type="button"
                  onClick={onToggleMute}
                  className="min-h-[38px] whitespace-nowrap rounded-lg border border-[#D8D0BE]/14 px-2.5 py-1.5 text-xs text-[#9E978B] hover:text-[#E8E2D5]"
                >
                  {muted ? 'Unmute' : 'Mute'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
