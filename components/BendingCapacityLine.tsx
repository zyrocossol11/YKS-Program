'use client';

import { motion, useReducedMotion } from 'motion/react';

interface BendingCapacityLineProps {
  /** Ratio of effective study hours available to effective hours required */
  coverageRatio: number;
  /** True when the schedule hits overload bounds */
  isOverload?: boolean;
}

/**
 * Flat SVG capacity line that holds straight and taut in green when on track,
 * and physically bows downward in red as capacity falls short of the target.
 */
export function BendingCapacityLine({
  coverageRatio,
  isOverload = false,
}: BendingCapacityLineProps) {
  const prefersReduced = useReducedMotion();
  const clamped = Math.max(0, Math.min(1.3, coverageRatio));
  const isShort = isOverload || clamped < 0.99;

  // Deflection in SVG px: 0 when on track, up to 24px downward bend when severely short
  const shortfall = Math.max(0, 1 - Math.min(1, clamped));
  const sag = isOverload ? 22 : Math.round(shortfall * 28);
  const fillRatio = Math.min(1, Math.max(0, clamped));
  const lineColor = isShort ? '#f38ba8' : '#a6e3a1';

  const startX = 2;
  const endX = 298;
  const baseY = 12;
  const pathD = `M ${startX} ${baseY} Q 150 ${baseY + sag * 2} ${endX} ${baseY}`;

  // Active fill length along the curve approximated smoothly via pathLength
  const statusWord = isOverload
    ? 'Tempo sınırı aşıldı'
    : clamped >= 1.15
    ? 'Hedefe rahat yetişiyor'
    : clamped >= 0.95
    ? 'Hedefe sınırda yetişiyor'
    : 'Süre hedefe yetişmiyor';

  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-2 text-xs">
        <span className={isShort ? 'font-medium text-[#f38ba8]' : 'font-medium text-[#a6e3a1]'}>
          {statusWord}
        </span>
        <span className="tabular-nums text-[#a6adc8]">
          %{Math.round(coverageRatio * 100)}
        </span>
      </div>

      <svg
        viewBox="0 0 300 40"
        className="block h-10 w-full overflow-visible"
        role="img"
        aria-label={`${statusWord}, sürenin hedefi karşılama oranı yüzde ${Math.round(
          coverageRatio * 100
        )}`}
      >
        {/* Reference taut dashed baseline when the line bends downward */}
        {sag > 2 && (
          <line
            x1={startX}
            y1={baseY}
            x2={endX}
            y2={baseY}
            stroke="#45475a"
            strokeWidth="1"
            strokeDasharray="3 4"
          />
        )}

        {/* Bending track */}
        <motion.path
          fill="none"
          stroke="#313244"
          strokeWidth="4"
          strokeLinecap="round"
          initial={false}
          animate={{ d: pathD }}
          transition={
            prefersReduced
              ? { duration: 0 }
              : { type: 'spring', stiffness: 260, damping: 14, mass: 0.7 }
          }
        />

        {/* Colored fill bending along the exact same curve */}
        <motion.path
          fill="none"
          stroke={lineColor}
          strokeWidth="4"
          strokeLinecap="round"
          initial={false}
          animate={{ d: pathD, pathLength: Math.max(0.03, fillRatio) }}
          transition={
            prefersReduced
              ? { duration: 0 }
              : {
                  d: { type: 'spring', stiffness: 260, damping: 14, mass: 0.7 },
                  pathLength: { duration: 0.32, ease: [0.16, 1, 0.3, 1] },
                }
          }
        />
      </svg>
    </div>
  );
}
