'use client';

import { motion, useReducedMotion } from 'motion/react';

interface OdometerScoreProps {
  value: number;
  decimals?: number;
  className?: string;
}

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

function RollingDigit({ digit, index }: { digit: number; index: number }) {
  const prefersReduced = useReducedMotion();

  return (
    <span
      className="relative inline-block h-[1.08em] w-[0.64em] overflow-hidden align-top"
      aria-hidden="true"
    >
      <motion.span
        className="flex flex-col items-center leading-[1.08em]"
        initial={false}
        animate={{ y: `${-digit * 10}%` }}
        transition={
          prefersReduced
            ? { duration: 0 }
            : {
                type: 'spring',
                stiffness: 290,
                damping: 19,
                mass: 0.72,
                delay: index * 0.025,
              }
        }
      >
        {DIGITS.map((d) => (
          <span key={d} className="block h-[1.08em] leading-[1.08em] tabular-nums">
            {d}
          </span>
        ))}
      </motion.span>
    </span>
  );
}

/**
 * Mechanical counter score readout in Bricolage Grotesque.
 * Digits roll vertically with spring overshoot while maintaining fixed character width.
 */
export function OdometerScore({
  value,
  decimals = 1,
  className = '',
}: OdometerScoreProps) {
  const safeValue = Number.isFinite(value) ? value : 0;
  const formatted = safeValue.toFixed(decimals).replace('.', ',');
  const chars = formatted.split('');

  return (
    <span
      className={`font-display inline-flex items-baseline tabular-nums leading-[1.08em] ${className}`}
      aria-label={formatted}
    >
      <span className="sr-only">{formatted}</span>
      {chars.map((char, idx) => {
        if (char >= '0' && char <= '9') {
          return <RollingDigit key={`pos-${chars.length - idx}`} digit={Number(char)} index={idx} />;
        }
        return (
          <span
            key={`sep-${idx}`}
            aria-hidden="true"
            className="inline-block w-[0.28em] text-center leading-[1.08em]"
          >
            {char}
          </span>
        );
      })}
    </span>
  );
}
