"use client";

import { useState } from "react";

import { LogoutIcon, PlusIcon, RefreshIcon, ShieldIcon, TrashIcon, UsersIcon } from "@/components/icons";
import type { BreakDto, SmeDto } from "@/lib/config";
import { dayLabel } from "@/lib/format";

export default function AdminPanel({
  smes,
  activeBreaks,
  dayKey,
  busy,
  onAdd,
  onRemove,
  onReset,
  onLogout,
}: {
  smes: SmeDto[];
  activeBreaks: BreakDto[];
  dayKey: string;
  busy: boolean;
  onAdd: (name: string) => Promise<void>;
  onRemove: (sme: SmeDto) => void;
  onReset: () => void;
  onLogout: () => void;
}) {
  const [name, setName] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);
  const onBreakIds = new Set(activeBreaks.map((b) => b.smeId));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    await onAdd(trimmed);
    setName("");
  }

  return (
    <section className="animate-rise rounded-3xl border border-slate-800 bg-slate-900 p-5 text-white shadow-xl sm:p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-2xl bg-indigo-500/20 text-indigo-300">
            <ShieldIcon className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-lg font-semibold">Admin control room</h2>
            <p className="text-sm text-slate-400">
              Manage the SME roster and today&apos;s break data for {dayLabel(dayKey)}.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm font-semibold text-slate-200 transition hover:bg-white/10"
        >
          <LogoutIcon className="h-4 w-4" />
          Sign out
        </button>
      </header>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.15fr_.85fr]">
        <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
          <div className="flex items-center gap-2">
            <UsersIcon className="h-5 w-5 text-indigo-300" />
            <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-300">
              SME roster ({smes.length})
            </h3>
          </div>

          <form onSubmit={submit} className="mt-4 flex gap-2">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="New SME full name"
              maxLength={120}
              className="min-w-0 flex-1 rounded-xl border border-white/15 bg-slate-950/60 px-4 py-3 text-base text-white outline-none transition placeholder:text-slate-500 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/20"
            />
            <button
              type="submit"
              disabled={busy || name.trim().length < 2}
              className="flex shrink-0 items-center gap-2 rounded-xl bg-indigo-500 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <PlusIcon className="h-4 w-4" />
              Add
            </button>
          </form>

          <ul className="mt-4 max-h-80 space-y-2 overflow-y-auto pr-1">
            {smes.length === 0 ? (
              <li className="rounded-xl border border-dashed border-white/15 px-4 py-6 text-center text-sm text-slate-400">
                The roster is empty — add your first SME above.
              </li>
            ) : (
              smes.map((sme) => (
                <li
                  key={sme.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-slate-950/40 px-3 py-2.5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-indigo-500/20 text-xs font-bold text-indigo-200">
                      {initials(sme.name)}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-white">{sme.name}</p>
                      <p className="text-xs text-slate-400">
                        {onBreakIds.has(sme.id) ? "Currently on break" : "Available"}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemove(sme)}
                    disabled={busy}
                    className="shrink-0 rounded-lg border border-white/10 p-2 text-slate-400 transition hover:border-rose-400/40 hover:bg-rose-500/10 hover:text-rose-300 disabled:opacity-50"
                    aria-label={`Remove ${sme.name}`}
                    title={`Remove ${sme.name}`}
                  >
                    <TrashIcon className="h-4 w-4" />
                  </button>
                </li>
              ))
            )}
          </ul>
        </div>

        <div className="space-y-6">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-300">
              Daily reset
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              Break history is wiped automatically every day at{" "}
              <span className="font-semibold text-white">07:00</span> so each shift starts clean.
              The SME roster is never cleared.
            </p>

            <div className="mt-4 rounded-xl border border-amber-400/30 bg-amber-400/10 p-3">
              <p className="text-sm font-medium text-amber-200">
                Need a fresh start now? Clear all of today&apos;s break records.
              </p>
              {confirmReset ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onReset();
                      setConfirmReset(false);
                    }}
                    className="rounded-lg bg-rose-500 px-3 py-2 text-sm font-semibold text-white transition hover:bg-rose-400"
                  >
                    Yes, clear history
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="rounded-lg border border-white/15 px-3 py-2 text-sm font-semibold text-slate-200 transition hover:bg-white/10"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="mt-3 flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm font-semibold text-white transition hover:bg-white/10"
                >
                  <RefreshIcon className="h-4 w-4" />
                  Clear today&apos;s history
                </button>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-300">
              Admin tools
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-300">
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                Use the stop button on the live floor cards above to force-end any break.
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-400" />
                Removing an SME releases their floor spot instantly.
              </li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}
