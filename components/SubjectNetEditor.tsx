'use client';

import { useState } from 'react';
import { Calculator } from 'lucide-react';
import { SUBJECT_DEFINITIONS, TRACK_DEFINITIONS, type SubjectKey, type TrackId } from '@/lib/yks-data';
import { calculateNet } from '@/lib/yks-engine';

interface SubjectNetEditorProps {
  track: TrackId;
  currentNets: Record<SubjectKey, number>;
  targetNets: Record<SubjectKey, number>;
  onChangeCurrent: (key: SubjectKey, value: number) => void;
  onChangeTarget: (key: SubjectKey, value: number) => void;
}

export function SubjectNetEditor({
  track,
  currentNets,
  targetNets,
  onChangeCurrent,
  onChangeTarget,
}: SubjectNetEditorProps) {
  const [expandedKey, setExpandedKey] = useState<SubjectKey | null>(null);
  const [dyValues, setDyValues] = useState<Record<string, { d: number; y: number }>>({});

  const subjects = TRACK_DEFINITIONS[track].subjects;

  const toggleCalc = (key: SubjectKey, maxQ: number, currentNet: number) => {
    if (expandedKey === key) {
      setExpandedKey(null);
      return;
    }
    if (!dyValues[key]) {
      const approxD = Math.min(maxQ, Math.max(0, Math.round(currentNet)));
      setDyValues((prev) => ({ ...prev, [key]: { d: approxD, y: 0 } }));
    }
    setExpandedKey(key);
  };

  const applyDY = (key: SubjectKey, maxQ: number, d: number, y: number) => {
    const safeD = Math.min(maxQ, Math.max(0, d));
    const safeY = Math.min(maxQ - safeD, Math.max(0, y));
    setDyValues((prev) => ({ ...prev, [key]: { d: safeD, y: safeY } }));
    onChangeCurrent(key, calculateNet(safeD, safeY, maxQ));
  };

  return (
    <div className="mt-6">
      <div className="mb-3 flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
        <h3 className="text-sm font-semibold text-[#111827]">
          Ders Bazlı Netler (4 yanlış 1 doğruyu götürür)
        </h3>
        <span className="text-xs text-[#6b7280] tabular-nums">
          {TRACK_DEFINITIONS[track].description}
        </span>
      </div>

      <div className="overflow-x-auto border-t border-[#e4e7ec]">
        <table className="w-full min-w-[440px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-[#e4e7ec] text-left text-xs font-medium text-[#6b7280]">
              <th className="py-2.5 pr-3 font-medium">Ders</th>
              <th className="py-2.5 px-2 text-right font-medium">Soru</th>
              <th className="py-2.5 px-2 text-right font-medium">Mevcut Net</th>
              <th className="py-2.5 px-2 text-right font-medium">Hedef Net</th>
              <th className="py-2.5 pl-2 text-right font-medium">Fark</th>
            </tr>
          </thead>
          <tbody>
            {subjects.map((key) => {
              const def = SUBJECT_DEFINITIONS[key];
              const cur = currentNets[key] ?? 0;
              const tgt = targetNets[key] ?? 0;
              const gap = Math.max(0, Math.round((tgt - cur) * 100) / 100);
              const isExpanded = expandedKey === key;
              const dy = dyValues[key] ?? { d: Math.round(cur), y: 0 };

              return (
                <tr key={key} className="border-b border-[#e4e7ec] last:border-b-0 align-top">
                  <td className="py-2.5 pr-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="font-medium text-[#111827]">{def.label}</span>
                        <span className="ml-2 text-xs text-[#6b7280]">{def.exam}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleCalc(key, def.maxQuestions, cur)}
                        aria-expanded={isExpanded}
                        aria-label={`${def.label} için doğru ve yanlış ile net hesapla`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded text-[#6b7280] hover:bg-[#f4f5f7] hover:text-[#1e3a5f] transition-colors shrink-0 cursor-pointer no-print"
                        title="Doğru / Yanlış ile hesapla"
                      >
                        <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                    {isExpanded && (
                      <div className="mt-2 flex flex-wrap items-center gap-3 py-2 text-xs text-[#4b5563] border-t border-dashed border-[#e4e7ec] no-print">
                        <label className="inline-flex items-center gap-1.5">
                          <span>Doğru</span>
                          <input
                            type="number"
                            min={0}
                            max={def.maxQuestions}
                            value={dy.d}
                            onChange={(e) =>
                              applyDY(key, def.maxQuestions, Number(e.target.value), dy.y)
                            }
                            className="w-14 rounded border border-[#d1d5db] bg-white px-2 py-1 text-right font-mono tabular-nums text-[#111827] focus:border-[#1e3a5f] focus:outline-none"
                          />
                        </label>
                        <label className="inline-flex items-center gap-1.5">
                          <span>Yanlış</span>
                          <input
                            type="number"
                            min={0}
                            max={def.maxQuestions - dy.d}
                            value={dy.y}
                            onChange={(e) =>
                              applyDY(key, def.maxQuestions, dy.d, Number(e.target.value))
                            }
                            className="w-14 rounded border border-[#d1d5db] bg-white px-2 py-1 text-right font-mono tabular-nums text-[#111827] focus:border-[#1e3a5f] focus:outline-none"
                          />
                        </label>
                        <span className="font-mono tabular-nums text-[#1e3a5f]">
                          = {calculateNet(dy.d, dy.y, def.maxQuestions).toFixed(2)} net
                        </span>
                      </div>
                    )}
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono text-xs text-[#6b7280] tabular-nums pt-3.5">
                    {def.maxQuestions}
                  </td>
                  <td className="py-2 px-2 text-right">
                    <label className="sr-only" htmlFor={`cur-${key}`}>
                      {def.label} mevcut net
                    </label>
                    <input
                      id={`cur-${key}`}
                      type="number"
                      step="0.25"
                      min={0}
                      max={def.maxQuestions}
                      value={cur}
                      onChange={(e) => {
                        const raw = Number(e.target.value);
                        if (!Number.isNaN(raw)) {
                          onChangeCurrent(key, Math.min(def.maxQuestions, Math.max(0, raw)));
                        }
                      }}
                      className="w-18 rounded border border-[#d1d5db] bg-white px-2 py-1.5 text-right font-mono text-sm tabular-nums text-[#111827] focus:border-[#1e3a5f] focus:outline-none focus:ring-1 focus:ring-[#1e3a5f]"
                    />
                  </td>
                  <td className="py-2 px-2 text-right">
                    <label className="sr-only" htmlFor={`tgt-${key}`}>
                      {def.label} hedef net
                    </label>
                    <input
                      id={`tgt-${key}`}
                      type="number"
                      step="0.25"
                      min={0}
                      max={def.maxQuestions}
                      value={tgt}
                      onChange={(e) => {
                        const raw = Number(e.target.value);
                        if (!Number.isNaN(raw)) {
                          onChangeTarget(key, Math.min(def.maxQuestions, Math.max(0, raw)));
                        }
                      }}
                      className="w-18 rounded border border-[#d1d5db] bg-white px-2 py-1.5 text-right font-mono text-sm tabular-nums text-[#111827] focus:border-[#1e3a5f] focus:outline-none focus:ring-1 focus:ring-[#1e3a5f]"
                    />
                  </td>
                  <td className="py-2.5 pl-2 text-right font-mono text-xs tabular-nums pt-3.5 text-[#374151]">
                    {gap > 0 ? `+${gap}` : '0'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
