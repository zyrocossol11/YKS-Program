'use client';

import { useEffect, useRef, useState } from 'react';
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react';

interface ElasticSliderProps {
  id: string;
  min: number;
  max: number;
  step: number;
  value: number;
  ariaLabel: string;
  onChange: (value: number) => void;
  accentColor?: string;
}

function getStepDecimals(step: number): number {
  const s = String(step);
  const idx = s.indexOf('.');
  return idx === -1 ? 0 : s.length - idx - 1;
}

function snapToStep(raw: number, min: number, max: number, step: number): number {
  if (!Number.isFinite(raw)) return min;
  const clamped = Math.min(max, Math.max(min, raw));
  if (step <= 0) return clamped;
  const steps = Math.round((clamped - min) / step);
  const snapped = min + steps * step;
  const decimals = getStepDecimals(step);
  const rounded = decimals > 0 ? Number(snapped.toFixed(decimals)) : Math.round(snapped);
  return Math.min(max, Math.max(min, rounded));
}

/**
 * Smooth continuous range slider (step="any"):
 * - Thumb & fill follow the pointer continuously while dragging (no stepping jitter).
 * - Calculation updates are throttled via requestAnimationFrame with values snapped to `step`.
 * - On release, the thumb springs smoothly to the nearest step position.
 * - Keyboard arrow keys move strictly one `step`.
 */
