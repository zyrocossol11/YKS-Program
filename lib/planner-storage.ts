import type { PlannerState, PlannerWeekPlan } from './planner-types';
import { createInitialPlannerState } from './planner-engine';

export const PLANNER_STORAGE_KEY = 'yks_planim_v1';

export function loadPlannerState(): PlannerState {
  if (typeof window === 'undefined') return createInitialPlannerState('SAY');
  try {
    const raw = window.localStorage.getItem(PLANNER_STORAGE_KEY);
    if (!raw) return createInitialPlannerState('SAY');
    const parsed = JSON.parse(raw) as Partial<PlannerState>;
    if (!parsed || parsed.version !== 1 || !parsed.profile) {
      return createInitialPlannerState('SAY');
    }
    const base = createInitialPlannerState(parsed.profile.track ?? 'SAY');
    return {
      ...base,
      ...parsed,
      profile: { ...base.profile, ...parsed.profile },
      topicProgress: { ...base.topicProgress, ...(parsed.topicProgress ?? {}) },
      mistakes: Array.isArray(parsed.mistakes) ? parsed.mistakes : [],
      mocks: Array.isArray(parsed.mocks) ? parsed.mocks : [],
      pastWeeks: Array.isArray(parsed.pastWeeks) ? parsed.pastWeeks : [],
      carryoverMinutes:
        typeof parsed.carryoverMinutes === 'number' && Number.isFinite(parsed.carryoverMinutes)
          ? Math.max(0, parsed.carryoverMinutes)
          : 0,
    };
  } catch {
    return createInitialPlannerState('SAY');
  }
}

export function savePlannerState(state: PlannerState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PLANNER_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function exportBackupJSON(state: PlannerState): string {
  return JSON.stringify(state, null, 2);
}

export function importBackupJSON(raw: string): { ok: true; state: PlannerState } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(raw) as Partial<PlannerState>;
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, error: 'Geçersiz JSON dosyası.' };
    }
    if (parsed.version !== 1 || !parsed.profile || typeof parsed.profile.track !== 'string') {
      return { ok: false, error: 'Yedek biçimi tanınamadı (version=1 bekleniyor).' };
    }
    const base = createInitialPlannerState(parsed.profile.track);
    const merged: PlannerState = {
      ...base,
      ...parsed,
      profile: { ...base.profile, ...parsed.profile },
      topicProgress: { ...base.topicProgress, ...(parsed.topicProgress ?? {}) },
      mistakes: Array.isArray(parsed.mistakes) ? parsed.mistakes : [],
      mocks: Array.isArray(parsed.mocks) ? parsed.mocks : [],
      pastWeeks: Array.isArray(parsed.pastWeeks) ? parsed.pastWeeks : [],
      carryoverMinutes:
        typeof parsed.carryoverMinutes === 'number' && Number.isFinite(parsed.carryoverMinutes)
          ? Math.max(0, parsed.carryoverMinutes)
          : 0,
    };
    return { ok: true, state: merged };
  } catch {
    return { ok: false, error: 'JSON ayrıştırılamadı; dosya bozuk olabilir.' };
  }
}

function escapeICS(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

function toLocalICSStamp(dateISO: string, hour: number, minute: number): string {
  const clean = dateISO.replace(/-/g, '');
  const hh = String(hour).padStart(2, '0');
  const mm = String(minute).padStart(2, '0');
  return `${clean}T${hh}${mm}00`;
}

/**
 * Exports a weekly planner plan as a standards-compliant .ics calendar file.
 * Blocks are placed sequentially starting at 17:00 on weekdays (10:00 on weekends)
 * in floating local time so they import cleanly into Apple/Google/Outlook Calendar.
 */
export function exportPlanToICS(plan: PlannerWeekPlan): string {
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//YKS Program//Planim//TR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
  ];

  for (const day of plan.days) {
    if (day.isRestDay || day.blocks.length === 0) continue;
    let cursorMinutes = day.dayIndex >= 5 ? 10 * 60 : 17 * 60;

    for (const blk of day.blocks) {
      const startH = Math.floor(cursorMinutes / 60);
      const startM = cursorMinutes % 60;
      const endTotal = cursorMinutes + blk.minutes;
      const endH = Math.min(23, Math.floor(endTotal / 60));
      const endM = endTotal > 23 * 60 + 59 ? 59 : endTotal % 60;

      const summary = `${blk.subjectLabel}: ${blk.topicName}`;
      const description = `${blk.activity} (${blk.questionCount} soru, ${blk.minutes} dk)\\nNeden bu? ${blk.reason}`;

      lines.push(
        'BEGIN:VEVENT',
        `UID:${blk.id}@yks-program.local`,
        `DTSTAMP:${toLocalICSStamp(plan.weekStartDate, 9, 0)}`,
        `DTSTART:${toLocalICSStamp(blk.date, startH, startM)}`,
        `DTEND:${toLocalICSStamp(blk.date, endH, endM)}`,
        `SUMMARY:${escapeICS(summary)}`,
        `DESCRIPTION:${escapeICS(description)}`,
        'END:VEVENT'
      );

      cursorMinutes = endTotal + 10; // 10 min break between calendar events
    }
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export function triggerFileDownload(content: string, filename: string, mimeType: string): void {
  if (typeof window === 'undefined') return;
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
