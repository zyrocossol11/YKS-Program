'use client';

import { useRef, useState } from 'react';
import { Download, RotateCcw, Upload } from 'lucide-react';
import {
  PLANNER_SUBJECT_ROWS,
  PLANNER_TRACK_SUBJECTS,
  TOPIC_DATA_NOTICE,
  getTopicsForSubject,
} from '@/lib/yks-topics';
import { buildWeeklyReview } from '@/lib/planner-engine';
import { exportBackupJSON, importBackupJSON, triggerFileDownload } from '@/lib/planner-storage';
import {
  SELF_RATING_LABELS,
  type PlannerState,
  type SelfRating,
} from '@/lib/planner-types';

interface WeeklyReviewViewProps {
  state: PlannerState;
  onUpdateTopicRating: (topicId: string, rating: SelfRating) => void;
  onRestoreBackup: (next: PlannerState) => void;
  onReopenOnboarding: () => void;
  onResetAll: () => void;
}

export function WeeklyReviewView({
  state,
  onUpdateTopicRating,
  onRestoreBackup,
  onReopenOnboarding,
  onResetAll,
}: WeeklyReviewViewProps) {
  const review = buildWeeklyReview(state);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [importMessage, setImportMessage] = useState<string | null>(null);
  const [showTopics, setShowTopics] = useState(false);

  const trackSubjects = PLANNER_TRACK_SUBJECTS[state.profile.track];

  const handleDownloadBackup = () => {
    triggerFileDownload(
      exportBackupJSON(state),
      `yks-planim-yedek-${review.weekStartDate}.json`,
      'application/json;charset=utf-8'
    );
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = importBackupJSON(String(reader.result ?? ''));
      if (result.ok) {
        onRestoreBackup(result.state);
        setImportMessage('Yedek başarıyla yüklendi.');
      } else {
        setImportMessage(result.error);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-[#313244] pb-5">
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#cdd6f4]">
          Haftalık değerlendirme
        </h1>
        <p className="mt-1 text-sm tabular-nums text-[#a6adc8]">
          {review.completedBlocks}/{review.totalBlocks} blok tamamlandı ({review.completedMinutes} / {review.plannedMinutes} dk).
        </p>
      </div>

      {/* Plain Turkish weekly summary */}
      <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 border-b border-[#313244] pb-6">
        <div>
          <h2 className="font-display text-base font-semibold text-[#a6e3a1]">Gelişenler</h2>
          {review.improvedTopics.length === 0 ? (
            <p className="mt-2 text-sm text-[#a6adc8]">
              Henüz tamamlanmış yüksek hakimiyetli blok kaydı yok.
            </p>
          ) : (
            <ul className="mt-2 space-y-1.5 text-sm text-[#cdd6f4]">
              {review.improvedTopics.map((t) => (
                <li key={t.topicId}>
                  {t.subjectLabel}: {t.name}{' '}
                  <span className="tabular-nums text-xs text-[#a6adc8]">(%{t.masteryPct})</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          <h2 className="font-display text-base font-semibold text-[#f38ba8]">Aksayanlar</h2>
          {review.slippedTopics.length === 0 ? (
            <p className="mt-2 text-sm text-[#a6adc8]">
              Atlanan veya yarıda kalan konu kaydı yok.
            </p>
          ) : (
            <ul className="mt-2 space-y-1.5 text-sm text-[#cdd6f4]">
              {review.slippedTopics.map((t) => (
                <li key={t.topicId}>
                  {t.subjectLabel}: {t.name}{' '}
                  <span className="text-xs text-[#a6adc8]">({t.reason})</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* What changes next week and why */}
      <section className="border-b border-[#313244] pb-6">
        <h2 className="font-display text-lg font-semibold text-[#cdd6f4]">
          Gelecek hafta ne değişiyor ve neden?
        </h2>
        <ul className="mt-3 space-y-2 text-sm leading-relaxed text-[#cdd6f4]">
          {review.nextWeekChanges.map((item, idx) => (
            <li key={idx} className="border-l-2 border-[#f9e2af] pl-3">
              {item}
            </li>
          ))}
        </ul>

        {review.topMistakeCauses.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-xs text-[#a6adc8]">
            <span>Açık hata nedenleri:</span>
            {review.topMistakeCauses.map((c) => (
              <span key={c.cause} className="tabular-nums text-[#cdd6f4]">
                {c.label}: {c.count}
              </span>
            ))}
          </div>
        )}
      </section>

      {/* Topic mastery quick editor (collapsed by default) */}
      <section className="border-b border-[#313244] pb-4">
        <button
          type="button"
          aria-expanded={showTopics}
          onClick={() => setShowTopics((v) => !v)}
          className="flex min-h-[48px] w-full items-center justify-between text-left text-base font-medium text-[#cdd6f4] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f9e2af]"
        >
          <span>Konu durumları ve önkoşullar</span>
          <span className="text-xs text-[#a6adc8]">{showTopics ? 'Gizle' : 'Aç'}</span>
        </button>

        {showTopics && (
          <div className="mt-3 space-y-6 pb-2">
            <p className="text-xs leading-relaxed text-[#a6adc8]">{TOPIC_DATA_NOTICE}</p>
            {trackSubjects.map((sk) => {
              const list = getTopicsForSubject(sk);
              return (
                <div key={sk}>
                  <h3 className="font-display text-sm font-semibold text-[#f9e2af] pb-1.5 border-b border-[#313244]">
                    {PLANNER_SUBJECT_ROWS[sk].label}
                  </h3>
                  <div className="divide-y divide-[#313244]">
                    {list.map((t) => {
                      const prog = state.topicProgress[t.id];
                      const rating = prog?.selfRating ?? 'not_started';
                      const masteryPct = Math.round((prog?.masteryScore ?? 0.12) * 100);
                      return (
                        <div key={t.id} className="flex flex-col gap-1.5 py-2 sm:flex-row sm:items-center sm:justify-between">
                          <div className="min-w-0">
                            <span className="text-sm text-[#cdd6f4]">{t.name}</span>
                            <span className="ml-2 text-xs tabular-nums text-[#a6adc8]">
                              %{masteryPct}
                            </span>
                            {t.prerequisites.length > 0 && t.prerequisitesInferred && (
                              <span className="ml-2 text-[11px] text-[#a6adc8]">
                                (önkoşul: çıkarım)
                              </span>
                            )}
                          </div>
                          <div className="flex shrink-0 gap-3 text-xs">
                            {(['not_started', 'shaky', 'solid'] as SelfRating[]).map((opt) => (
                              <button
                                key={opt}
                                type="button"
                                onClick={() => onUpdateTopicRating(t.id, opt)}
                                className={`min-h-[36px] border-b cursor-pointer ${
                                  rating === opt
                                    ? 'border-[#f9e2af] text-[#f9e2af]'
                                    : 'border-transparent text-[#a6adc8] hover:text-[#cdd6f4]'
                                }`}
                              >
                                {SELF_RATING_LABELS[opt]}
                              </button>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Backup, restore, and profile controls */}
      <section className="space-y-4">
        <h2 className="font-display text-lg font-semibold text-[#cdd6f4]">
          Yedek ve ayarlar
        </h2>
        <p className="text-xs leading-relaxed text-[#a6adc8]">
          Tüm plan verilerin yalnızca bu tarayıcıda (localStorage) saklanır; tarayıcı verilerini temizlemek kayıtları siler. Düzenli JSON yedeği indirmen önerilir. Bu araç koçluk yerine geçmez ve sınav puanı garanti etmez.
        </p>

        <div className="flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={handleDownloadBackup}
            className="inline-flex min-h-[44px] items-center gap-2 border-b border-[#45475a] px-1 text-sm font-medium text-[#cdd6f4] hover:border-[#f9e2af] hover:text-[#f9e2af] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f9e2af]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            JSON yedek indir
          </button>

          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex min-h-[44px] items-center gap-2 border-b border-[#45475a] px-1 text-sm font-medium text-[#cdd6f4] hover:border-[#f9e2af] hover:text-[#f9e2af] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f9e2af]"
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            Yedekten geri yükle
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
          />

          <button
            type="button"
            onClick={onReopenOnboarding}
            className="inline-flex min-h-[44px] items-center gap-2 border-b border-[#45475a] px-1 text-sm font-medium text-[#cdd6f4] hover:border-[#f9e2af] hover:text-[#f9e2af] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f9e2af]"
          >
            Kurulumu düzenle
          </button>

          <button
            type="button"
            onClick={onResetAll}
            className="inline-flex min-h-[44px] items-center gap-2 px-1 text-sm text-[#a6adc8] hover:text-[#f38ba8] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f9e2af]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Planı sıfırla
          </button>
        </div>

        {importMessage && (
          <p className="text-xs text-[#f9e2af]">{importMessage}</p>
        )}
      </section>
    </div>
  );
}
