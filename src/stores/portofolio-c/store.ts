"use client";
// Tiny external store for the portal demo. The whole PortalState lives in one
// immutable object persisted to localStorage; components subscribe with
// usePortal() (useSyncExternalStore) and derive what they need with useMemo.
// Server render gets `null`, so client components render a skeleton first.
import { useEffect, useState, useSyncExternalStore } from "react";
import { STATE_VERSION, seed } from "@/mocks/portofolio-c/seed";
import type { AuditAction, PortalState } from "@/types/portofolio-c";

const STORAGE_KEY = "portal-c:state";
/** Seeds older than this are regenerated so "live"/"upcoming" stay meaningful. */
const MAX_SEED_AGE_MS = 3 * 864e5;

let state: PortalState | null = null;
const listeners = new Set<() => void>();
let persistTimer: ReturnType<typeof setTimeout> | null = null;

function load(): PortalState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PortalState;
      const fresh = Date.now() - Date.parse(parsed.seededAt) < MAX_SEED_AGE_MS;
      if (parsed.version === STATE_VERSION && fresh) return parsed;
    }
  } catch {
    /* corrupt or unavailable storage — reseed */
  }
  return seed();
}

function persistSoon() {
  if (persistTimer) clearTimeout(persistTimer);
  persistTimer = setTimeout(() => {
    try {
      if (state) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* storage full / private mode — keep running in memory */
    }
  }, 250);
}

export function getState(): PortalState {
  if (!state) {
    state = load();
    persistSoon();
  }
  return state;
}

export function setState(next: PortalState) {
  state = next;
  persistSoon();
  listeners.forEach((l) => l());
}

/** Clone-mutate-commit. Recipes mutate the draft freely. */
export function update<T>(recipe: (draft: PortalState) => T): T {
  const draft = structuredClone(getState());
  const result = recipe(draft);
  setState(draft);
  return result;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key !== STORAGE_KEY || !e.newValue) return;
    try {
      state = JSON.parse(e.newValue) as PortalState;
      listeners.forEach((l) => l());
    } catch {
      /* ignore */
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

const getServerSnapshot = () => null;

/** Whole state, or null during SSR / before hydration. */
export function usePortal(): PortalState | null {
  return useSyncExternalStore(subscribe, getState, getServerSnapshot);
}

/** Wall clock that re-renders every `intervalMs`. */
export function useNow(intervalMs = 1000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);
  return now;
}

export function resetDemo() {
  setState(seed());
}

// --------------------------------------------------------- Draft helpers

let idSeq = 0;
export function newId(prefix: string): string {
  idSeq += 1;
  return `${prefix}-${Date.now().toString(36)}${idSeq.toString(36)}`;
}

export function sessionUser(draft: PortalState) {
  return draft.session ? draft.users.find((u) => u.id === draft.session!.userId) : undefined;
}

/** Append-only audit trail for every admin write (F-26). */
export function audit(
  draft: PortalState,
  aksi: AuditAction,
  entitas: string,
  entitasId: string,
  ringkasan: string,
  before?: unknown,
  after?: unknown,
) {
  const admin = sessionUser(draft);
  draft.audit.unshift({
    id: newId("a"),
    adminId: admin?.id ?? "system",
    adminNama: admin?.nama ?? "Sistem",
    aksi,
    entitas,
    entitasId,
    ringkasan,
    ip: "10.12.*.*",
    before,
    after,
    at: new Date().toISOString(),
  });
}

export function notify(draft: PortalState, userId: string, judul: string, isi: string, href?: string) {
  draft.notifications.unshift({ id: newId("n"), userId, judul, isi, href, at: new Date().toISOString() });
}

export type ActionResult<T = object> = ({ ok: true } & T) | { ok: false; error: string; code?: string };

export function fail(error: string, code?: string): { ok: false; error: string; code?: string } {
  return { ok: false, error, code };
}
