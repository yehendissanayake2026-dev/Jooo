import { useRef, useState } from 'react';
import { NearbyPrompt } from '@/src/types/world';

interface MobileControlsProps {
  artCooldowns: [number, number, number];
  isMeditating: boolean;
  nearbyPrompt: NearbyPrompt | null;
  onMoveVector: (x: number, z: number, sprint: boolean) => void;
  onCastArt: (index: 0 | 1 | 2) => void;
  onJump: () => void;
  onInteract: () => void;
  onToggleMeditation: () => void;
}

const PAD_RADIUS = 52;

export function MobileControls({
  artCooldowns,
  isMeditating,
  nearbyPrompt,
  onMoveVector,
  onCastArt,
  onJump,
  onInteract,
  onToggleMeditation,
}: MobileControlsProps) {
  const padRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDashing, setIsDashing] = useState(false);

  const updateStick = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(PAD_RADIUS, dist);
    const angle = Math.atan2(dy, dx);
    const nx = dist > 0 ? Math.cos(angle) * clamped : 0;
    const ny = dist > 0 ? Math.sin(angle) * clamped : 0;

    setKnobOffset({ x: nx, y: ny });
    const normX = nx / PAD_RADIUS;
    const normZ = -ny / PAD_RADIUS;
    const dash = clamped >= PAD_RADIUS * 0.84;
    setIsDashing(dash);
    onMoveVector(normX, normZ, dash);
  };

  const resetStick = () => {
    pointerIdRef.current = null;
    setKnobOffset({ x: 0, y: 0 });
    setIsDashing(false);
    onMoveVector(0, 0, false);
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-30 select-none">
      {/* Left Thumb Analog Movement Pad */}
      <div
        ref={padRef}
        role="application"
        aria-label="Movement Joystick"
        onPointerDown={(e) => {
          e.stopPropagation();
          if (pointerIdRef.current !== null) return;
          pointerIdRef.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          updateStick(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (pointerIdRef.current !== e.pointerId) return;
          e.stopPropagation();
          updateStick(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          if (pointerIdRef.current !== e.pointerId) return;
          e.stopPropagation();
          resetStick();
        }}
        onPointerCancel={(e) => {
          if (pointerIdRef.current !== e.pointerId) return;
          resetStick();
        }}
        style={{ touchAction: 'none' }}
        className={`pointer-events-auto fixed bottom-6 left-5 flex h-[124px] w-[124px] items-center justify-center rounded-full border transition-colors ${
          isDashing
            ? 'border-[#2EB88A]/75 bg-[#0D1A16]/88'
            : 'border-[#D8D0BE]/22 bg-[#0D121A]/82'
        }`}
      >
        <div className="pointer-events-none absolute inset-3 rounded-full border border-[#D8D0BE]/10" />
        <div
          style={{
            transform: `translate3d(${knobOffset.x}px, ${knobOffset.y}px, 0)`,
          }}
          className={`pointer-events-none flex h-12 w-12 items-center justify-center rounded-full border text-[10px] font-semibold ${
            isDashing
              ? 'border-[#7CECC5] bg-[#2EB88A] text-[#08120E]'
              : 'border-[#D8D0BE]/35 bg-[#1B2432] text-[#E8E2D5]'
          }`}
        >
          {isDashing ? 'Dash' : 'Move'}
        </div>
      </div>

      {/* Right Thumb Combat & Action Pad */}
      <div
        style={{ touchAction: 'manipulation' }}
        className="pointer-events-auto fixed right-5 bottom-6 flex flex-col items-end gap-2.5"
      >
        {/* Top Action Row: Context Interact, Meditate, Leap */}
        <div className="flex items-center gap-2.5">
          {nearbyPrompt && (
            <button
              type="button"
              onClick={onInteract}
              className="flex h-12 min-w-[68px] items-center justify-center rounded-full border border-[#D4A853] bg-[#231B0E]/95 px-3.5 text-xs font-semibold text-[#F4D99B] active:scale-95"
            >
              {nearbyPrompt.kind === 'resource' ? 'Gather' : 'Interact'}
            </button>
          )}
          <button
            type="button"
            onClick={onToggleMeditation}
            className={`flex h-12 w-12 items-center justify-center rounded-full border text-[11px] font-semibold active:scale-95 ${
              isMeditating
                ? 'border-[#7CECC5] bg-[#2EB88A] text-[#08120E]'
                : 'border-[#D8D0BE]/24 bg-[#0D121A]/88 text-[#8CE6C6]'
            }`}
          >
            Med
          </button>
          <button
            type="button"
            onClick={onJump}
            className="flex h-12 w-12 items-center justify-center rounded-full border border-[#D8D0BE]/24 bg-[#0D121A]/88 text-[11px] font-semibold text-[#E8E2D5] active:scale-95"
          >
            Leap
          </button>
        </div>

        {/* Bottom Combat Row: Sword Ray, Bead Seal, Primary Slash */}
        <div className="flex items-end gap-2.5">
          <button
            type="button"
            disabled={artCooldowns[2] > 0}
            onClick={() => onCastArt(2)}
            className="flex h-12 w-12 items-center justify-center rounded-full border border-[#2EB88A]/45 bg-[#0D121A]/90 text-[11px] font-semibold text-[#7CECC5] active:scale-95 disabled:opacity-45"
          >
            {artCooldowns[2] > 0 ? `${artCooldowns[2].toFixed(0)}s` : 'Ray'}
          </button>
          <button
            type="button"
            disabled={artCooldowns[1] > 0}
            onClick={() => onCastArt(1)}
            className="flex h-12 w-12 items-center justify-center rounded-full border border-[#D4A853]/50 bg-[#0D121A]/90 text-[11px] font-semibold text-[#EBD49E] active:scale-95 disabled:opacity-45"
          >
            {artCooldowns[1] > 0 ? `${artCooldowns[1].toFixed(0)}s` : 'Seal'}
          </button>
          <button
            type="button"
            onClick={() => onCastArt(0)}
            className="flex h-[60px] w-[60px] items-center justify-center rounded-full border border-[#7CECC5]/65 bg-[#2EB88A] text-xs font-bold text-[#08120E] active:scale-95"
          >
            Slash
          </button>
        </div>
      </div>
    </div>
  );
}
