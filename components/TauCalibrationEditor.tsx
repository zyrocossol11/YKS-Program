'use client';

import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  SUBJECT_DEFINITIONS,
  TRACK_DEFINITIONS,
  type SubjectKey,
  type TrackId,
} from '@/lib/yks-data';
import type { MockExamEntry, TauCalibrationResult } from '@/lib/yks-engine';
import { NumericInput } from './NumericInput';

interface TauCalibrationEditorProps {
  track: TrackId;
  subjectMocks: Partial<Record<SubjectKey, MockExamEntry[]>>;
  calibrations: TauCalibrationResult[];
  onChangeMocks: (subjectKey: SubjectKey, mocks: MockExamEntry[]) => void;
}

export function TauCalibrationEditor({
  track,
  subjectMocks,
  calibrations,
  onChangeMocks,
}: TauCalibrationEditorProps) {
  const subjects = TRACK_DEFINITIONS[track].subjects;
  const [selectedKey, setSelectedKey] = useState<SubjectKey>(subjects[0]);

  const activeKey = subjects.includes(selectedKey) ? selectedKey : subjects[0];
  const def = SUBJECT_DEFINITIONS[activeKey];
  const rows = subjectMocks[activeKey] ?? [];
  const calibration = calibrations.find((c) => c.subjectKey === activeKey);

  const handleAddRow = () => {
    const lastNet = rows.length > 0 ? rows[rows.length - 1].net : Math.round(def.maxQuestions * 0.4);
    const nextNet = Math.min(def.maxQuestions - 1, lastNet + (rows.length > 0 ? 3 : 0));
    const id = `mock-${Date.now()}-${rows.length}`;
    onChangeMocks(activeKey, [
      ...rows,
      {
        id,
        net: nextNet,
        hoursSincePrev: rows.length === 0 ? 0 : 20,
      },
    ]);
  };

  const handleUpdateRow = (index: number, patch: Partial<MockExamEntry>) => {
    const next = rows.map((row, idx) => (idx === index ? { ...row, ...patch } : row));
    onChangeMocks(activeKey, next);
  };

  const handleRemoveRow = (index: number) => {
    const next = rows
      .filter((_, idx) => idx !== index)
      .map((row, idx) => (idx === 0 ? { ...row, hoursSincePrev: 0 } : row));
    onChangeMocks(activeKey, next);
  };

  return (
    <div className="space-y-3 border-t border-[#313244] pt-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex items-center gap-2 text-xs text-[#a6adc8]">
          <span>Ders</span>
          <select
            value={activeKey}
            onChange={(e) => setSelectedKey(e.target.value as SubjectKey)}
            aria-label="Kişisel hız hesaplanacak ders"
            className="min-h-[44px] border-b border-[#45475a] bg-[#181825] px-2.5 text-sm text-[#cdd6f4] focus:border-[#f9e2af] focus:outline-none"
          >
            {subjects.map((sk) => (
              <option key={sk} value={sk}>
                {SUBJECT_DEFINITIONS[sk].shortLabel} ({SUBJECT_DEFINITIONS[sk].maxQuestions} soru)
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          onClick={handleAddRow}
          className="inline-flex min-h-[44px] items-center gap-1.5 px-3 text-xs font-medium text-[#f9e2af] hover:underline cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f9e2af]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Deneme ekle
        </button>
      </div>

      <p className="text-xs leading-relaxed text-[#a6adc8]">
        İsteğe bağlı: en az 2 deneme neti ve aralarında çalışılan saati girin; veri tutarsız
        veya artmıyorsa varsayılan öğrenme hızı korunur.
      </p>

      {rows.length > 0 && (
        <div className="space-y-2">
          <div className="grid grid-cols-12 gap-2 text-xs text-[#a6adc8]">
            <span className="col-span-2">Sıra</span>
            <span className="col-span-4 text-right">Net</span>
            <span className="col-span-4 text-right">Aradaki saat</span>
            <span className="col-span-2" aria-hidden="true" />
          </div>
          {rows.map((row, idx) => (
            <div key={row.id} className="grid grid-cols-12 items-center gap-2">
              <span className="col-span-2 text-xs tabular-nums text-[#a6adc8]">
                {idx + 1}.
              </span>
              <div className="col-span-4">
                <NumericInput
                  value={row.net}
                  min={0}
                  max={def.maxQuestions - 0.25}
                  step={0.25}
                  allowDecimals
                  ariaLabel={`${def.shortLabel} deneme ${idx + 1} neti`}
                  onCommit={(val) => handleUpdateRow(idx, { net: val })}
                  className="w-full min-h-[44px] border-b border-[#45475a] bg-[#181825] px-2 text-right text-sm tabular-nums text-[#cdd6f4] focus:border-[#f9e2af] focus:outline-none"
                />
              </div>
              <div className="col-span-4">
                {idx === 0 ? (
                  <span className="block text-right text-xs text-[#a6adc8]">Başlangıç</span>
                ) : (
                  <NumericInput
                    value={row.hoursSincePrev}
                    min={0.5}
                    max={1000}
                    step={1}
                    allowDecimals
                    ariaLabel={`${def.shortLabel} deneme ${idx + 1} öncesi saat`}
                    onCommit={(val) => handleUpdateRow(idx, { hoursSincePrev: val })}
                    className="w-full min-h-[44px] border-b border-[#45475a] bg-[#181825] px-2 text-right text-sm tabular-nums text-[#cdd6f4] focus:border-[#f9e2af] focus:outline-none"
                  />
                )}
              </div>
              <div className="col-span-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => handleRemoveRow(idx)}
                  aria-label={`Deneme ${idx + 1} satırını sil`}
                  className="inline-flex h-11 w-11 items-center justify-center text-[#a6adc8] hover:text-[#f38ba8] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f9e2af]"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {calibration && (
        <div className="border-t border-[#313244] pt-2.5 text-xs leading-relaxed">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span
              className={`font-medium ${
                calibration.usedDefault ? 'text-[#a6adc8]' : 'text-[#a6e3a1]'
              }`}
            >
              {calibration.usedDefault
                ? 'Varsayılan öğrenme hızı aktif (varsayım)'
                : 'Kişisel öğrenme hızı aktif'}
            </span>
            <span className="tabular-nums text-[#cdd6f4]">
              {calibration.tau.toFixed(1).replace('.', ',')} sa
            </span>
          </div>
          <p className="mt-0.5 text-[#a6adc8]">{calibration.reason}</p>
        </div>
      )}
    </div>
  );
}
