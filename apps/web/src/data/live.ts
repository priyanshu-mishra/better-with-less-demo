import { useCallback, useEffect, useSyncExternalStore } from 'react';
import type { ArenaRun, Attention, EmbeddingSpace, EngineHealth, StressLevel, TraceModel, TraceStep } from '@/types';
import { getLoaded } from './load';

/* Live FastAPI engine (optional). The static build never depends on it. */

export const DEFAULT_API_URL = 'http://localhost:8000';
const KEY = 'bwl3_api';
const trim = (u: string) => u.replace(/\/+$/, '');

function readStored(): string {
  try {
    return localStorage.getItem(KEY) || DEFAULT_API_URL;
  } catch {
    return DEFAULT_API_URL;
  }
}

/* ---------- tiny external store shared by every useLive() caller ---------- */

interface LiveState {
  baseUrl: string;
  health: EngineHealth;
  checking: boolean;
}
let state: LiveState = { baseUrl: readStored(), health: { online: false }, checking: false };
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const set = (patch: Partial<LiveState>) => {
  state = { ...state, ...patch };
  emit();
};

export async function pingEngineHealth(apiBaseUrl: string): Promise<EngineHealth> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 2500);
  const start = performance.now();
  try {
    const res = await fetch(`${trim(apiBaseUrl)}/api/health`, { signal: controller.signal });
    window.clearTimeout(timer);
    if (!res.ok) return { online: false };
    const data = await res.json();
    return {
      online: true,
      device: data.device ?? 'cpu',
      models_loaded: data.models_loaded ?? [],
      catalog_size: data.catalog_size,
      latency_ms: Math.round(performance.now() - start),
    };
  } catch {
    window.clearTimeout(timer);
    return { online: false };
  }
}

async function recheckNow(): Promise<void> {
  set({ checking: true });
  const health = await pingEngineHealth(state.baseUrl);
  set({ health, checking: false });
}

export interface UseLive {
  online: boolean;
  baseUrl: string;
  setBaseUrl: (u: string) => void;
  recheck: () => Promise<void>;
  checking: boolean;
  health: EngineHealth;
}

/** Ping once on first use, then every 25 s while at least one component is mounted. */
let users = 0;
let timer: number | undefined;

export function useLive(): UseLive {
  const snap = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => state,
  );
  useEffect(() => {
    users += 1;
    if (users === 1) {
      void recheckNow();
      timer = window.setInterval(() => void recheckNow(), 25000);
    }
    return () => {
      users -= 1;
      if (users === 0 && timer !== undefined) window.clearInterval(timer);
    };
  }, []);
  const setBaseUrl = useCallback((u: string) => {
    const v = trim(u.trim()) || DEFAULT_API_URL;
    try {
      localStorage.setItem(KEY, v);
    } catch {
      /* storage may be blocked */
    }
    set({ baseUrl: v });
    void recheckNow();
  }, []);
  return {
    online: snap.health.online,
    baseUrl: snap.baseUrl,
    setBaseUrl,
    recheck: recheckNow,
    checking: snap.checking,
    health: snap.health,
  };
}

/* ---------- normalisers (ported from the v2 api client) ---------- */

