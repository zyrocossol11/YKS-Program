'use client';

import { useState } from 'react';

interface NumericInputProps {
  id?: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  allowDecimals?: boolean;
  ariaLabel?: string;
  className?: string;
  onCommit: (value: number) => void;
}

/**
 * Bug-free controlled numeric input that never fights the user while typing.
 * - Accepts both "." and "," decimal separators (Turkish locale friendly).
 * - Never clamps mid-keystroke (so typing "85" in a 50–100 field never snaps "8" -> "50").
 * - Allows temporarily clearing the field and typing a new number cleanly.
 * - Commits valid in-range numbers live for instant preview, and clamps on blur/Enter.
 */
export function NumericInput({
  id,
  value,
  min,
  max,
  step = 1,
  allowDecimals = true,
  ariaLabel,
  className = '',
  onCommit,
}: NumericInputProps) {
  const [draft, setDraft] = useState<string | null>(null);

  const displayValue = draft !== null ? draft : String(value);

  const parseDraft = (raw: string): number | null => {
    const normalized = raw.trim().replace(',', '.');
    if (normalized === '' || normalized === '.' || normalized === '-') return null;
    const num = Number(normalized);
    if (!Number.isFinite(num)) return null;
    return allowDecimals ? num : Math.round(num);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    // Only allow digits, optional single decimal separator, and nothing unexpected
    const pattern = allowDecimals ? /^\d*[.,]?\d*$/ : /^\d*$/;
    if (!pattern.test(raw)) return;

    setDraft(raw);
    const parsed = parseDraft(raw);
    if (parsed !== null && parsed >= min && parsed <= max) {
      onCommit(parsed);
    }
  };

  const commitDraft = () => {
    if (draft === null) return;
    const parsed = parseDraft(draft);
    if (parsed === null) {
      // Revert to last valid committed value if left blank
      setDraft(null);
      return;
    }
    const clamped = Math.min(max, Math.max(min, parsed));
    const snapped =
      allowDecimals && step > 0 && step < 1
        ? Math.round(clamped / step) * step
        : clamped;
    const finalVal = Math.round(snapped * 100) / 100;
    onCommit(finalVal);
    setDraft(null);
  };

  return (
    <input
      id={id}
      type="text"
      inputMode={allowDecimals ? 'decimal' : 'numeric'}
      aria-label={ariaLabel}
      value={displayValue}
      onFocus={(e) => {
        setDraft(String(value));
        e.currentTarget.select();
      }}
      onChange={handleChange}
      onBlur={commitDraft}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.currentTarget.blur();
        } else if (e.key === 'Escape') {
          setDraft(null);
          e.currentTarget.blur();
        }
      }}
      className={className}
    />
  );
}
