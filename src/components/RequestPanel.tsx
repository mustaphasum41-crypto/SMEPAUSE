"use client";

import { ClockIcon, PlayIcon, UsersIcon } from "@/components/icons";
import {
  BREAK_TYPES,
  FLOOR_CAPACITY,
  FLOORS,
  type BreakType,
  type Floor,
  type SmeDto,
} from "@/lib/config";

export default function RequestPanel({
  smes,
  actorId,
  targetId,
  breakType,
  floor,
  floorCounts,
  disabled,
  busy,
  onActorChange,
  onTargetChange,
  onTypeChange,
  onFloorChange,
  onSubmit,
}: {
  smes: SmeDto[];
  actorId: number | null;
  targetId: number | null;
  breakType: BreakType;
  floor: Floor;
  floorCounts: Record<number, number>;
  disabled: boolean;
  busy: boolean;
  onActorChange: (id: number | null) => void;
  onTargetChange: (id: number | null) => void;
  onTypeChange: (t: BreakType) => void;
  onFloorChange: (f: Floor) => void;
  onSubmit: () => void;
}) {
  const actor = smes.find((s) => s.id === actorId) ?? null;
  const target = smes.find((s) => s.id === targetId) ?? null;
  const full = (floorCounts[floor] ?? 0) >= FLOOR_CAPACITY;
  const otherFloor = FLOORS.find((f) => f !== floor) as Floor;
  const otherFree = FLOOR_CAPACITY - (floorCounts[otherFloor] ?? 0);

  return (
    <section className="animate-rise rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <header className="flex items-center gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-2xl bg-indigo-50 text-indigo-600">
          <UsersIcon className="h-5 w-5" />
        </span>
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Request a break</h2>
          <p className="text-sm text-slate-500">Pick your name, the break type and a floor.</p>
        </div>
      </header>

      <div className="mt-5 space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="text-sm font-medium text-slate-700">Your name</span>
            <select
              value={actorId ?? ""}
              onChange={(e) => onActorChange(e.target.value ? Number(e.target.value) : null)}
              className="picker mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 pr-10 text-base text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15"
            >
              <option value="">Select your name…</option>
              {smes.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-sm font-medium text-slate-700">Break for</span>
            <select
              value={targetId ?? ""}
              onChange={(e) => onTargetChange(e.target.value ? Number(e.target.value) : null)}
              disabled={!actorId}
              className="picker mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 pr-10 text-base text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400"
            >
              {!actorId ? <option value="">Select your name first</option> : null}
              {actorId ? <option value={actorId}>Myself{actor ? ` (${actor.name})` : ""}</option> : null}
              {smes
                .filter((s) => s.id !== actorId)
                .map((s) => (
                  <option key={s.id} value={s.id}>
                    On behalf of {s.name}
                  </option>
                ))}
            </select>
          </label>
        </div>

        <fieldset>
          <legend className="text-sm font-medium text-slate-700">Break type</legend>
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            {(Object.keys(BREAK_TYPES) as BreakType[]).map((key) => {
              const cfg = BREAK_TYPES[key];
              const selected = breakType === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => onTypeChange(key)}
                  aria-pressed={selected}
                  className={`rounded-2xl border p-4 text-left transition ${
                    selected
                      ? "border-indigo-500 bg-indigo-50/70 ring-4 ring-indigo-500/10"
                      : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                  }`}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900">{cfg.label}</span>
                    <span
                      className={`h-4 w-4 shrink-0 rounded-full border-2 ${
                        selected ? "border-indigo-600 bg-indigo-600 shadow-[inset_0_0_0_2.5px_white]" : "border-slate-300"
                      }`}
                    />
                  </span>
                  <span className="mt-1 flex items-center gap-1.5 text-sm text-slate-500">
                    <ClockIcon className="h-4 w-4" />
                    {cfg.blurb}
                  </span>
                </button>
              );
            })}
          </div>
        </fieldset>

        <fieldset>
          <legend className="text-sm font-medium text-slate-700">Floor</legend>
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            {FLOORS.map((f) => {
              const used = floorCounts[f] ?? 0;
              const isFull = used >= FLOOR_CAPACITY;
              const selected = floor === f;
              return (
                <button
                  key={f}
                  type="button"
                  onClick={() => onFloorChange(f)}
                  aria-pressed={selected}
                  className={`rounded-2xl border p-4 text-left transition ${
                    selected
                      ? isFull
                        ? "border-rose-400 bg-rose-50 ring-4 ring-rose-500/10"
                        : "border-emerald-500 bg-emerald-50/70 ring-4 ring-emerald-500/10"
                      : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                  }`}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900">{ordinal(f)} Floor</span>
                    <span
                      className={`tabular rounded-full px-2.5 py-1 text-xs font-bold ${
                        isFull ? "bg-rose-600 text-white" : "bg-emerald-600 text-white"
                      }`}
                    >
                      {used}/{FLOOR_CAPACITY}
                    </span>
                  </span>
                  <span className="mt-1 block text-sm text-slate-500">
                    {isFull ? "Full — wait or pick another floor" : `${FLOOR_CAPACITY - used} spots free`}
                  </span>
                </button>
              );
            })}
          </div>
        </fieldset>

        {full ? (
          <p className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium leading-snug text-rose-700">
            This floor is currently at full capacity (4/4). Please wait until a colleague returns
            or select the other floor.
            {otherFree > 0 ? ` The ${ordinal(otherFloor)} floor currently has ${otherFree} free.` : ""}
          </p>
        ) : null}

        {disabled ? (
          <p className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium leading-snug text-amber-800">
            {target ? `${target.name} is already on break` : "This SME is already on break"}. Use
            the live timer panel to return and free the spot.
          </p>
        ) : null}

        <button
          type="button"
          onClick={onSubmit}
          disabled={!targetId || disabled || busy}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-5 py-4 text-base font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-500/25 active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none"
        >
          <PlayIcon className="h-5 w-5" />
          {busy
            ? "Starting…"
            : targetId
              ? `Start ${BREAK_TYPES[breakType].shortLabel.toLowerCase()} break for ${target?.name ?? "SME"}`
              : "Start break"}
        </button>
      </div>
    </section>
  );
}

function ordinal(n: number): string {
  return `${n}${["th", "st", "nd", "rd"][n % 100 > 10 && n % 100 < 14 ? 0 : Math.min(n % 10, 3)] ?? "th"}`;
}