async function postJson<T>(base: string, path: string, body: unknown): Promise<T | null> {
  try {
    const res = await fetch(`${trim(base)}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

function normaliseStep(s: Record<string, unknown>, idx: number): TraceStep {
  const top = (arr: unknown) =>
    Array.isArray(arr)
      ? (arr as Array<Record<string, unknown>>).map((c) => ({
          token: String(c.token ?? ''),
          prob: Number(c.prob ?? 0),
          masked: c.masked === true ? true : undefined,
        }))
      : [];
  return {
    step: Number(s.step ?? idx),
    token: String(s.token ?? ''),
    token_id: s.token_id === undefined ? undefined : Number(s.token_id),
    prob: Number(s.prob ?? 0),
    surprisal: Number(s.surprisal ?? 0),
    top5: top(s.top5),
    allowed_count: s.allowed_count === undefined ? undefined : Number(s.allowed_count),
    unconstrained_top5: s.unconstrained_top5 ? top(s.unconstrained_top5) : undefined,
  };
}

export function normaliseModels(raw: unknown): TraceModel[] {
  if (!Array.isArray(raw)) return [];
  return (raw as Array<Record<string, unknown>>).map((m) => ({
    id: String(m.id ?? ''),
    name: String(m.name ?? m.id ?? ''),
    predicted_name: String(m.predicted_name ?? ''),
    matched_merchant_id: String(m.matched_merchant_id ?? ''),
    matched_merchant_name: String(m.matched_merchant_name ?? ''),
    latency_ms: Number(m.latency_ms ?? 0),
    confidence: Number(m.confidence ?? 0),
    similarity: Number(m.similarity ?? 0),
    passed_gate: Boolean(m.passed_gate),
    token_steps: Array.isArray(m.token_steps)
      ? (m.token_steps as Array<Record<string, unknown>>).map(normaliseStep)
      : undefined,
    top5_candidates: Array.isArray(m.top5_candidates) ? (m.top5_candidates as TraceModel['top5_candidates']) : undefined,
  }));
}

export interface ArenaParams {
  apiBaseUrl: string;
  useLive: boolean;
  rawText: string;
  zipCode: string;
  trie: boolean;
  /** optional trie decoding mode forwarded to the engine as `trie_mode` */
  trieMode?: string;
  zipFilter?: boolean;
}

/** Static snapshot lookup by raw text (offline parity with the live engine). */
export function staticArena(rawText: string, trie: boolean): ArenaRun | null {
  const bundle = getLoaded()?.traces;
  if (!bundle) return null;
  const key = rawText.toUpperCase().trim();
  const p = bundle.presets.find((x) => x.raw_text.toUpperCase().trim() === key);
  if (!p) return null;
  const useTrie = trie && !!p.models_trie;
  return {
    source: 'static',
    raw_text: p.raw_text,
    zip_code: p.zip_code,
    models: normaliseModels(useTrie ? p.models_trie : p.models),
    tokenization: p.tokenization,
    attention: p.attention,
    trieUnavailable: trie && !p.models_trie,
    ground_truth_name: p.ground_truth_name,
    ground_truth_id: p.ground_truth_id,
    device: bundle.meta.device,
  };
}

/** Live PyTorch engine first (if reachable), then the precomputed snapshot. */
export async function runArena(p: ArenaParams): Promise<ArenaRun | null> {
  const bundle = getLoaded()?.traces;
  if (p.useLive) {
    const payload = await postJson<Record<string, unknown>>(p.apiBaseUrl, '/api/arena/run', {
      raw_text: p.rawText,
      zip_code: p.zipCode,
      use_zip_filter: p.zipFilter ?? true,
      use_trie_mask: p.trie,
      ...(p.trieMode ? { trie_mode: p.trieMode } : {}),
    });
    if (payload && Array.isArray(payload.models)) {
      const preset = bundle?.presets.find((x) => x.raw_text.toUpperCase().trim() === p.rawText.toUpperCase().trim());
      let attention = (payload.attention as Attention | undefined) ?? undefined;
      if (!attention) {
        const att = await postJson<Attention>(p.apiBaseUrl, '/api/attention', { raw_text: p.rawText, zip_code: p.zipCode });
        if (att && Array.isArray(att.src_tokens)) attention = att;
      }
      return {
        source: 'live',
        raw_text: p.rawText,
        zip_code: p.zipCode,
        models: normaliseModels(payload.models),
        tokenization: (payload.tokenization as Record<string, string[]> | undefined) ?? preset?.tokenization,
        attention: attention ?? preset?.attention,
        ground_truth_name: preset?.ground_truth_name,
        ground_truth_id: preset?.ground_truth_id,
        device: typeof payload.device === 'string' ? payload.device : undefined,
      };
    }
  }
  return staticArena(p.rawText, p.trie);
}

export async function fetchStressLive(
  apiBaseUrl: string,
  merchantName: string,
  zipCode: string,
  level: number,
): Promise<StressLevel | null> {
  const res = await postJson<{ raw_text?: string; results?: StressLevel['results'] }>(apiBaseUrl, '/api/stress', {
    merchant_name: merchantName,
    zip_code: zipCode,
    level,
  });
  if (!res || !res.results || typeof res.raw_text !== 'string') return null;
  return { level, raw_text: res.raw_text, results: res.results };
}

export async function fetchEmbeddingLive(apiBaseUrl: string): Promise<EmbeddingSpace | null> {
  try {
    const res = await fetch(`${trim(apiBaseUrl)}/api/embedding_space`);
    if (!res.ok) return null;
    const data = (await res.json()) as EmbeddingSpace;
    return Array.isArray(data.points) ? data : null;
  } catch {
    return null;
  }
}
