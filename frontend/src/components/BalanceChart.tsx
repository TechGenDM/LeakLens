"use client";

import React, { useMemo } from "react";
import { ForecastPoint } from "@/types/audit";
import { money } from "@/lib/describe";

interface BalanceChartProps {
  forecast: ForecastPoint[];
  monthlySaving: number;
  pickedCount: number;
  open: boolean;
  onToggle: () => void;
}

const W = 1000;
const H = 240;
const PAD_L = 56;
const PAD_R = 16;
const PAD_T = 16;
const PAD_B = 28;

/**
 * The 90-day balance forecast in plain words. Collapsed by default and opened
 * the first time the user picks something to cancel, so they see the effect.
 */
export const BalanceChart: React.FC<BalanceChartProps> = ({ forecast, monthlySaving, pickedCount, open, onToggle }) => {
  const pts = useMemo(() => {
    if (!forecast.length) return [];
    const start = forecast[0].p50;
    const day0 = { day: 0, p10: start, p50: start, p90: start, saved: start };
    return [
      day0,
      ...forecast.map((p) => ({
        day: p.day_offset,
        p10: p.p10,
        p50: p.p50,
        p90: p.p90,
        saved: p.p50 + monthlySaving * (p.day_offset / 30),
      })),
    ];
  }, [forecast, monthlySaving]);

  const geo = useMemo(() => {
    if (!pts.length) return null;
    let min = Infinity;
    let max = -Infinity;
    pts.forEach((p) => {
      min = Math.min(min, p.p10, p.p50);
      max = Math.max(max, p.p90, p.saved);
    });
    const span = Math.max(500, max - min);
    const lo = min - span * 0.05;
    const hi = max + span * 0.05;
    const lastDay = pts[pts.length - 1].day || 90;
    const x = (d: number) => PAD_L + (d / lastDay) * (W - PAD_L - PAD_R);
    const y = (v: number) => PAD_T + (1 - (v - lo) / (hi - lo)) * (H - PAD_T - PAD_B);
    const line = (key: "p50" | "saved") => pts.map((p, i) => `${i ? "L" : "M"}${x(p.day).toFixed(1)},${y(p[key]).toFixed(1)}`).join(" ");
    const band =
      pts.map((p, i) => `${i ? "L" : "M"}${x(p.day).toFixed(1)},${y(p.p90).toFixed(1)}`).join(" ") +
      " " +
      [...pts].reverse().map((p) => `L${x(p.day).toFixed(1)},${y(p.p10).toFixed(1)}`).join(" ") +
      " Z";
    const ticks = [0, 1, 2, 3].map((i) => lo + ((hi - lo) * i) / 3);
    return { x, y, base: line("p50"), saved: line("saved"), band, ticks, lastDay };
  }, [pts]);

  const end = pts[pts.length - 1];

  return (
    <section className="bg-[#FDFCF9] border border-t-0 border-[#DFDBD0]">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="w-full flex items-center justify-between gap-3 px-4 sm:px-6 py-4 min-h-[56px] text-left cursor-pointer"
      >
        <span className="flex flex-col gap-0.5">
          <span className="text-base font-bold text-[#111315]">Your balance over the next 90 days</span>
          <span className="text-[13px] text-[#5A5D64]">
            {pickedCount === 0
              ? "See how your money changes if you cancel things."
              : `Updated with the ${pickedCount} charge${pickedCount === 1 ? "" : "s"} you picked.`}
          </span>
        </span>
        <span className="text-[13px] font-semibold text-[#0D6E52] shrink-0">{open ? "Hide" : "Show chart"}</span>
      </button>

      {open && geo && end && (
        <div className="px-4 sm:px-6 pb-6 flex flex-col gap-3">
          <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-[13px] text-[#5A5D64]">
            <span className="flex items-center gap-2">
              <span className="w-[18px] border-t-2 border-dashed border-[#C93B2B]" aria-hidden="true" />
              If you change nothing
            </span>
            <span className="flex items-center gap-2">
              <span className="w-[18px] border-t-[3px] border-[#0D6E52]" aria-hidden="true" />
              If you cancel what you picked
            </span>
            <span className="flex items-center gap-2">
              <span className="w-3.5 h-2.5 bg-[#E9E5DA]" aria-hidden="true" />
              Likely range
            </span>
          </div>
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="w-full h-auto"
            role="img"
            aria-label={`Forecast balance in 90 days: about ${money(end.saved)} if you cancel what you picked, ${money(end.p50)} if you change nothing.`}
          >
            {geo.ticks.map((t) => (
              <g key={t}>
                <line x1={PAD_L} x2={W - PAD_R} y1={geo.y(t)} y2={geo.y(t)} stroke="#DFDBD0" strokeDasharray="2 4" />
                <text x={PAD_L - 8} y={geo.y(t) + 4} textAnchor="end" className="fill-[#5A5D64] font-mono text-[12px]">
                  ${(t / 1000).toFixed(1)}k
                </text>
              </g>
            ))}
            {[0, 30, 60, 90].map((d) => (
              <text
                key={d}
                x={geo.x(Math.min(d, geo.lastDay))}
                y={H - 6}
                textAnchor={d === 0 ? "start" : d === 90 ? "end" : "middle"}
                className="fill-[#5A5D64] font-mono text-[12px]"
              >
                {d === 0 ? "Today" : `Day ${d}`}
              </text>
            ))}
            <path d={geo.band} fill="#E9E5DA" />
            <path d={geo.base} fill="none" stroke="#C93B2B" strokeWidth={2} strokeDasharray="6 5" />
            <path d={geo.saved} fill="none" stroke="#0D6E52" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <p className="text-sm text-[#2C2F33]">
            {pickedCount === 0 ? (
              <>
                In 90 days you&apos;d have about <b className="font-mono">{money(end.p50)}</b>. Pick charges to cancel to see the
                difference.
              </>
            ) : (
              <>
                In 90 days you&apos;d have about <b className="font-mono">{money(end.saved)}</b> instead of{" "}
                <b className="font-mono">{money(end.p50)}</b>.
              </>
            )}
          </p>
        </div>
      )}
    </section>
  );
};
