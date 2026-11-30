"use client";

import { useEffect, useRef } from "react";

import { ClockIcon, StopIcon } from "@/components/icons";
import { BREAK_TYPES, type BreakDto } from "@/lib/config";
import { formatCountdown, formatDuration, formatTime } from "@/lib/format";

export default function ActiveBreakCard({
  breakItem,
  now,
  busy,
  onEnd,
  onExpire,
}: {
  breakItem: BreakDto | null;
  now: number;
  busy: boolean;
  onEnd: () => void;
  onExpire: () => void;
}) {
  const handledRef = useRef<number | null>(null);

  const remaining = breakItem ? breakItem.endsAt - now : 0;
  const expired = Boolean(breakItem) && remaining <= 0;

  useEffect(() => {
    if (!breakItem) return;
    if (remaining <= 0 && handledRef.current !== breakItem.id) {
      handledRef.current = breakItem.id;
      onExpire();
    }
  }, [breakItem, remaining, onExpire]);

  if (!breakItem) {
    return (
      <section className="animate-rise flex flex-col rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <header className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-2xl bg-slate-100 text-slate-500">
            <ClockIcon className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Your live break</h2>
            <p className="text-sm text-slate-500">Timer appears here once a break starts.</p>
          </div>
        </header>

        <div className="mt-6 flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 px-6 py-10 text-center">
          <span className="tabular text-4xl font-semibold tracking-tight text-slate-300">00:00</span>
          <p className="mt-3 text-sm text-slate-500">
            No active break for the selected SME.
          </p>
        </div>

        <ul className="mt-5 space-y-2 text-sm text-slate-600">
          <li className="flex items-start gap-2">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
            Short break: up to 20 minutes
          </li>
          <li className="flex items-start gap-2">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />
            Lunch break: up to 1 hour 10 minutes
          </li>
          <li className="flex items-start gap-2">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
            Return early to release the floor spot for a colleague
          </li>
        </ul>
      </section>
    );
  }

  const plannedMs = breakItem.plannedMinutes * 60_000;
  const pct = Math.min(1, Math.max(0, remaining / plannedMs));
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const low = remaining <= 3 * 60_000;
  const ringColor = expired ? "text-slate-300" : low ? "text-rose-500" : "text-emerald-500";
  const timeColor = expired ? "text-slate-400" : low ? "text-rose-600" : "text-slate-900";

  return (
    <section className="animate-rise rounded-3xl border border-emerald-200 bg-white p-6 shadow-sm">
      <header className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="relative grid h-10 w-10 place-items-center rounded-2xl bg-emerald-50 text-emerald-600">
            <ClockIcon className="h-5 w-5" />
            <span className="absolute -right-0.5 -top-0.5 flex h-3 w-3">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-3 w-3 rounded-full bg-emerald-500" />
            </span>
          </span>
          <div>
            <h2 className="text-lg font-semibold text-slate-900">On break now</h2>
            <p className="text-sm text-slate-500">
              {breakItem.smeName} · {ordinal(breakItem.floor)} Floor
            </p>
          </div>
        </div>
        <span className="rounded-full bg-emerald-600 px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-white">
          Active
        </span>
      </header>

      <div className="mt-5 flex items-center gap-5 sm:gap-6">
        <div className="relative shrink-0">
          <svg viewBox="0 0 120 120" className="h-32 w-32 -rotate-90 sm:h-36 sm:w-36">
            <circle cx="60" cy="60" r={radius} className="stroke-slate-100" strokeWidth="10" fill="none" />
            <circle
              cx="60"
              cy="60"
              r={radius}
              className={`stroke-current transition-[stroke-dashoffset] duration-1000 ease-linear ${ringColor}`}
              strokeWidth="10"
              strokeLinecap="round"
              fill="none"
              strokeDasharray={circumference}
              strokeDashoffset={circumference * (1 - pct)}
            />
          </svg>
          <div className="absolute inset-0 grid place-items-center">
            <span className={`tabular text-2xl font-semibold sm:text-3xl ${timeColor}`}>
              {formatCountdown(remaining)}
            </span>
          </div>
        </div>

        <dl className="min-w-0 flex-1 space-y-2 text-sm">
          <div className="flex items-center justify-between gap-3">
            <dt className="text-slate-500">Break type</dt>
            <dd className="truncate font-semibold text-slate-900">
              {BREAK_TYPES[breakItem.breakType].label}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-slate-500">Started</dt>
            <dd className="tabular font-semibold text-slate-900">{formatTime(breakItem.startedAt)}</dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-slate-500">Due back</dt>
            <dd className="tabular font-semibold text-slate-900">{formatTime(breakItem.endsAt)}</dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-slate-500">Allowed</dt>
            <dd className="font-semibold text-slate-900">
              {formatDuration(breakItem.plannedMinutes)}
            </dd>
          </div>
          {breakItem.requestedByName && breakItem.requestedByName !== breakItem.smeName ? (
            <div className="flex items-center justify-between gap-3">
              <dt className="text-slate-500">Booked by</dt>
              <dd className="truncate font-semibold text-slate-900">{breakItem.requestedByName}</dd>
            </div>
          ) : null}
        </dl>
      </div>

      {low && !expired ? (
        <p className="animate-pulse-soft mt-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-medium text-rose-700">
          Less than 3 minutes left — please head back to your desk.
        </p>
      ) : null}

      <button
        type="button"
        onClick={onEnd}
        disabled={busy}
        className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 px-5 py-4 text-base font-semibold text-white shadow-lg shadow-slate-900/20 transition hover:bg-slate-800 focus:outline-none focus:ring-4 focus:ring-slate-900/20 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
      >
        <StopIcon className="h-5 w-5" />
        {busy ? "Returning…" : "Return / End break early"}
      </button>
    </section>
  );
}

function ordinal(n: number): string {
  return `${n}${["th", "st", "nd", "rd"][n % 100 > 10 && n % 100 < 14 ? 0 : Math.min(n % 10, 3)] ?? "th"}`;
}