export function ElasticSlider({
  id,
  min,
  max,
  step,
  value,
  ariaLabel,
  onChange,
  accentColor = '#f9e2af',
}: ElasticSliderProps) {
  const prefersReduced = useReducedMotion();
  const [isDragging, setIsDragging] = useState(false);
  const [stretch, setStretch] = useState(0);
  const isDraggingRef = useRef(false);
  const lastXRef = useRef<number | null>(null);
  const lastEmittedRef = useRef<number>(value);
  const rafRef = useRef<number | null>(null);
  const pendingValueRef = useRef<number | null>(null);
  const snapTimerRef = useRef<number | null>(null);

  const range = Math.max(1e-9, max - min);
  const steppedRatio = Math.min(1, Math.max(0, (value - min) / range));

  const motionRatio = useMotionValue(steppedRatio);
  const thumbLeft = useTransform(motionRatio, (r) => `calc(10px + (100% - 20px) * ${r})`);
  const fillScaleX = useTransform(motionRatio, (r) => Math.min(1, Math.max(0, r)));

  // Keep motion value aligned with external changes (typing in NumericInput, presets, Reset)
  useEffect(() => {
    lastEmittedRef.current = value;
    if (!isDraggingRef.current) {
      if (prefersReduced) {
        motionRatio.set(steppedRatio);
      } else {
        animate(motionRatio, steppedRatio, {
          type: 'spring',
          stiffness: 520,
          damping: 30,
          mass: 0.5,
        });
      }
    }
  }, [steppedRatio, value, prefersReduced, motionRatio]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
      if (snapTimerRef.current !== null) window.clearTimeout(snapTimerRef.current);
    };
  }, []);

  const scheduleEmit = (snapped: number) => {
    pendingValueRef.current = snapped;
    if (rafRef.current !== null) return;
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null;
      const next = pendingValueRef.current;
      pendingValueRef.current = null;
      if (next !== null && next !== lastEmittedRef.current) {
        lastEmittedRef.current = next;
        onChange(next);
      }
    });
  };

  const scheduleStretchSnap = () => {
    if (snapTimerRef.current !== null) window.clearTimeout(snapTimerRef.current);
    snapTimerRef.current = window.setTimeout(() => {
      setStretch(0);
    }, 110);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLInputElement>) => {
    isDraggingRef.current = true;
    setIsDragging(true);
    lastXRef.current = e.clientX;
    if (!prefersReduced) {
      setStretch(0.18);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLInputElement>) => {
    if (!isDraggingRef.current || prefersReduced) return;
    if (lastXRef.current !== null) {
      const dx = Math.abs(e.clientX - lastXRef.current);
      const nextStretch = Math.min(0.45, Math.max(0.12, dx / 22));
      setStretch(nextStretch);
      scheduleStretchSnap();
    }
    lastXRef.current = e.clientX;
  };

  const handleRelease = (e: React.PointerEvent<HTMLInputElement>) => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    setIsDragging(false);
    lastXRef.current = null;
    if (snapTimerRef.current !== null) {
      window.clearTimeout(snapTimerRef.current);
      snapTimerRef.current = null;
    }
    setStretch(0);

    const raw = Number(e.currentTarget.value);
    const snapped = snapToStep(raw, min, max, step);
    const targetRatio = Math.min(1, Math.max(0, (snapped - min) / range));

    if (prefersReduced) {
      motionRatio.set(targetRatio);
    } else {
      animate(motionRatio, targetRatio, {
        type: 'spring',
        stiffness: 520,
        damping: 24,
        mass: 0.5,
      });
    }

    if (snapped !== lastEmittedRef.current) {
      lastEmittedRef.current = snapped;
      onChange(snapped);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = Number(e.target.value);
    if (!Number.isFinite(raw)) return;
    const clamped = Math.min(max, Math.max(min, raw));
    const continuousRatio = (clamped - min) / range;

    // Follow pointer continuously without snapping during drag
    motionRatio.set(continuousRatio);

    const snapped = snapToStep(clamped, min, max, step);
    scheduleEmit(snapped);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    let next: number | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      next = snapToStep(value + step, min, max, step);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      next = snapToStep(value - step, min, max, step);
    } else if (e.key === 'PageUp') {
      next = snapToStep(value + step * 5, min, max, step);
    } else if (e.key === 'PageDown') {
      next = snapToStep(value - step * 5, min, max, step);
    } else if (e.key === 'Home') {
      next = min;
    } else if (e.key === 'End') {
      next = max;
    }

    if (next !== null) {
      e.preventDefault();
      const targetRatio = Math.min(1, Math.max(0, (next - min) / range));
      lastEmittedRef.current = next;
      if (prefersReduced) {
        motionRatio.set(targetRatio);
      } else {
        animate(motionRatio, targetRatio, {
          type: 'spring',
          stiffness: 600,
          damping: 32,
          mass: 0.4,
        });
      }
      onChange(next);
    }
  };

  const scaleX = prefersReduced ? 1 : 1 + stretch;
  const scaleY = prefersReduced ? 1 : Math.max(0.68, 1 - stretch * 0.55);

  return (
    <div className="relative flex h-[44px] w-full items-center select-none">
      {/* Flat background rail + continuously tracking active fill */}
      <div
        className="pointer-events-none absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 bg-[#45475a]"
        aria-hidden="true"
      >
        <motion.div
          className="h-full origin-left"
          style={{
            backgroundColor: accentColor,
            scaleX: fillScaleX,
          }}
        />
      </div>

      {/* Physical elastic thumb that follows pointer continuously & springs to step on release */}
      <motion.span
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{
          left: thumbLeft,
          backgroundColor: accentColor,
        }}
        animate={{
          scaleX,
          scaleY,
        }}
        transition={
          prefersReduced
            ? { duration: 0 }
            : isDragging
            ? { duration: 0.08, ease: 'easeOut' }
            : { type: 'spring', stiffness: 520, damping: 18, mass: 0.6 }
        }
      />

      {/* Native accessible range input with step="any" for smooth pointer tracking and exact stepped arrows */}
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step="any"
        value={value}
        aria-label={ariaLabel}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        data-step={String(step)}
        data-pct={(steppedRatio * 100).toFixed(1)}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handleRelease}
        onPointerCancel={handleRelease}
        onPointerLeave={handleRelease}
        className="yks-range relative z-10"
      />
    </div>
  );
}
