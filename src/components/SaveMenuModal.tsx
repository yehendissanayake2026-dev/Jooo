import { REALM_TIERS } from '@/src/data/cultivation';
import { PlayerState } from '@/src/types/game';
import { formatAge, loadGameFromSlot } from '@/src/utils/engine';

interface SaveMenuModalProps {
  player: PlayerState;
  muted: boolean;
  onToggleMute: () => void;
  onSaveSlot: (slot: number) => void;
  onLoadSlot: (slot: number) => void;
  onReturnTitle: () => void;
  onClose: () => void;
}

export function SaveMenuModal({
  player,
  muted,
  onToggleMute,
  onSaveSlot,
  onLoadSlot,
  onReturnTitle,
  onClose,
}: SaveMenuModalProps) {
  const slots = [1, 2, 3];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="save-menu-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
    >
      <div className="w-full max-w-lg rounded-xl border border-[#D8D0BE]/16 bg-[#121720] p-6">
        <div className="flex items-center justify-between border-b border-[#D8D0BE]/10 pb-4">
          <h2
            id="save-menu-title"
            className="font-serif text-xl font-semibold text-[#F3EFE6]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Chronicle Ledger & Settings
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] rounded-md px-3 text-xs font-medium text-[#A9A295] hover:bg-[#1C2432] hover:text-[#F3EFE6]"
          >
            Close
          </button>
        </div>

        <div className="mt-4 flex items-center justify-between rounded-lg bg-[#0B0E13] px-4 py-3">
          <div>
            <p className="text-sm font-medium text-[#E8E2D5]">Sound Effects</p>
            <p className="text-xs text-[#8E887C]">Synthesized jade chimes, strikes, and tribulation thunder.</p>
          </div>
          <button
            type="button"
            onClick={onToggleMute}
            className="min-h-[36px] whitespace-nowrap rounded-md border border-[#D8D0BE]/18 px-3.5 py-1.5 text-xs font-semibold text-[#E8E2D5] hover:bg-[#1C2432]"
          >
            {muted ? 'Unmute Audio' : 'Mute Audio'}
          </button>
        </div>

        <div className="mt-5 space-y-2.5">
          <p className="text-xs font-medium text-[#A9A295]">
            Save Slots · Active: {player.protagonistName} ({REALM_TIERS[player.realmIndex]?.name})
          </p>
          {slots.map((slot) => {
            const existing = loadGameFromSlot(slot);
            const tier = existing ? REALM_TIERS[existing.state.realmIndex] : null;
            return (
              <div
                key={slot}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#D8D0BE]/10 bg-[#0B0E13] px-4 py-3"
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium text-[#E8E2D5]">Slot {slot}</div>
                  <div className="text-xs text-[#8E887C] tabular-nums">
                    {existing && tier
                      ? `${existing.state.protagonistName} · ${tier.name} · ${formatAge(existing.state.ageYears, existing.state.ageMonths)}`
                      : 'Empty Ledger'}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onSaveSlot(slot)}
                    className="min-h-[36px] whitespace-nowrap rounded-md bg-[#2EB88A]/18 px-3 py-1.5 text-xs font-semibold text-[#42D3A2] hover:bg-[#2EB88A]/28"
                  >
                    Save
                  </button>
                  {existing && (
                    <button
                      type="button"
                      onClick={() => onLoadSlot(slot)}
                      className="min-h-[36px] whitespace-nowrap rounded-md bg-[#1C2432] px-3 py-1.5 text-xs font-medium text-[#E8E2D5] hover:bg-[#273245]"
                    >
                      Load
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-6 flex items-center justify-between border-t border-[#D8D0BE]/10 pt-4">
          <button
            type="button"
            onClick={onReturnTitle}
            className="min-h-[38px] whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium text-[#C94A4A] hover:bg-[#C94A4A]/10"
          >
            Return to Title Screen
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[38px] whitespace-nowrap rounded-lg bg-[#2EB88A] px-5 py-1.5 text-xs font-semibold text-[#08120E] hover:bg-[#38CC9A]"
          >
            Resume
          </button>
        </div>
      </div>
    </div>
  );
}
