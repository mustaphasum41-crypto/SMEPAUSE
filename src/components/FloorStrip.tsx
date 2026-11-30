"use client";

import { BuildingIcon, StopIcon } from "@/components/icons";
import { BREAK_TYPES, FLOOR_CAPACITY, FLOORS, type BreakDto } from "@/lib/config";
import { formatCountdown } from "@/lib/format";

export default function FloorStrip({
  activeBreaks,
  now,
  admin,
  busyId,
  onForceEnd,
}: {
  activeBreaks: BreakDto[];
  now: number;
  admin: boolean;
  busyId: number | null;
  onForceEnd: (b: BreakDto) => void;
}) {
  return (
    <section aria-label="Live floor capacity" className="grid gap-4 sm:grid-cols-2">
      {FLOORS.map((floor) => {
        const onFloor = activeBreaks.filter((b) => b.floor === floor);
        const used = onFloor.length;
        const free = FLOOR_CAPACITY - used;
        const full = used >= FLOOR_CAPACITY;
        const tone = full
          ? { card: "border-rose-200 bg-rose-50/70", badge: "bg-rose-600 text-white", text: "text-rose-900" }
          : free <= 1
            ? { card: "border-amber-200 bg-amber-50/70", badge: "bg-amber-500 text-white", text: "text-amber-900" }
            : { card: "border-emerald-200 bg-emerald-50/60", badge: "bg-emerald-600 text-white", text: "text-emerald-900" };

        return (
          <article
            key={floor}
            className={`animate-rise rounded-3xl border ${tone.card} p-5 shadow-sm`}
          >
            <header className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span
                  className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl ${full ? "bg-rose-600 text-white" : "bg-white text-slate-800"} shadow-sm`}
                >
                  <BuildingIcon className="h-6 w-6" />
                </span>
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">{ordinal(floor)} Floor</h2>
                  <p className={`text-sm font-medium ${tone.text}`}>
                    {full ? "Full capacity" : `${free} ${free === 1 ? "spot" : "spots"} available`}
                  </p>
                </div>
              </div>
              <span
                className={`tabular rounded-full px-3 py-1.5 text-sm font-bold shadow-sm ${tone.badge}`}
              >
                {used}/{FLOOR_CAPACITY}
              </span>
            </header>

            <div className="mt-4 flex gap-2" aria-hidden="true">
              {Array.from({ length: FLOOR_CAPACITY }).map((_, i) => (
                <span
                  key={i}
                  className={`h-2.5 flex-1 rounded-full transition-all duration-500 ${
                    i < used ? (full ? "bg-rose-500" : "bg-emerald-500") : "bg-white/80 ring-1 ring-slate-200"
                  }`}
                />
              ))}
            </div>

            {full ? (
              <p className="mt-4 rounded-2xl border border-rose-200 bg-white/80 px-4 py-3 text-sm font-medium leading-snug text-rose-700">
                This floor is currently at full capacity (4/4). Please wait until a colleague
                returns or select the other floor.
              </p>
            ) : null}

            <ul className="mt-4 space-y-2">
              {onFloor.length === 0 ? (
                <li className="rounded-2xl border border-dashed border-slate-300 bg-white/60 px-4 py-3 text-sm text-slate-500">
                  Nobody is on break here right now.
                </li>
              ) : (
                onFloor.map((b) => (
                  <li
                    key={b.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-3 py-2.5 shadow-sm"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">{b.smeName}</p>
                      <p className="truncate text-xs text-slate-500">
                        {BREAK_TYPES[b.breakType].shortLabel}
                        {b.requestedByName && b.requestedByName !== b.smeName
                          ? ` · booked by ${b.requestedByName}`
                          : ""}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="tabular rounded-lg bg-slate-900 px-2.5 py-1 text-sm font-semibold text-white">
                        {formatCountdown(b.endsAt - now)}
                      </span>
                      {admin ? (
                        <button
                          type="button"
                          onClick={() => onForceEnd(b)}
                          disabled={busyId === b.id}
                          title="Force-end this break (admin)"
                          className="rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                        >
                          <StopIcon className="h-4 w-4" />
                        </button>
                      ) : null}
                    </div>
                  </li>
                ))
              )}
            </ul>
          </article>
        );
      })}
    </section>
  );
}

function ordinal(n: number): string {
  return `${n}${["th", "st", "nd", "rd"][n % 100 > 10 && n % 100 < 14 ? 0 : Math.min(n % 10, 3)] ?? "th"}`;
}
