"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { Profile } from "./engine/types";
import { DEFAULT_PROFILE } from "./engine/defaults";
import { snapshot, type Snapshot } from "./engine/snapshot";
import type { Plan } from "./agents/schema";

const KEY = "mm.v2027.state";

export interface Signature {
  promise: number;
  signedAt: string;
}

interface Persisted {
  profile: Profile;
  plan: Plan | null;
  planSource: "model" | "engine" | null;
  signature: Signature | null;
  guess: number | null;
  byok: string;
}

interface Store extends Persisted {
  snap: Snapshot;
  hydrated: boolean;
  setProfile: (fn: (p: Profile) => Profile) => void;
  setPlan: (plan: Plan | null, source: "model" | "engine" | null) => void;
  sign: (promise: number) => void;
  unsign: () => void;
  setGuess: (g: number | null) => void;
  setByok: (k: string) => void;
  reset: () => void;
}

const initial: Persisted = {
  profile: DEFAULT_PROFILE,
  plan: null,
  planSource: null,
  signature: null,
  guess: null,
  byok: "",
};

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<Persisted>(initial);
  const [hydrated, setHydrated] = useState(false);
  const loaded = useRef(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<Persisted>;
        setState((s) => ({ ...s, ...parsed, profile: { ...DEFAULT_PROFILE, ...parsed.profile } }));
      }
    } catch {
      /* storage blocked or corrupt — start fresh */
    }
    loaded.current = true;
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!loaded.current) return;
    const t = setTimeout(() => {
      try {
        localStorage.setItem(KEY, JSON.stringify(state));
      } catch {
        /* quota or private mode */
      }
    }, 250);
    return () => clearTimeout(t);
  }, [state]);

  const snap = useMemo(() => snapshot(state.profile), [state.profile]);

  const setProfile = useCallback((fn: (p: Profile) => Profile) => {
    // Editing numbers invalidates a signed promise and any plan built on old numbers.
    setState((s) => ({ ...s, profile: fn(s.profile), plan: null, planSource: null, signature: null }));
  }, []);

  const value: Store = {
    ...state,
    snap,
    hydrated,
    setProfile,
    setPlan: (plan, planSource) => setState((s) => ({ ...s, plan, planSource })),
    sign: (promise) => setState((s) => ({ ...s, signature: { promise, signedAt: new Date().toISOString() } })),
    unsign: () => setState((s) => ({ ...s, signature: null })),
    setGuess: (guess) => setState((s) => ({ ...s, guess })),
    setByok: (byok) => setState((s) => ({ ...s, byok })),
    reset: () => setState({ ...initial, byok: state.byok }),
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useStore must be used inside StoreProvider");
  return v;
}
