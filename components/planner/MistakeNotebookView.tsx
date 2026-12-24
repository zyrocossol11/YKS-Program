'use client';

import { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  PLANNER_SUBJECT_ROWS,
  PLANNER_TRACK_SUBJECTS,
  TOPICS,
  getRowQuestionCount,
  type PlannerSubjectKey,
} from '@/lib/yks-topics';
import { getTodayISO } from '@/lib/planner-engine';
import {
  MISTAKE_CAUSE_LABELS,
  type MistakeCause,
  type MockExamRecord,
  type PlannerState,
} from '@/lib/planner-types';
import { NumericInput } from '../NumericInput';

interface MistakeNotebookViewProps {
  state: PlannerState;
  onAddMock: (mock: Omit<MockExamRecord, 'id'>) => void;
  onResolveMistake: (mistakeId: string) => void;
}

const CAUSE_OPTIONS: MistakeCause[] = ['unknown', 'misread', 'calculation', 'time'];

export function MistakeNotebookView({
  state,
  onAddMock,
  onResolveMistake,
}: MistakeNotebookViewProps) {
  const trackSubjects = useMemo(
    () => PLANNER_TRACK_SUBJECTS[state.profile.track],
    [state.profile.track]
  );
  const trackTopics = useMemo(
    () => TOPICS.filter((t) => trackSubjects.includes(t.subjectKey)),
    [trackSubjects]
  );

  // Mock form state
  const [showMockForm, setShowMockForm] = useState(false);
  const [mockLabel, setMockLabel] = useState(`Deneme ${state.mocks.length + 1}`);
  const [mockDate, setMockDate] = useState(getTodayISO());
  const [mockNets, setMockNets] = useState<Partial<Record<PlannerSubjectKey, number>>>({
    ...state.profile.currentNets,
  });
  const [mockMistakes, setMockMistakes] = useState<
    Array<{ topicId: string; cause: MistakeCause; note: string }>
  >([]);
  const [newTopicId, setNewTopicId] = useState(trackTopics[0]?.id ?? '');
  const [newCause, setNewCause] = useState<MistakeCause>('unknown');
  const [newNote, setNewNote] = useState('');

  // Trend subject selector
  const [trendSubject, setTrendSubject] = useState<PlannerSubjectKey>(trackSubjects[0]);

  const handleAddMistakeRow = () => {
    if (!newTopicId) return;
    setMockMistakes((prev) => [...prev, { topicId: newTopicId, cause: newCause, note: newNote }]);
    setNewNote('');
  };

  const handleSaveMock = () => {
    onAddMock({
      label: mockLabel.trim() || `Deneme ${state.mocks.length + 1}`,
      date: mockDate || getTodayISO(),
      nets: mockNets,
      mistakes: mockMistakes,
    });
    setMockMistakes([]);
    setShowMockForm(false);
    setMockLabel(`Deneme ${state.mocks.length + 2}`);
  };

  const pendingMistakes = state.mistakes.filter((m) => !m.resolved);
  const trendPoints = useMemo(() => {
    const activeSk = trackSubjects.includes(trendSubject) ? trendSubject : trackSubjects[0];
    return state.mocks
      .filter((m) => typeof m.nets[activeSk] === 'number')
      .map((m) => ({ date: m.date, label: m.label, net: m.nets[activeSk] as number }));
  }, [state.mocks, trendSubject, trackSubjects]);

  const maxTrendC = getRowQuestionCount(
    trackSubjects.includes(trendSubject) ? trendSubject : trackSubjects[0],
    state.profile.track
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#313244] pb-5">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#cdd6f4]">
            Hata defteri ve denemeler
          </h1>
          <p className="mt-1 text-sm text-[#a6adc8]">
            Deneme netlerini ve hata nedenlerini gir; sistem hakimiyeti ve tekrar tarihlerini güncellesin.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowMockForm((v) => !v)}
          className="inline-flex min-h-[44px] items-center gap-2 bg-[#f9e2af] px-5 text-sm font-semibold text-[#181825] hover:opacity-90 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f9e2af]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Deneme ekle
        </button>
      </div>

      {showMockForm && (
        <section className="space-y-6 bg-[#181825] p-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="block text-xs text-[#a6adc8]">Deneme adı</span>
              <input
                type="text"
                value={mockLabel}
                onChange={(e) => setMockLabel(e.target.value)}
                className="mt-1 min-h-[44px] w-full border-b border-[#45475a] bg-[#1e1e2e] px-3 text-sm text-[#cdd6f4] focus:border-[#f9e2af] focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="block text-xs text-[#a6adc8]">Tarih</span>
              <input
                type="date"
                value={mockDate}
                onChange={(e) => setMockDate(e.target.value)}
                className="mt-1 min-h-[44px] w-full border-b border-[#45475a] bg-[#1e1e2e] px-3 text-sm tabular-nums text-[#cdd6f4] focus:border-[#f9e2af] focus:outline-none"
              />
            </label>
          </div>

          <div>
            <p className="text-sm font-medium text-[#cdd6f4]">Ders netleri</p>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {trackSubjects.map((sk) => {
                const C = getRowQuestionCount(sk, state.profile.track);
                return (
                  <label key={sk} className="block">
                    <span className="block text-xs text-[#a6adc8]">
                      {PLANNER_SUBJECT_ROWS[sk].shortLabel} ({C})
                    </span>
                    <NumericInput
                      id={`mock-net-${sk}`}
                      value={mockNets[sk] ?? 0}
                      min={0}
                      max={C}
                      step={0.25}
                      allowDecimals
                      ariaLabel={`${PLANNER_SUBJECT_ROWS[sk].label} deneme neti`}
                      onCommit={(val) => setMockNets((prev) => ({ ...prev, [sk]: val }))}
                      className="mt-1 min-h-[44px] w-full border-b border-[#45475a] bg-[#1e1e2e] px-2 text-right text-sm tabular-nums text-[#cdd6f4] focus:border-[#f9e2af] focus:outline-none"
                    />
                  </label>
                );
              })}
            </div>
          </div>

          <div className="space-y-3 border-t border-[#313244] pt-4">
            <p className="text-sm font-medium text-[#cdd6f4]">Hatalı sorular (isteğe bağlı)</p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
              <select
                value={newTopicId}
                onChange={(e) => setNewTopicId(e.target.value)}
                aria-label="Hata konusu"
                className="min-h-[44px] border-b border-[#45475a] bg-[#1e1e2e] px-2 text-sm text-[#cdd6f4] sm:col-span-5 focus:border-[#f9e2af] focus:outline-none"
              >
                {trackTopics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {PLANNER_SUBJECT_ROWS[t.subjectKey].shortLabel}: {t.name}
                  </option>
                ))}
              </select>
              <select
                value={newCause}
                onChange={(e) => setNewCause(e.target.value as MistakeCause)}
                aria-label="Hata nedeni"
                className="min-h-[44px] border-b border-[#45475a] bg-[#1e1e2e] px-2 text-sm text-[#cdd6f4] sm:col-span-3 focus:border-[#f9e2af] focus:outline-none"
              >
                {CAUSE_OPTIONS.map((c) => (
                  <option key={c} value={c}>
                    {MISTAKE_CAUSE_LABELS[c]}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                placeholder="Kısa not"
                className="min-h-[44px] border-b border-[#45475a] bg-[#1e1e2e] px-2 text-sm text-[#cdd6f4] sm:col-span-3 focus:border-[#f9e2af] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddMistakeRow}
                className="min-h-[44px] border-b border-[#f9e2af] text-sm font-medium text-[#f9e2af] sm:col-span-1 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f9e2af]"
              >
                Ekle
              </button>
            </div>

            {mockMistakes.length > 0 && (
              <ul className="divide-y divide-[#313244] text-xs">
                {mockMistakes.map((row, idx) => {
                  const topic = trackTopics.find((t) => t.id === row.topicId);
                  return (
                    <li key={idx} className="flex items-center justify-between gap-2 py-2">
                      <span className="text-[#cdd6f4]">
                        {topic?.name ?? row.topicId} —{' '}
                        <span className="text-[#f38ba8]">{MISTAKE_CAUSE_LABELS[row.cause]}</span>
                        {row.note ? ` (${row.note})` : ''}
                      </span>
                      <button
                        type="button"
                        onClick={() => setMockMistakes((prev) => prev.filter((_, i) => i !== idx))}
                        aria-label="Satırı kaldır"
                        className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center text-[#a6adc8] hover:text-[#f38ba8] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="flex items-center justify-end gap-4">
            <button
              type="button"
              onClick={() => setShowMockForm(false)}
              className="min-h-[44px] px-2 text-sm text-[#a6adc8] hover:text-[#cdd6f4] cursor-pointer"
            >
              Vazgeç
            </button>
            <button
              type="button"
              onClick={handleSaveMock}
              className="min-h-[44px] bg-[#f9e2af] px-6 text-sm font-semibold text-[#181825] hover:opacity-90 cursor-pointer"
            >
              Denemeyi kaydet
            </button>
          </div>
        </section>
      )}

      {/* Per-subject net trend chart (flat SVG) */}
      <section aria-label="Ders bazlı net eğrisi" className="border-b border-[#313244] pb-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-lg font-semibold text-[#cdd6f4]">Net eğrisi</h2>
          <select
            value={trackSubjects.includes(trendSubject) ? trendSubject : trackSubjects[0]}
            onChange={(e) => setTrendSubject(e.target.value as PlannerSubjectKey)}
            aria-label="Net eğrisi dersi"
            className="min-h-[44px] border-b border-[#45475a] bg-[#181825] px-3 text-sm text-[#cdd6f4] focus:border-[#f9e2af] focus:outline-none"
          >
            {trackSubjects.map((sk) => (
              <option key={sk} value={sk}>
                {PLANNER_SUBJECT_ROWS[sk].label}
              </option>
            ))}
          </select>
        </div>

        {trendPoints.length === 0 ? (
          <p className="mt-4 text-sm text-[#a6adc8]">
            Grafik görmek için en az bir deneme sonucu ekle.
          </p>
        ) : (
          <div className="mt-4">
            <svg viewBox="0 0 420 120" className="h-36 w-full" role="img" aria-label="Ders net eğrisi">
              <line x1="28" y1="16" x2="28" y2="96" stroke="#313244" strokeWidth="1" />
              <line x1="28" y1="96" x2="404" y2="96" stroke="#313244" strokeWidth="1" />
              <text x="4" y="20" fill="#a6adc8" fontSize="10">{maxTrendC}</text>
              <text x="12" y="99" fill="#a6adc8" fontSize="10">0</text>
              {trendPoints.length > 1 && (
                <polyline
                  fill="none"
                  stroke="#f9e2af"
                  strokeWidth="2"
                  points={trendPoints
                    .map((pt, i) => {
                      const x = 40 + (i / Math.max(1, trendPoints.length - 1)) * 352;
                      const y = 96 - (Math.min(maxTrendC, Math.max(0, pt.net)) / Math.max(1, maxTrendC)) * 80;
                      return `${x.toFixed(1)},${y.toFixed(1)}`;
                    })
                    .join(' ')}
                />
              )}
              {trendPoints.map((pt, i) => {
                const x =
                  trendPoints.length === 1
                    ? 216
                    : 40 + (i / Math.max(1, trendPoints.length - 1)) * 352;
                const y = 96 - (Math.min(maxTrendC, Math.max(0, pt.net)) / Math.max(1, maxTrendC)) * 80;
                return (
                  <g key={`${pt.date}-${i}`}>
                    <circle cx={x} cy={y} r="4" fill="#f9e2af" />
                    <text x={x} y={Math.max(12, y - 8)} textAnchor="middle" fill="#cdd6f4" fontSize="10">
                      {pt.net.toFixed(1).replace('.', ',')}
                    </text>
                    <text x={x} y="112" textAnchor="middle" fill="#a6adc8" fontSize="9">
                      {pt.label.slice(0, 8)}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        )}
      </section>

      {/* Scheduled retries / mistake notebook */}
      <section aria-label="Tekrar bekleyen hatalar">
        <h2 className="font-display text-lg font-semibold text-[#cdd6f4]">
          Tekrar bekleyen hatalar ({pendingMistakes.length})
        </h2>
        {pendingMistakes.length === 0 ? (
          <p className="mt-3 text-sm text-[#a6adc8]">
            Açık hata kaydı yok. Çalışma bloklarında veya denemelerde yanlış girdiğinde burada tekrar tarihiyle görünür.
          </p>
        ) : (
          <div className="mt-3 divide-y divide-[#313244] border-t border-b border-[#313244]">
            {pendingMistakes.map((m) => (
              <div key={m.id} className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#cdd6f4]">
                    {PLANNER_SUBJECT_ROWS[m.subjectKey].shortLabel}: {m.topicName}
                  </p>
                  <p className="text-xs text-[#a6adc8]">
                    <span className="text-[#f38ba8]">{MISTAKE_CAUSE_LABELS[m.cause]}</span> · Tekrar tarihi:{' '}
                    <span className="tabular-nums text-[#cdd6f4]">{m.nextRetryDate}</span>
                    {m.note ? ` · ${m.note}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onResolveMistake(m.id)}
                  className="min-h-[44px] shrink-0 border-b border-[#a6e3a1] px-2 text-xs font-medium text-[#a6e3a1] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f9e2af]"
                >
                  Çözdüm
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
