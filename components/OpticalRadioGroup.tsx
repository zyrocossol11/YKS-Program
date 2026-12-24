'use client';

import { useId } from 'react';

export interface OpticalOption<T extends string | number> {
  value: T;
  label: string;
  /** Short glyph displayed inside the circle when unselected (e.g. "S" or "6") */
  bubbleText: string;
  ariaLabel?: string;
}

interface OpticalRadioGroupProps<T extends string | number> {
  legend: string;
  name: string;
  options: OpticalOption<T>[];
  value: T;
  onChange: (value: T) => void;
  columnsClass?: string;
}

/**
 * Hand-drawn pencil scribble SVG that fills a Turkish optical answer sheet bubble.
 * Uses pure SVG stroke-dashoffset animation (~240ms) honoring prefers-reduced-motion.
 */
function PencilScribbleFill({ variant }: { variant: number }) {
  const paths = [
    'M7 11.5 C9 7, 13 6, 15 9.5 C11 10.5, 7 15.5, 9 17.5 C13 16, 17 9, 20 8.5 C16 14, 12 19, 14 20.5 C17 18, 21 12.5, 22 14.5 C19.5 18.5, 17 21.5, 19.5 21',
    'M6.5 12 C9.5 7, 14 6.5, 13.5 10.5 C10 12.5, 7.5 16.5, 10.5 18.5 C14.5 16, 18.5 8.5, 21 10 C17 15.5, 13.5 20.5, 16.5 20.5 C19.5 19, 22 14.5, 22.5 16',
    'M7.5 10 C11 6.5, 15 7, 12.5 11 C9 14, 8 17.5, 11.5 18.5 C15.5 15, 19 8, 20.5 11 C17.5 16, 14 21, 17.5 20 C20 18.5, 22.5 13.5, 21.5 16.5',
  ];
  const d = paths[Math.abs(variant) % paths.length];

  return (
    <svg
      viewBox="0 0 28 28"
      className="h-full w-full pointer-events-none"
      aria-hidden="true"
    >
      <circle cx="14" cy="14" r="12.5" fill="#f9e2af" fillOpacity="0.16" />
      <path
        d={d}
        fill="none"
        stroke="#f9e2af"
        strokeWidth="3.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="pencil-scribble-path"
      />
      <path
        d="M8.5 14.5 C12 10.5, 16.5 11, 19.5 13.5 C16 17, 11.5 18, 9 16"
        fill="none"
        stroke="#f9e2af"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeOpacity="0.85"
        className="pencil-scribble-path"
      />
    </svg>
  );
}

/**
 * Accessible radio group styled strictly after a Turkish ÖSYM optical answer sheet.
 * Real <input type="radio"> elements back every bubble for native keyboard arrows and screen readers.
 */
export function OpticalRadioGroup<T extends string | number>({
  legend,
  name,
  options,
  value,
  onChange,
  columnsClass = 'flex flex-wrap gap-x-5 gap-y-2',
}: OpticalRadioGroupProps<T>) {
  const legendId = useId();

  return (
    <fieldset aria-labelledby={legendId} className="min-w-0">
      <legend
        id={legendId}
        className="text-sm font-medium text-[#cdd6f4]"
      >
        {legend}
      </legend>

      <div className={`mt-2.5 ${columnsClass}`}>
        {options.map((opt, idx) => {
          const checked = opt.value === value;
          const inputId = `${name}-${String(opt.value)}-${legendId}`;

          return (
            <label
              key={String(opt.value)}
              htmlFor={inputId}
              className="group relative inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center gap-2 sm:gap-2.5 select-none pr-1"
            >
              <input
                id={inputId}
                type="radio"
                name={name}
                value={String(opt.value)}
                checked={checked}
                aria-label={opt.ariaLabel ?? opt.label}
                onChange={() => onChange(opt.value)}
                className="peer sr-only"
              />
              <span
                className={`relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-[1.5px] transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-[#f9e2af] ${
                  checked
                    ? 'border-[#f9e2af] bg-[#181825]'
                    : 'border-[#45475a] bg-[#181825] group-hover:border-[#a6adc8]'
                }`}
              >
                {checked ? (
                  <PencilScribbleFill key={`${String(opt.value)}-filled`} variant={idx} />
                ) : (
                  <span className="font-display text-xs font-semibold tabular-nums text-[#a6adc8] group-hover:text-[#cdd6f4]">
                    {opt.bubbleText}
                  </span>
                )}
              </span>
              <span
                className={`text-sm whitespace-nowrap transition-colors ${
                  checked
                    ? 'font-semibold text-[#f9e2af]'
                    : 'font-normal text-[#cdd6f4] group-hover:text-[#f9e2af]'
                }`}
              >
                {opt.label}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
