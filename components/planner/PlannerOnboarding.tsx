'use client';

import { useMemo, useState } from 'react';
import { TRACK_DEFINITIONS, TURKISH_WEEKDAYS, type TrackId } from '@/lib/yks-data';
import {
  EXAM_DATES_2027,
  PLANNER_SUBJECT_ROWS,
  PLANNER_TRACK_SUBJECTS,
  TOPIC_DATA_NOTICE,
  getRowQuestionCount,
  getTopicsForSubject,
  type PlannerSubjectKey,
} from '@/lib/yks-topics';
import {
  buildDefaultNetsForTrack,
  selfRatingToInitialMastery,
} from '@/lib/planner-engine';
import {
  SELF_RATING_LABELS,
  type PlannerProfile,
  type SelfRating,
  type TopicProgress,
} from '@/lib/planner-types';
import { OpticalRadioGroup, type OpticalOption } from '../OpticalRadioGroup';
import { ElasticSlider } from '../ElasticSlider';
import { NumericInput } from '../NumericInput';

interface PlannerOnboardingProps {
  profile: PlannerProfile;
  topicProgress: Record<string, TopicProgress>;
  onComplete: (nextProfile: PlannerProfile, nextTopicProgress: Record<string, TopicProgress>) => void;
  onSkipAll: () => void;
}

const TRACK_OPTIONS: OpticalOption<TrackId>[] = (['SAY', 'EA', 'SOZ', 'DIL'] as TrackId[]).map((tid) => ({
  value: tid,
  label: TRACK_DEFINITIONS[tid].shortName,
  bubbleText: tid.slice(0, 1),
  ariaLabel: `${TRACK_DEFINITIONS[tid].name} puan türü`,
}));

const REST_DAY_OPTIONS: OpticalOption<number>[] = TURKISH_WEEKDAYS.map((name, idx) => ({
  value: idx,
  label: name.slice(0, 3),
  bubbleText: String(idx + 1),
  ariaLabel: `Dinlenme günü: ${name}`,
}));

const TOTAL_STEPS = 5;

