'use client';

import { useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';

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

/**
 * Accessible range slider whose flat thumb physically stretches horizontally
 * while dragged and snaps back on release (transform-only, honors prefers-reduced-motion).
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
  const lastXRef = useRef<number | null>(null);
  const snapTimerRef = useRef<number | null>(null);

  const ratio = max > min ? Math.min(1, Math.max(0, (value - min) / (max - min))) : 0;
  const pct = ratio * 100;

  const scheduleSnap = () => {
    if (snapTimerRef.current !== null) {
      window.clearTimeout(snapTimerRef.current);
    }
    snapTimerRef.current = window.setTimeout(() => {
      setStretch(0);
    }, 110);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLInputElement>) => {
    setIsDragging(true);
    lastXRef.current = e.clientX;
    if (!prefersReduced) {
      setStretch(0.18);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLInputElement>) => {
    if (!isDragging || prefersReduced) return;
    if (lastXRef.current !== null) {
      const dx = Math.abs(e.clientX - lastXRef.current);
      const nextStretch = Math.min(0.45, Math.max(0.12, dx / 22));
      setStretch(nextStretch);
      scheduleSnap();
    }
    lastXRef.current = e.clientX;
  };

  const handlePointerEnd = () => {
    setIsDragging(false);
    lastXRef.current = null;
    if (snapTimerRef.current !== null) {
      window.clearTimeout(snapTimerRef.current);
      snapTimerRef.current = null;
    }
    setStretch(0);
  };

  const scaleX = prefersReduced ? 1 : 1 + stretch;
  const scaleY = prefersReduced ? 1 : Math.max(0.68, 1 - stretch * 0.55);

  return (
    <div className="relative flex h-[44px] w-full items-center select-none">
      {/* Flat background rail + active fill */}
      <div
        className="pointer-events-none absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 bg-[#45475a]"
        aria-hidden="true"
      >
        <div
          className="h-full origin-left"
          style={{
            backgroundColor: accentColor,
            transform: `scaleX(${ratio})`,
          }}
        />
      </div>

      {/* Physical elastic thumb */}
      <motion.span
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{
          left: `calc(10px + (100% - 20px) * ${ratio})`,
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

      {/* Native accessible range input capturing all keyboard/pointer interaction */}
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-label={ariaLabel}
        data-pct={pct.toFixed(1)}
        onChange={(e) => onChange(Number(e.target.value))}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onPointerLeave={handlePointerEnd}
        className="yks-range relative z-10"
      />
    </div>
  );
}
