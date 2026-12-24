'use client';

import {
  calculateEffectiveDailyHours,
  calculateOptimalSpacing,
  type SimulationReport,
} from '@/lib/yks-engine';

interface ScienceChartsProps {
  dailyRawHours: number;
  daysUntilExam: number;
  sleepHours: number;
  report: SimulationReport;
}

export function ScienceCharts({
  dailyRawHours,
  daysUntilExam,
  sleepHours,
  report,
}: ScienceChartsProps) {
  // Chart 1: Diminishing returns curve (0..12 raw hours)
  const w1 = 380;
  const h1 = 190;
  const padL = 38;
  const padR = 16;
  const padT = 18;
  const padB = 34;
  const plotW1 = w1 - padL - padR;
  const plotH1 = h1 - padT - padB;
  const maxX1 = 12;
  const maxY1 = 12;

  const round2 = (v: number) => Math.round(v * 100) / 100;
  const mapX1 = (hr: number) => round2(padL + (hr / maxX1) * plotW1);
  const mapY1 = (hr: number) => round2(padT + plotH1 - (hr / maxY1) * plotH1);

  const linearPath = `M ${mapX1(0)} ${mapY1(0)} L ${mapX1(12)} ${mapY1(12)}`;

  const effectivePoints: string[] = [];
  const sleepAdjustedPoints: string[] = [];
  for (let hr = 0; hr <= 12; hr += 0.5) {
    const eff = calculateEffectiveDailyHours(hr);
    effectivePoints.push(`${mapX1(hr).toFixed(2)},${mapY1(eff).toFixed(2)}`);
    sleepAdjustedPoints.push(
      `${mapX1(hr).toFixed(2)},${mapY1(eff * report.sleepFactor).toFixed(2)}`
    );
  }

  const userRawClamped = Math.min(12, Math.max(0, dailyRawHours));
  const userEffSleep = Math.min(12, report.effectiveDailyHours * report.sleepFactor);

  // Chart 2: Spacing ridge ratio vs days until exam (Cepeda 2008)
  const daySamples = [7, 14, 30, 60, 90, 180, 270, 365];
  const w2 = 380;
  const h2 = 190;
  const plotW2 = w2 - padL - padR;
  const plotH2 = h2 - padT - padB;
  const minLog = Math.log10(7);
  const maxLog = Math.log10(365);

  const mapX2 = (d: number) => {
    const clamped = Math.min(365, Math.max(7, d));
    return round2(padL + ((Math.log10(clamped) - minLog) / (maxLog - minLog)) * plotW2);
  };
  const mapY2 = (ratioPct: number) => round2(padT + plotH2 - (ratioPct / 35) * plotH2);

  const ridgePath = daySamples
    .map((d) => {
      const sp = calculateOptimalSpacing(d);
      return `${mapX2(d).toFixed(1)},${mapY2(sp.optimalGapRatio * 100).toFixed(1)}`;
    })
    .join(' ');

  const currentRatioPct = report.spacing.optimalGapRatio * 100;

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
      {/* Chart 1: Diminishing Returns */}
      <figure className="rounded-lg border border-[#e4e7ec] bg-white p-5">
        <figcaption className="mb-3">
          <div className="text-sm font-semibold text-[#111827]">
            Azalan Verim Eğrisi
          </div>
          <p className="mt-0.5 text-xs text-[#6b7280]">
            Ham saat ile derin odak ve uyku sonrası etkin saat karşılaştırması (Plant &amp; Ericsson, 2005; Rasch &amp; Born, 2013)
          </p>
        </figcaption>

        <svg
          viewBox={`0 0 ${w1} ${h1}`}
          className="h-auto w-full"
          role="img"
          aria-label={`Günlük ${dailyRawHours} ham saat için uyku düzeltmeli etkin çalışma süresi ${userEffSleep.toFixed(1)} saat`}
        >
          {/* Grid lines */}
          {[0, 4, 8, 12].map((val) => (
            <g key={val}>
              <line
                x1={padL}
                y1={mapY1(val)}
                x2={w1 - padR}
                y2={mapY1(val)}
                stroke="#f1f5f9"
                strokeWidth="1"
              />
              <text
                x={padL - 8}
                y={mapY1(val) + 3.5}
                textAnchor="end"
                className="fill-[#6b7280] font-mono text-[10px]"
              >
                {val}s
              </text>
              <text
                x={mapX1(val)}
                y={h1 - 12}
                textAnchor="middle"
                className="fill-[#6b7280] font-mono text-[10px]"
              >
                {val}s
              </text>
            </g>
          ))}

          {/* Reference 4h deliberate practice line */}
          <line
            x1={mapX1(4)}
            y1={padT}
            x2={mapX1(4)}
            y2={padT + plotH1}
            stroke="#cbd5e1"
            strokeDasharray="3 3"
          />
          <text
            x={mapX1(4) + 4}
            y={padT + 10}
            className="fill-[#64748b] text-[9px]"
          >
            ~4s yüksek verim
          </text>

          {/* Linear naive line */}
          <path
            d={linearPath}
            fill="none"
            stroke="#cbd5e1"
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />

          {/* Pure diminishing return curve */}
          <polyline
            fill="none"
            stroke="#64748b"
            strokeWidth="1.75"
            points={effectivePoints.join(' ')}
          />

          {/* Sleep-adjusted curve */}
          <polyline
            fill="none"
            stroke="#1e3a5f"
            strokeWidth="2.5"
            points={sleepAdjustedPoints.join(' ')}
          />

          {/* Active operating point */}
          <line
            x1={mapX1(userRawClamped)}
            y1={mapY1(userEffSleep)}
            x2={mapX1(userRawClamped)}
            y2={padT + plotH1}
            stroke="#1e3a5f"
            strokeOpacity="0.25"
            strokeDasharray="2 2"
          />
          <circle
            cx={mapX1(userRawClamped)}
            cy={mapY1(userEffSleep)}
            r="5"
            fill="#1e3a5f"
            stroke="#ffffff"
            strokeWidth="2"
          />
        </svg>

        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#4b5563]">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-0.5 w-3 bg-[#1e3a5f]" />
            Etkin ({sleepHours.toFixed(1)}s uyku)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-0.5 w-3 bg-[#64748b]" />
            İdeal uykuyla
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-0 w-3 border-t border-dashed border-[#94a3b8]" />
            Eski doğrusal varsayım
          </span>
        </div>
      </figure>

      {/* Chart 2: Cepeda (2008) Temporal Ridgeline */}
      <figure className="rounded-lg border border-[#e4e7ec] bg-white p-5">
        <figcaption className="mb-3">
          <div className="text-sm font-semibold text-[#111827]">
            Optimal Tekrar Aralığı (ISI Oranı)
          </div>
          <p className="mt-0.5 text-xs text-[#6b7280]">
            Sınava kalan güne göre ilk tekrarın ideal gecikme yüzdesi (Cepeda et al., 2008)
          </p>
        </figcaption>

        <svg
          viewBox={`0 0 ${w2} ${h2}`}
          className="h-auto w-full"
          role="img"
          aria-label={`Sınava ${daysUntilExam} gün kala önerilen ilk tekrar aralığı ${report.spacing.optimalIntervalDays} gün`}
        >
          {[0, 10, 20, 30].map((pct) => (
            <g key={pct}>
              <line
                x1={padL}
                y1={mapY2(pct)}
                x2={w2 - padR}
                y2={mapY2(pct)}
                stroke="#f1f5f9"
                strokeWidth="1"
              />
              <text
                x={padL - 8}
                y={mapY2(pct) + 3.5}
                textAnchor="end"
                className="fill-[#6b7280] font-mono text-[10px]"
              >
                %{pct}
              </text>
            </g>
          ))}

          {[7, 30, 90, 180, 365].map((d) => (
            <text
              key={d}
              x={mapX2(d)}
              y={h2 - 12}
              textAnchor="middle"
              className="fill-[#6b7280] font-mono text-[10px]"
            >
              {d}g
            </text>
          ))}

          <polyline
            fill="none"
            stroke="#1e3a5f"
            strokeWidth="2.5"
            points={ridgePath}
          />

          <line
            x1={mapX2(daysUntilExam)}
            y1={mapY2(currentRatioPct)}
            x2={mapX2(daysUntilExam)}
            y2={padT + plotH2}
            stroke="#1e3a5f"
            strokeOpacity="0.25"
            strokeDasharray="2 2"
          />
          <circle
            cx={mapX2(daysUntilExam)}
            cy={mapY2(currentRatioPct)}
            r="5"
            fill="#1e3a5f"
            stroke="#ffffff"
            strokeWidth="2"
          />
        </svg>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#4b5563]">
          <span className="font-mono tabular-nums text-[#111827]">
            Seçili: {daysUntilExam} günde %{Math.round(currentRatioPct)} →{' '}
            {report.spacing.optimalIntervalDays} gün aralık
          </span>
          <span className="text-[#6b7280]">
            Tekrar döngüsü: {report.spacing.reviewMilestonesDays.join('. / ')}. gün
          </span>
        </div>
      </figure>
    </div>
  );
}
