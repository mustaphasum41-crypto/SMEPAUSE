"use client";

import { useMemo, useState } from "react";

import { HistoryIcon, RefreshIcon } from "@/components/icons";
import { BREAK_TYPES, type BreakDto } from "@/lib/config";
import { dayLabel, formatDuration, formatTime, ordinal } from "@/lib/format";

type Filter = "all" | "active" | "completed";

export default function HistoryTable({
  breaks,
  dayKey,
  onRefresh,
}: {
  breaks: BreakDto[];
  dayKey: string;
  onRefresh: () => void;
}) {
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");

  const activeCount = breaks.filter((b) => b.status === "active").length;
  const completedCount = breaks.length - activeCount;

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return breaks.filter((b) => {
      if (filter === "active" && b.status !== "active") return false;
      if (filter === "completed" && b.status !== "completed") return false;
      if (!q) return true;
      return (
        b.smeName.toLowerCase().includes(q) ||
        BREAK_TYPES[b.breakType].label.toLowerCase().includes(q) ||
        `${b.floor}`.includes(q)
      );
    });
  }, [breaks, filter, query]);

  const tabs: { key: Filter; label: string; count: number }[] = [
    { key: "all", label: "All", count: breaks.length },
    { key: "active", label: "Active", count: activeCount },
    { key: "completed", label: "Completed", count: completedCount },
  ];

  return (
    <section className="animate-rise rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-2xl bg-slate-100 text-slate-700">
            <HistoryIcon className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Break history</h2>
            <p className="text-sm text-slate-500">
              {dayLabel(dayKey)} · clears automatically every day at 07:00
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name…"
            className="w-36 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15 sm:w-48"
          />
          <button
            type="button"
            onClick={onRefresh}
            className="rounded-xl border border-slate-300 bg-white p-2 text-slate-600 transition hover:border-slate-400 hover:text-slate-900"
            aria-label="Refresh data"
            title="Refresh"
          >
            <RefreshIcon className="h-4 w-4" />
          </button>
        </div>
      </header>

      <div className="mt-5 flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilter(tab.key)}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
              filter === tab.key
                ? "bg-slate-900 text-white shadow-sm"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            {tab.label}
            <span className="tabular ml-1.5 opacity-70">{tab.count}</span>
          </button>
        ))}
      </div>

      <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[46rem] border-collapse text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th scope="col" className="px-4 py-3 font-semibold">SME</th>
                <th scope="col" className="px-4 py-3 font-semibold">Break type</th>
                <th scope="col" className="px-4 py-3 font-semibold">Floor</th>
                <th scope="col" className="px-4 py-3 font-semibold">Start</th>
                <th scope="col" className="px-4 py-3 font-semibold">End / Duration</th>
                <th scope="col" className="px-4 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                    {breaks.length === 0
                      ? "No breaks logged yet today. The first request will show up here."
                      : "No records match this filter."}
                  </td>
                </tr>
              ) : (
                rows.map((b) => (
                  <tr key={b.id} className="transition hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{b.smeName}</p>
                      {b.requestedByName && b.requestedByName !== b.smeName ? (
                        <p className="text-xs text-slate-500">booked by {b.requestedByName}</p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                          b.breakType === "lunch"
                            ? "bg-indigo-50 text-indigo-700"
                            : "bg-sky-50 text-sky-700"
                        }`}
                      >
                        {BREAK_TYPES[b.breakType].label}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{ordinal(b.floor)} Floor</td>
                    <td className="tabular px-4 py-3 text-slate-700">{formatTime(b.startedAt)}</td>
                    <td className="tabular px-4 py-3 text-slate-700">
                      {b.endedAt ? formatTime(b.endedAt) : "—"}
                      <span className="ml-2 text-xs text-slate-500">
                        {b.durationMinutes != null ? formatDuration(b.durationMinutes) : `of ${formatDuration(b.plannedMinutes)}`}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${
                          b.status === "active"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {b.status === "active" ? (
                          <span className="relative flex h-1.5 w-1.5">
                            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
                            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-600" />
                          </span>
                        ) : null}
                        {b.status === "active" ? "Active" : "Completed"}
                      </span>
                      {b.forced ? (
                        <span className="ml-2 rounded-full bg-amber-100 px-2 py-1 text-[11px] font-semibold text-amber-800">
                          Admin ended
                        </span>
                      ) : null}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