export function PlannerOnboarding({
  profile: initialProfile,
  topicProgress: initialProgress,
  onComplete,
  onSkipAll,
}: PlannerOnboardingProps) {
  const [step, setStep] = useState(0);
  const [profile, setProfile] = useState<PlannerProfile>(initialProfile);
  const [topicProgress, setTopicProgress] = useState<Record<string, TopicProgress>>(initialProgress);
  const [activeSubject, setActiveSubject] = useState<PlannerSubjectKey>(
    PLANNER_TRACK_SUBJECTS[initialProfile.track][0]
  );

  const trackSubjects = useMemo(() => PLANNER_TRACK_SUBJECTS[profile.track], [profile.track]);

  const handleTrackChange = (track: TrackId) => {
    const defaults = buildDefaultNetsForTrack(track);
    setProfile((prev) => ({
      ...prev,
      track,
      branchExamDate: track === 'DIL' ? EXAM_DATES_2027.ydt : EXAM_DATES_2027.ayt,
      currentNets: defaults.currentNets,
      targetNets: defaults.targetNets,
    }));
    setActiveSubject(PLANNER_TRACK_SUBJECTS[track][0]);
  };

  const setTopicRating = (topicId: string, rating: SelfRating) => {
    setTopicProgress((prev) => {
      const existing = prev[topicId];
      if (!existing) return prev;
      return {
        ...prev,
        [topicId]: {
          ...existing,
          selfRating: rating,
          masteryScore: existing.attempts > 0 ? existing.masteryScore : selfRatingToInitialMastery(rating),
        },
      };
    });
  };

  const bulkRateSubject = (sk: PlannerSubjectKey, rating: SelfRating) => {
    const list = getTopicsForSubject(sk);
    setTopicProgress((prev) => {
      const next = { ...prev };
      for (const t of list) {
        const existing = next[t.id];
        if (!existing) continue;
        next[t.id] = {
          ...existing,
          selfRating: rating,
          masteryScore: existing.attempts > 0 ? existing.masteryScore : selfRatingToInitialMastery(rating),
        };
      }
      return next;
    });
  };

  const bulkRateAll = (rating: SelfRating) => {
    setTopicProgress((prev) => {
      const next = { ...prev };
      for (const sk of trackSubjects) {
        for (const t of getTopicsForSubject(sk)) {
          const existing = next[t.id];
          if (!existing) continue;
          next[t.id] = {
            ...existing,
            selfRating: rating,
            masteryScore: existing.attempts > 0 ? existing.masteryScore : selfRatingToInitialMastery(rating),
          };
        }
      }
      return next;
    });
  };

  const handleFinish = () => {
    onComplete({ ...profile, onboardingCompleted: true }, topicProgress);
  };

  const activeSubjectTopics = useMemo(
    () => getTopicsForSubject(trackSubjects.includes(activeSubject) ? activeSubject : trackSubjects[0]),
    [activeSubject, trackSubjects]
  );

  return (
    <section className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
      <div className="flex items-center justify-between gap-4 border-b border-[#313244] pb-4">
        <div className="text-xs tabular-nums text-[#a6adc8]">
          Adım {step + 1} / {TOTAL_STEPS}
        </div>
        <button
          type="button"
          onClick={onSkipAll}
          className="min-h-[44px] px-2 text-sm text-[#a6adc8] hover:text-[#f9e2af] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f9e2af]"
        >
          Kurulumu atla
        </button>
      </div>

      {/* Flat progress hairline */}
      <div className="h-[2px] w-full bg-[#313244]" aria-hidden="true">
        <div
          className="h-full origin-left bg-[#f9e2af] transition-transform duration-300"
          style={{ transform: `scaleX(${(step + 1) / TOTAL_STEPS})` }}
        />
      </div>

      <div className="mt-8 space-y-6">
        {step === 0 && (
          <div>
            <h1 className="font-display text-2xl font-semibold text-[#cdd6f4]">
              Hangi puan türüne hazırlanıyorsun?
            </h1>
            <p className="mt-2 text-sm text-[#a6adc8]">
              Seçimine göre yalnızca sorumlu olduğun dersler planlanır. DİL seçilirse AYT eklenmez.
            </p>
            <div className="mt-6">
              <OpticalRadioGroup
                legend="Puan türü"
                name="onb-track"
                options={TRACK_OPTIONS}
                value={profile.track}
                columnsClass="grid grid-cols-4 gap-x-1 gap-y-2 sm:flex sm:flex-wrap sm:gap-x-6"
                onChange={handleTrackChange}
              />
            </div>
            <div className="mt-8 grid grid-cols-1 gap-4 border-t border-[#313244] pt-6 sm:grid-cols-2">
              <label className="block">
                <span className="block text-sm text-[#a6adc8]">TYT sınav tarihi</span>
                <input
                  type="date"
                  value={profile.tytExamDate}
                  onChange={(e) => setProfile((p) => ({ ...p, tytExamDate: e.target.value || EXAM_DATES_2027.tyt }))}
                  className="mt-1.5 min-h-[44px] w-full border-b border-[#45475a] bg-[#181825] px-3 text-sm tabular-nums text-[#cdd6f4] focus:border-[#f9e2af] focus:outline-none"
                />
              </label>
              <label className="block">
                <span className="block text-sm text-[#a6adc8]">
                  {profile.track === 'DIL' ? 'YDT sınav tarihi' : 'AYT sınav tarihi'}
                </span>
                <input
                  type="date"
                  value={profile.branchExamDate}
                  onChange={(e) =>
                    setProfile((p) => ({
                      ...p,
                      branchExamDate:
                        e.target.value || (profile.track === 'DIL' ? EXAM_DATES_2027.ydt : EXAM_DATES_2027.ayt),
                    }))
                  }
                  className="mt-1.5 min-h-[44px] w-full border-b border-[#45475a] bg-[#181825] px-3 text-sm tabular-nums text-[#cdd6f4] focus:border-[#f9e2af] focus:outline-none"
                />
              </label>
            </div>
          </div>
        )}

        {step === 1 && (
          <div>
            <h1 className="font-display text-2xl font-semibold text-[#cdd6f4]">
              Mevcut ve hedef netlerin nedir?
            </h1>
            <p className="mt-2 text-sm text-[#a6adc8]">
              Her ders için ayrı üstel net-artış eğrisi kullanılır. Tam puan güvenilir biçimde tahmin edilemediği için hesap C−1 net ile sınırlanır.
            </p>
            <div className="mt-6 divide-y divide-[#313244] border-t border-b border-[#313244]">
              <div className="grid grid-cols-12 gap-2 py-2 text-xs text-[#a6adc8]">
                <span className="col-span-6">Ders (soru)</span>
                <span className="col-span-3 text-right">Mevcut</span>
                <span className="col-span-3 text-right">Hedef</span>
              </div>
              {trackSubjects.map((sk) => {
                const row = PLANNER_SUBJECT_ROWS[sk];
                const C = getRowQuestionCount(sk, profile.track);
                const cur = profile.currentNets[sk] ?? 0;
                const tgt = profile.targetNets[sk] ?? 0;
                return (
                  <div key={sk} className="grid grid-cols-12 items-center gap-2 py-2.5">
                    <span className="col-span-6 text-sm text-[#cdd6f4]">
                      {row.shortLabel}{' '}
                      <span className="text-xs tabular-nums text-[#a6adc8]">({C})</span>
                    </span>
                    <div className="col-span-3 flex justify-end">
                      <NumericInput
                        id={`onb-cur-${sk}`}
                        value={cur}
                        min={0}
                        max={C}
                        step={0.5}
                        allowDecimals
                        ariaLabel={`${row.label} mevcut net`}
                        onCommit={(val) =>
                          setProfile((p) => ({
                            ...p,
                            currentNets: { ...p.currentNets, [sk]: val },
                          }))
                        }
                        className="min-h-[44px] w-full max-w-[76px] border-b border-[#45475a] bg-[#181825] px-2 text-right text-sm tabular-nums text-[#cdd6f4] focus:border-[#f9e2af] focus:outline-none"
                      />
                    </div>
                    <div className="col-span-3 flex justify-end">
                      <NumericInput
                        id={`onb-tgt-${sk}`}
                        value={tgt}
                        min={0}
                        max={C}
                        step={0.5}
                        allowDecimals
                        ariaLabel={`${row.label} hedef net`}
                        onCommit={(val) =>
                          setProfile((p) => ({
                            ...p,
                            targetNets: { ...p.targetNets, [sk]: val },
                          }))
                        }
                        className="min-h-[44px] w-full max-w-[76px] border-b border-[#45475a] bg-[#181825] px-2 text-right text-sm tabular-nums text-[#f9e2af] focus:border-[#f9e2af] focus:outline-none"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {step === 2 && (
          <div>
            <h1 className="font-display text-2xl font-semibold text-[#cdd6f4]">
              Hafta içi ve sonu günde kaç saat boşun var?
            </h1>
            <p className="mt-2 text-sm text-[#a6adc8]">
              Hiçbir gün burada belirttiğin süreyi aşmaz. İstersen okul veya dershane saatlerini not düş.
            </p>
            <div className="mt-6 divide-y divide-[#313244] border-t border-b border-[#313244]">
              {TURKISH_WEEKDAYS.map((dayName, idx) => {
                const isRest = idx === profile.restDayIndex;
                return (
                  <div key={dayName} className="py-3 space-y-2">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm font-medium text-[#cdd6f4]">
                        {dayName}{' '}
                        {isRest && <span className="text-xs text-[#a6e3a1]">(Dinlenme günü)</span>}
                      </span>
                      <span className="text-sm font-semibold tabular-nums text-[#f9e2af]">
                        {isRest ? '0 sa' : `${profile.freeHoursByWeekday[idx].toFixed(1).replace('.', ',')} sa`}
                      </span>
                    </div>
                    {!isRest && (
                      <ElasticSlider
                        id={`onb-free-${idx}`}
                        min={0}
                        max={10}
                        step={0.5}
                        value={profile.freeHoursByWeekday[idx]}
                        ariaLabel={`${dayName} boş çalışma süresi`}
                        onChange={(val) =>
                          setProfile((p) => {
                            const next = [...p.freeHoursByWeekday] as PlannerProfile['freeHoursByWeekday'];
                            next[idx] = val;
                            return { ...p, freeHoursByWeekday: next };
                          })
                        }
                      />
                    )}
                    <input
                      type="text"
                      value={profile.schoolNotesByWeekday[idx]}
                      placeholder="Okul / kurs saati notu (isteğe bağlı)"
                      onChange={(e) =>
                        setProfile((p) => {
                          const next = [...p.schoolNotesByWeekday] as PlannerProfile['schoolNotesByWeekday'];
                          next[idx] = e.target.value;
                          return { ...p, schoolNotesByWeekday: next };
                        })
                      }
                      className="min-h-[40px] w-full border-b border-[#313244] bg-transparent px-1 text-xs text-[#a6adc8] placeholder:text-[#45475a] focus:border-[#f9e2af] focus:text-[#cdd6f4] focus:outline-none"
                    />
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {step === 3 && (
          <div>
            <h1 className="font-display text-2xl font-semibold text-[#cdd6f4]">
              Uyku süren ve dinlenme günün hangisi?
            </h1>
            <p className="mt-2 text-sm text-[#a6adc8]">
              Kaçırılan blokları telafi etmek için uyku süren veya dinlenme günün asla kesilmez.
            </p>
            <div className="mt-6 space-y-8">
              <div>
                <div className="flex items-baseline justify-between">
                  <label htmlFor="onb-sleep" className="text-sm font-medium text-[#cdd6f4]">
                    Günlük uyku süresi
                  </label>
                  <span className="text-base font-semibold tabular-nums text-[#f9e2af]">
                    {profile.sleepHours.toFixed(1).replace('.', ',')} saat
                  </span>
                </div>
                <ElasticSlider
                  id="onb-sleep"
                  min={4}
                  max={10}
                  step={0.5}
                  value={profile.sleepHours}
                  ariaLabel="Günlük uyku süresi"
                  onChange={(val) => setProfile((p) => ({ ...p, sleepHours: val }))}
                />
              </div>

              <OpticalRadioGroup
                legend="Dinlenme günü"
                name="onb-rest"
                options={REST_DAY_OPTIONS}
                value={profile.restDayIndex}
                columnsClass="grid grid-cols-4 gap-x-1 gap-y-2 sm:grid-cols-7"
                onChange={(dayIdx) => setProfile((p) => ({ ...p, restDayIndex: dayIdx }))}
              />
            </div>
          </div>
        )}

        {step === 4 && (
          <div>
            <h1 className="font-display text-2xl font-semibold text-[#cdd6f4]">
              Konularda şu an neredesin?
            </h1>
            <p className="mt-2 text-sm text-[#a6adc8]">
              İstediğin dersi seçip toplu işaretleyebilir ya da tek tek değiştirebilirsin. İlk bloktan sonra hakimiyet puanı gerçek çözüm sonuçlarınla güncellenir.
            </p>
            <p className="mt-2 text-xs text-[#a6adc8]">{TOPIC_DATA_NOTICE}</p>

            {/* Bulk all buttons */}
            <div className="mt-4 flex flex-wrap items-center gap-3 border-b border-[#313244] pb-3">
              <span className="text-xs text-[#a6adc8]">Tüm konular:</span>
              {(['not_started', 'shaky', 'solid'] as SelfRating[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => bulkRateAll(r)}
                  className="min-h-[40px] border-b border-[#45475a] px-2 text-xs font-medium text-[#cdd6f4] hover:border-[#f9e2af] hover:text-[#f9e2af] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f9e2af]"
                >
                  {SELF_RATING_LABELS[r]}
                </button>
              ))}
            </div>

            {/* Subject selector */}
            <div className="mt-4 flex gap-3 overflow-x-auto no-scrollbar pb-2">
              {trackSubjects.map((sk) => {
                const active = (trackSubjects.includes(activeSubject) ? activeSubject : trackSubjects[0]) === sk;
                return (
                  <button
                    key={sk}
                    type="button"
                    onClick={() => setActiveSubject(sk)}
                    className={`min-h-[44px] shrink-0 border-b-2 px-1.5 text-sm font-medium whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f9e2af] ${
                      active ? 'border-[#f9e2af] text-[#f9e2af]' : 'border-transparent text-[#a6adc8] hover:text-[#cdd6f4]'
                    }`}
                  >
                    {PLANNER_SUBJECT_ROWS[sk].shortLabel}
                  </button>
                );
              })}
            </div>

            {/* Per-subject bulk actions */}
            <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-[#a6adc8]">
              <span>Bu ders:</span>
              {(['not_started', 'shaky', 'solid'] as SelfRating[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => bulkRateSubject(activeSubject, r)}
                  className="min-h-[36px] px-1 underline underline-offset-4 hover:text-[#f9e2af] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f9e2af]"
                >
                  Tümü {SELF_RATING_LABELS[r].toLocaleLowerCase('tr-TR')}
                </button>
              ))}
            </div>

            <div className="mt-2 divide-y divide-[#313244] border-t border-b border-[#313244]">
              {activeSubjectTopics.map((t) => {
                const rating = topicProgress[t.id]?.selfRating ?? 'not_started';
                return (
                  <div key={t.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <p className="text-sm text-[#cdd6f4]">{t.name}</p>
                      {t.prerequisites.length > 0 && t.prerequisitesInferred && (
                        <p className="text-[11px] text-[#a6adc8]">Önkoşul bağlantısı çıkarım</p>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      {(['not_started', 'shaky', 'solid'] as SelfRating[]).map((opt) => {
                        const selected = rating === opt;
                        return (
                          <button
                            key={opt}
                            type="button"
                            aria-pressed={selected}
                            onClick={() => setTopicRating(t.id, opt)}
                            className={`min-h-[40px] border-b-2 px-1 text-xs font-medium whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f9e2af] ${
                              selected
                                ? opt === 'solid'
                                  ? 'border-[#a6e3a1] text-[#a6e3a1]'
                                  : opt === 'shaky'
                                  ? 'border-[#f9e2af] text-[#f9e2af]'
                                  : 'border-[#f38ba8] text-[#f38ba8]'
                                : 'border-transparent text-[#a6adc8] hover:text-[#cdd6f4]'
                            }`}
                          >
                            {SELF_RATING_LABELS[opt]}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Navigation footer */}
      <div className="mt-8 flex items-center justify-between gap-4 border-t border-[#313244] pt-5">
        <button
          type="button"
          disabled={step === 0}
          onClick={() => setStep((s) => Math.max(0, s - 1))}
          className="min-h-[44px] px-3 text-sm font-medium text-[#a6adc8] hover:text-[#cdd6f4] disabled:opacity-40 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f9e2af]"
        >
          Geri
        </button>

        {step < TOTAL_STEPS - 1 ? (
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(TOTAL_STEPS - 1, s + 1))}
              className="min-h-[44px] px-2 text-sm text-[#a6adc8] hover:text-[#cdd6f4] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f9e2af]"
            >
              Atla
            </button>
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(TOTAL_STEPS - 1, s + 1))}
              className="min-h-[44px] bg-[#f9e2af] px-6 text-sm font-semibold text-[#181825] hover:opacity-90 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f9e2af]"
            >
              Devam
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={handleFinish}
            className="min-h-[44px] bg-[#f9e2af] px-6 text-sm font-semibold text-[#181825] hover:opacity-90 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f9e2af]"
          >
            Planımı oluştur
          </button>
        )}
      </div>
    </section>
  );
}
