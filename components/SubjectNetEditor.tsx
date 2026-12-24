'use client';

import { useState } from 'react';
import { Calculator } from 'lucide-react';
import {
  SUBJECT_DEFINITIONS,
  TRACK_DEFINITIONS,
  type SubjectKey,
  type TrackId,
} from '@/lib/yks-data';
import { calculateNet } from '@/lib/yks-engine';
import { NumericInput } from './NumericInput';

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
    const safeD = Math.min(maxQ, Math.max(0, Math.round(d)));
    const safeY = Math.min(maxQ - safeD, Math.max(0, Math.round(y)));
    setDyValues((prev) => ({ ...prev, [key]: { d: safeD, y: safeY } }));
    onChangeCurrent(key, calculateNet(safeD, safeY, maxQ));
  };

  return (
    <div className="overflow-x-auto pt-2">
      <table className="w-full min-w-[310px] border-collapse text-sm">
        <thead>
          <tr className="border-b border-[#313244] text-left text-xs font-medium text-[#a6adc8]">
            <th className="py-2 pr-2 font-medium">Ders</th>
            <th className="hidden sm:table-cell py-2 px-1.5 text-right font-medium">Soru</th>
            <th className="py-2 px-1.5 text-right font-medium">Mevcut</th>
            <th className="py-2 px-1.5 text-right font-medium">Hedef</th>
            <th className="py-2 pl-2 text-right font-medium">Fark</th>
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
              <tr key={key} className="border-b border-[#313244] last:border-b-0 align-top">
                <td className="py-2 pr-2">
                  <div className="flex items-center gap-1.5">
                    <span className="font-medium text-[#cdd6f4] whitespace-nowrap">
                      {def.shortLabel}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleCalc(key, def.maxQuestions, cur)}
                      aria-expanded={isExpanded}
                      aria-label={`${def.label} için doğru ve yanlış ile net hesapla`}
                      className="inline-flex h-11 w-11 -my-2 items-center justify-center text-[#a6adc8] hover:text-[#f9e2af] transition-colors shrink-0 cursor-pointer no-print focus-visible:outline-2 focus-visible:outline-[#f9e2af]"
                      title="Doğru / Yanlış ile hesapla"
                    >
                      <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                  {isExpanded && (
                    <div className="mt-2 flex flex-wrap items-center gap-3 pb-1 text-xs text-[#a6adc8] no-print">
                      <label className="inline-flex items-center gap-1.5">
                        <span>D</span>
                        <NumericInput
                          value={dy.d}
                          min={0}
                          max={def.maxQuestions}
                          allowDecimals={false}
                          ariaLabel={`${def.label} doğru sayısı`}
                          onCommit={(val) => applyDY(key, def.maxQuestions, val, dy.y)}
                          className="w-14 min-h-[40px] border-b border-[#45475a] bg-[#181825] px-2 text-right tabular-nums text-[#cdd6f4] focus:border-[#f9e2af] focus:outline-none"
                        />
                      </label>
                      <label className="inline-flex items-center gap-1.5">
                        <span>Y</span>
                        <NumericInput
                          value={dy.y}
                          min={0}
                          max={Math.max(0, def.maxQuestions - dy.d)}
                          allowDecimals={false}
                          ariaLabel={`${def.label} yanlış sayısı`}
                          onCommit={(val) => applyDY(key, def.maxQuestions, dy.d, val)}
                          className="w-14 min-h-[40px] border-b border-[#45475a] bg-[#181825] px-2 text-right tabular-nums text-[#cdd6f4] focus:border-[#f9e2af] focus:outline-none"
                        />
                      </label>
                      <span className="tabular-nums text-[#f9e2af]">
                        = {calculateNet(dy.d, dy.y, def.maxQuestions).toFixed(2).replace('.', ',')}
                      </span>
                    </div>
                  )}
                </td>
                <td className="hidden sm:table-cell py-3 px-1.5 text-right text-xs text-[#a6adc8] tabular-nums">
                  {def.maxQuestions}
                </td>
                <td className="py-1.5 px-1.5 text-right">
                  <NumericInput
                    id={`cur-${key}`}
                    value={cur}
                    min={0}
                    max={def.maxQuestions}
                    step={0.25}
                    allowDecimals
                    ariaLabel={`${def.label} mevcut net`}
                    onCommit={(val) => onChangeCurrent(key, val)}
                    className="w-16 min-h-[44px] border-b border-[#45475a] bg-[#181825] px-2 text-right text-sm tabular-nums text-[#cdd6f4] focus:border-[#f9e2af] focus:outline-none"
                  />
                </td>
                <td className="py-1.5 px-1.5 text-right">
                  <NumericInput
                    id={`tgt-${key}`}
                    value={tgt}
                    min={0}
                    max={def.maxQuestions}
                    step={0.25}
                    allowDecimals
                    ariaLabel={`${def.label} hedef net`}
                    onCommit={(val) => onChangeTarget(key, val)}
                    className="w-16 min-h-[44px] border-b border-[#45475a] bg-[#181825] px-2 text-right text-sm tabular-nums text-[#cdd6f4] focus:border-[#f9e2af] focus:outline-none"
                  />
                </td>
                <td className="py-3 pl-2 text-right text-xs tabular-nums text-[#a6adc8]">
                  {gap > 0 ? `+${String(gap).replace('.', ',')}` : '0'}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
