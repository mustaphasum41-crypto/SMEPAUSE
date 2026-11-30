"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import ActiveBreakCard from "@/components/ActiveBreakCard";
import AdminPanel from "@/components/AdminPanel";
import FloorStrip from "@/components/FloorStrip";
import HistoryTable from "@/components/HistoryTable";
import LoginModal from "@/components/LoginModal";
import RequestPanel from "@/components/RequestPanel";
import Toasts, { type ToastItem, type ToastKind } from "@/components/Toasts";
import { CupIcon, ShieldIcon } from "@/components/icons";
import {
  BREAK_TYPES,
  FLOOR_CAPACITY,
  type BreakDto,
  type BreakType,
  type Floor,
  type SmeDto,
  type StateDto,
} from "@/lib/config";
import { formatClock, ordinal } from "@/lib/format";

const POLL_MS = 5000;

interface ApiEnvelope<T> {
  ok: boolean;
  data?: T;
  error?: string;
  code?: string;
}

export default function BreakApp() {
  const [state, setState] = useState<StateDto | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [offset, setOffset] = useState(0);
  const [clock, setClock] = useState(() => Date.now());

  const [actorId, setActorId] = useState<number | null>(null);
  const [targetId, setTargetId] = useState<number | null>(null);
  const [breakType, setBreakType] = useState<BreakType>("short");
  const [floor, setFloor] = useState<Floor>(3);

  const [busy, setBusy] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [loginOpen, setLoginOpen] = useState(false);

  const toastSeq = useRef(0);
  const adminRef = useRef<HTMLDivElement | null>(null);
  const wasAdmin = useRef(false);

  const now = clock + offset;
  const admin = state?.admin ?? false;

  const notify = useCallback((kind: ToastKind, title: string, message?: string) => {
    const id = ++toastSeq.current;
    setToasts((prev) => [...prev.slice(-2), { id, kind, title, message }]);
    window.setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 6500);
  }, []);

  const applyState = useCallback((data: StateDto) => {
    setState(data);
    setOffset(data.serverTime - Date.now());
    setLoadError(null);
  }, []);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/state", { cache: "no-store" });
      const json = (await res.json()) as ApiEnvelope<StateDto>;
      if (!res.ok || !json.ok || !json.data) {
        throw new Error(json.error ?? "Request failed");
      }
      applyState(json.data);
    } catch {
      setLoadError("Connection lost — retrying…");
    }
  }, [applyState]);

  // Initial load + live polling (keeps capacity and timers in sync everywhere).
  useEffect(() => {
    const tick = () => {
      void refresh();
    };
    const first = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, POLL_MS);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
    };
  }, [refresh]);

  useEffect(() => {
    const id = window.setInterval(() => setClock(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Bring the admin console into view as soon as a session is unlocked.
  useEffect(() => {
    if (admin && !wasAdmin.current) {
      adminRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    wasAdmin.current = admin;
  }, [admin]);

  const smeIds = useMemo(() => new Set(state?.smes.map((s) => s.id) ?? []), [state]);

  // Derived selection — stays valid even if an admin removes a selected SME.
  const effActorId = actorId !== null && smeIds.has(actorId) ? actorId : null;
  const effTargetId = targetId !== null && smeIds.has(targetId) ? targetId : effActorId;

  const activeBreaks = useMemo(
    () => (state ? state.breaks.filter((b) => b.status === "active" && b.endsAt > now) : []),
    [state, now],
  );

  const floorCounts = useMemo(() => {
    const counts: Record<number, number> = { 3: 0, 4: 0 };
    for (const b of activeBreaks) counts[b.floor] = (counts[b.floor] ?? 0) + 1;
    return counts;
  }, [activeBreaks]);

  const trackedBreak = useMemo<BreakDto | null>(() => {
    if (activeBreaks.length === 0) return null;
    return (
      activeBreaks.find((b) => b.smeId === effTargetId) ??
      activeBreaks.find((b) => b.smeId === effActorId || b.requestedById === effActorId) ??
      null
    );
  }, [activeBreaks, effTargetId, effActorId]);

  const selectedBusy = Boolean(
    effTargetId &&
      activeBreaks.some((b) => b.smeId === effTargetId || b.requestedById === effTargetId),
  );

  const handleActorChange = (id: number | null) => {
    setActorId(id);
    setTargetId(id);
  };

  async function post<T>(url: string, body: unknown): Promise<ApiEnvelope<T>> {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    return (await res.json()) as ApiEnvelope<T>;
  }

  async function startBreak() {
    if (!effTargetId) {
      notify("warning", "Select a name first", "Choose who the break is for before starting.");
      return;
    }
    setBusy(true);
    try {
      const json = await post<{ state: StateDto }>("/api/breaks", {
        smeId: effTargetId,
        breakType,
        floor,
        requestedById: effActorId ?? effTargetId,
      });
      if (!json.ok || !json.data) {
        const full = json.code === "FLOOR_FULL";
        notify(full ? "error" : "warning", full ? "Floor at full capacity" : "Break not started", json.error);
        return;
      }
      applyState(json.data.state);
      const started = json.data.state.breaks[0];
      notify(
        "success",
        `${BREAK_TYPES[breakType].label} started`,
        `${started?.smeName ?? "Break"} is away on the ${ordinal(floor)} floor · max ${BREAK_TYPES[breakType].minutes} min.`,
      );
    } catch {
      notify("error", "Network error", "Could not reach the server. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function endBreak(b: BreakDto, force = false) {
    setBusyId(b.id);
    try {
      const json = await post<{ state: StateDto }>("/api/breaks/end", {
        breakId: b.id,
        actorSmeId: force ? undefined : (effActorId ?? effTargetId ?? undefined),
        force,
      });
      if (!json.ok || !json.data) {
        notify("error", "Could not end the break", json.error);
        return;
      }
      applyState(json.data.state);
      notify(
        "success",
        force ? `Break ended for ${b.smeName}` : `Welcome back, ${b.smeName}`,
        `The ${ordinal(b.floor)} floor spot has been released.`,
      );
    } catch {
      notify("error", "Network error", "Could not reach the server. Please try again.");
    } finally {
      setBusyId(null);
    }
  }

  async function addSme(name: string) {
    setBusy(true);
    try {
      const json = await post<{ state: StateDto }>("/api/smes", { name });
      if (!json.ok || !json.data) {
        notify("error", "Could not add SME", json.error);
        return;
      }
      applyState(json.data.state);
      notify("success", `${name.trim()} added to the roster`, "They can now be selected for breaks.");
    } catch {
      notify("error", "Network error", "Could not reach the server. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function removeSme(sme: SmeDto) {
    const ok = window.confirm(
      `Remove ${sme.name} from the roster? Their active break (if any) will be ended.`,
    );
    if (!ok) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/smes/${sme.id}`, { method: "DELETE" });
      const json = (await res.json()) as ApiEnvelope<{ state: StateDto }>;
      if (!json.ok || !json.data) {
        notify("error", "Could not remove SME", json.error);
        return;
      }
      applyState(json.data.state);
      notify("success", `${sme.name} removed`, "The roster dropdown has been updated.");
    } catch {
      notify("error", "Network error", "Could not reach the server. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function resetHistory() {
    setBusy(true);
    try {
      const json = await post<{ state: StateDto }>("/api/admin/reset", {});
      if (!json.ok || !json.data) {
        notify("error", "Could not reset history", json.error);
        return;
      }
      applyState(json.data.state);
      notify("info", "Today's history cleared", "Both floors are back to 0/4.");
    } catch {
      notify("error", "Network error", "Could not reach the server. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    try {
      await post("/api/auth/logout", {});
    } finally {
      setState((prev) => (prev ? { ...prev, admin: false } : prev));
      notify("info", "Signed out", "Admin controls are locked again.");
    }
  }

  if (!state) {
    return (
      <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-4 px-4 py-10">
        <div className="skeleton h-16 rounded-3xl" />
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="skeleton h-52 rounded-3xl" />
          <div className="skeleton h-52 rounded-3xl" />
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="skeleton h-80 rounded-3xl" />
          <div className="skeleton h-80 rounded-3xl" />
        </div>
        <div className="skeleton h-64 rounded-3xl" />
        {loadError ? (
          <p className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800">
            {loadError}
          </p>
        ) : null}
      </div>
    );
  }

  const totalToday = state.breaks.length;
  const completedToday = state.breaks.filter((b) => b.status === "completed").length;

  return (
    <div className="min-h-screen pb-16">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-slate-900/95 text-white shadow-lg shadow-slate-900/10 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-2xl bg-indigo-500 text-white shadow-lg shadow-indigo-900/40">
              <CupIcon className="h-6 w-6" />
            </span>
            <div>
              <h1 className="text-base font-semibold leading-tight sm:text-lg">BreakDesk</h1>
              <p className="text-xs text-slate-400 sm:text-sm">SME break manager · 3rd &amp; 4th floor</p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden text-right sm:block">
              <p className="tabular text-base font-semibold leading-tight">{formatClock(now)}</p>
              <p className="text-xs text-slate-400">History resets daily at 07:00</p>
            </div>
            {admin ? (
              <>
                <span className="flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-emerald-300 ring-1 ring-emerald-400/30">
                  <ShieldIcon className="h-4 w-4" />
                  Admin
                </span>
                <button
                  type="button"
                  onClick={logout}
                  className="rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm font-semibold text-slate-200 transition hover:bg-white/10"
                >
                  Sign out
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setLoginOpen(true)}
                className="flex items-center gap-2 rounded-xl bg-white px-3.5 py-2 text-sm font-semibold text-slate-900 shadow-sm transition hover:bg-slate-200"
              >
                <ShieldIcon className="h-4 w-4" />
                Admin login
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl space-y-6 px-4 pt-6 sm:px-6">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat label="On break now" value={`${activeBreaks.length}`} tone="indigo" />
          <Stat
            label="3rd floor"
            value={`${floorCounts[3]}/${FLOOR_CAPACITY}`}
            tone={floorCounts[3] >= FLOOR_CAPACITY ? "rose" : "emerald"}
          />
          <Stat
            label="4th floor"
            value={`${floorCounts[4]}/${FLOOR_CAPACITY}`}
            tone={floorCounts[4] >= FLOOR_CAPACITY ? "rose" : "emerald"}
          />
          <Stat
            label="Breaks today"
            value={`${totalToday}`}
            hint={`${completedToday} completed`}
            tone="slate"
          />
        </div>

        {loadError ? (
          <p className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800">
            {loadError}
          </p>
        ) : null}

        <FloorStrip
          activeBreaks={activeBreaks}
          now={now}
          admin={admin}
          busyId={busyId}
          onForceEnd={(b) => endBreak(b, true)}
        />

        <div className="grid gap-6 lg:grid-cols-[1.05fr_.95fr]">
          <RequestPanel
            smes={state.smes}
            actorId={effActorId}
            targetId={effTargetId}
            breakType={breakType}
            floor={floor}
            floorCounts={floorCounts}
            disabled={selectedBusy}
            busy={busy}
            onActorChange={handleActorChange}
            onTargetChange={setTargetId}
            onTypeChange={setBreakType}
            onFloorChange={setFloor}
            onSubmit={startBreak}
          />
          <ActiveBreakCard
            breakItem={trackedBreak}
            now={now}
            busy={busyId === trackedBreak?.id}
            onEnd={() => {
              if (trackedBreak) void endBreak(trackedBreak);
            }}
            onExpire={refresh}
          />
        </div>

        <HistoryTable breaks={state.breaks} dayKey={state.dayKey} onRefresh={refresh} />

        {admin ? (
          <div ref={adminRef} className="scroll-mt-24">
            <AdminPanel
              smes={state.smes}
              activeBreaks={activeBreaks}
              dayKey={state.dayKey}
              busy={busy}
              onAdd={addSme}
              onRemove={removeSme}
              onReset={resetHistory}
              onLogout={logout}
            />
          </div>
        ) : null}

        <footer className="pb-4 pt-2 text-center text-xs text-slate-500">
          Capacity is limited to {FLOOR_CAPACITY} active breaks per floor. Short break max 20 min ·
          Lunch max 1 hr 10 min. Data is stored server-side and cleared daily at 07:00.
        </footer>
      </main>

      <LoginModal
        key={loginOpen ? "open" : "closed"}
        open={loginOpen}
        onClose={() => setLoginOpen(false)}
        onSuccess={(message) => {
          setLoginOpen(false);
          void refresh();
          notify("success", "Admin signed in", message);
        }}
      />

      <Toasts
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  );
}

const TONES: Record<string, string> = {
  indigo: "border-indigo-200 bg-indigo-50/70 text-indigo-900",
  emerald: "border-emerald-200 bg-emerald-50/70 text-emerald-900",
  rose: "border-rose-200 bg-rose-50/70 text-rose-900",
  slate: "border-slate-200 bg-white text-slate-900",
};

function Stat({
  label,
  value,
  hint,
  tone,
}: {
  label: string;
  value: string;
  hint?: string;
  tone: keyof typeof TONES;
}) {
  return (
    <div className={`animate-rise rounded-2xl border px-4 py-3 shadow-sm ${TONES[tone]}`}>
      <p className="text-[11px] font-semibold uppercase tracking-wide opacity-70">{label}</p>
      <p className="tabular mt-0.5 text-xl font-semibold leading-tight">{value}</p>
      {hint ? <p className="text-[11px] opacity-70">{hint}</p> : null}
    </div>
  );
}
