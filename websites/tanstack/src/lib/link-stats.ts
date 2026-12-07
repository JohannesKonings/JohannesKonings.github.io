import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

import type { LinkStat, LinkStatMap, StatTarget } from "./note-links";

const SUCCESS_TTL_MS = 12 * 60 * 60 * 1000;
const FAILURE_TTL_MS = 10 * 60 * 1000;
const FETCH_TIMEOUT_MS = 8000;
const FETCH_CONCURRENCY = 4;
const CACHE_VERSION = 1;

type CacheEntry = {
  fetchedAt: number;
  ok: boolean;
  stat: LinkStat;
};

type CacheFile = {
  version: number;
  entries: Record<string, CacheEntry>;
};

type FetchResult = {
  stat: LinkStat;
  definitive: boolean;
};

type FetchFlags = {
  githubBlockedUntil: number;
};

export type ResolveLinkStatsOptions = {
  fetchImpl?: typeof fetch;
  now?: number;
  cache?: Map<string, CacheEntry>;
  token?: string | null;
  successTtlMs?: number;
  failureTtlMs?: number;
  flags?: FetchFlags;
};

const memory = new Map<string, CacheEntry>();
const fetchFlags: FetchFlags = { githubBlockedUntil: 0 };
let memoryLoaded = false;
let tail: Promise<void> = Promise.resolve();

const EMPTY_STAT: LinkStat = Object.freeze({
  stars: null,
  weeklyDownloads: null,
  description: null,
});

export function loadCachedLinkStats(targets: StatTarget[]): Promise<LinkStatMap> {
  const run = tail.then(() => loadCachedLinkStatsExclusive(targets));
  tail = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

export async function resolveLinkStats(
  targets: StatTarget[],
  options: ResolveLinkStatsOptions = {},
): Promise<LinkStatMap> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const now = options.now ?? Date.now();
  const cache = options.cache ?? new Map<string, CacheEntry>();
  const successTtlMs = options.successTtlMs ?? SUCCESS_TTL_MS;
  const failureTtlMs = options.failureTtlMs ?? FAILURE_TTL_MS;
  const token = options.token ?? null;
  const flags = options.flags ?? { githubBlockedUntil: 0 };

  const unique: StatTarget[] = [];
  const seen = new Set<string>();
  for (const target of targets) {
    if (seen.has(target.canonicalUrl)) continue;
    seen.add(target.canonicalUrl);
    unique.push(target);
  }

  await mapWithConcurrency(unique, FETCH_CONCURRENCY, async (target) => {
    const cached = cache.get(target.canonicalUrl);
    if (cached && isFresh(cached, now, successTtlMs, failureTtlMs)) return;

    if (target.kind === "github" && now < flags.githubBlockedUntil) {
      rememberFailure(cache, target.canonicalUrl, cached?.stat ?? EMPTY_STAT, now);
      return;
    }

    try {
      const result = await fetchTarget(target, fetchImpl, token);
      if (!result.definitive) {
        if (target.kind === "github" && result.blocked) {
          flags.githubBlockedUntil = now + failureTtlMs;
        }
        rememberFailure(cache, target.canonicalUrl, result.stat ?? cached?.stat ?? EMPTY_STAT, now);
        return;
      }

      cache.set(target.canonicalUrl, {
        fetchedAt: now,
        ok: true,
        stat: result.stat,
      });
    } catch {
      rememberFailure(cache, target.canonicalUrl, cached?.stat ?? EMPTY_STAT, now);
    }
  });

  const stats: LinkStatMap = {};
  for (const target of unique) {
    stats[target.canonicalUrl] = cache.get(target.canonicalUrl)?.stat ?? EMPTY_STAT;
  }
  return stats;
}

async function loadCachedLinkStatsExclusive(targets: StatTarget[]): Promise<LinkStatMap> {
  if (process.env.VITEST) return {};

  try {
    await ensureMemoryLoaded();
    const stats = await resolveLinkStats(targets, {
      cache: memory,
      token: githubToken(),
      flags: fetchFlags,
    });
    try {
      await persistMemory();
    } catch (error) {
      console.warn(
        `[link-stats] could not write the stat cache: ${error instanceof Error ? error.message : "unknown error"}`,
      );
    }
    return stats;
  } catch (error) {
    console.warn(
      `[link-stats] skipped stat fetch: ${error instanceof Error ? error.message : "unknown error"}`,
    );
    return {};
  }
}

async function ensureMemoryLoaded(): Promise<void> {
  if (memoryLoaded) return;
  memoryLoaded = true;

  try {
    const raw = await readFile(cacheFilePath(), "utf8");
    const parsed = JSON.parse(raw) as Partial<CacheFile>;
    if (parsed.version !== CACHE_VERSION || !parsed.entries) return;

    for (const [key, entry] of Object.entries(parsed.entries)) {
      if (!entry || entry.ok !== true || !entry.stat) continue;
      memory.set(key, entry);
    }
  } catch {
    // A missing or unreadable cache is the first-build case.
  }
}

async function persistMemory(): Promise<void> {
  const filePath = cacheFilePath();
  const entries: Record<string, CacheEntry> = {};
  for (const [key, entry] of memory) {
    if (entry.ok) entries[key] = entry;
  }

  const payload: CacheFile = { version: CACHE_VERSION, entries };
  await mkdir(path.dirname(filePath), { recursive: true });
  const temporary = `${filePath}.${process.pid}.tmp`;
  await writeFile(temporary, JSON.stringify(payload));
  await rename(temporary, filePath);
}

function cacheFilePath(cwd = process.cwd()): string {
  if (path.basename(cwd) === "tanstack") return path.join(cwd, ".cache", "link-stats.json");
  return path.join(cwd, "websites", "tanstack", ".cache", "link-stats.json");
}

function githubToken(): string | null {
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
  const trimmed = token?.trim();
  return trimmed ? trimmed : null;
}

function isFresh(
  entry: CacheEntry,
  now: number,
  successTtlMs: number,
  failureTtlMs: number,
): boolean {
  const ttl = entry.ok ? successTtlMs : failureTtlMs;
  return now - entry.fetchedAt < ttl;
}

function rememberFailure(
  cache: Map<string, CacheEntry>,
  key: string,
  stat: LinkStat,
  now: number,
): void {
  const previous = cache.get(key);
  if (previous?.ok) return;

  cache.set(key, {
    fetchedAt: now,
    ok: false,
    stat,
  });
}

type TargetFetch = FetchResult & { blocked?: boolean };

async function fetchTarget(
  target: StatTarget,
  fetchImpl: typeof fetch,
  token: string | null,
): Promise<TargetFetch> {
  switch (target.kind) {
    case "github":
      return fetchGithub(target, fetchImpl, token);
    case "npm":
      return fetchNpm(target, fetchImpl);
    default: {
      const exhaustive: never = target;
      return exhaustive;
    }
  }
}

async function fetchGithub(
  target: Extract<StatTarget, { kind: "github" }>,
  fetchImpl: typeof fetch,
  token: string | null,
): Promise<TargetFetch> {
  const headers = new Headers({
    Accept: "application/vnd.github+json",
    "User-Agent": "johanneskonings-dev",
    "X-GitHub-Api-Version": "2022-11-28",
  });
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const response = await fetchWithTimeout(
    fetchImpl,
    `https://api.github.com/repos/${target.owner}/${target.repo}`,
    { headers },
  );

  if (response.status === 403 || response.status === 429) {
    return { stat: EMPTY_STAT, definitive: false, blocked: true };
  }

  if (response.status === 404) {
    return { stat: EMPTY_STAT, definitive: true };
  }

  if (!response.ok) {
    return { stat: EMPTY_STAT, definitive: false };
  }

  const body = (await response.json()) as { stargazers_count?: unknown; description?: unknown };
  if (typeof body.stargazers_count !== "number") {
    return { stat: EMPTY_STAT, definitive: false };
  }

  return {
    definitive: true,
    stat: {
      stars: body.stargazers_count,
      weeklyDownloads: null,
      description: cleanDescription(body.description),
    },
  };
}

async function fetchNpm(
  target: Extract<StatTarget, { kind: "npm" }>,
  fetchImpl: typeof fetch,
): Promise<TargetFetch> {
  const encoded = target.name.replace("/", "%2f");
  const [downloads, registry] = await Promise.all([
    fetchJson(fetchImpl, `https://api.npmjs.org/downloads/point/last-week/${encoded}`),
    fetchJson(fetchImpl, `https://registry.npmjs.org/${encoded}/latest`),
  ]);

  const downloadsCount =
    downloads.body && typeof downloads.body.downloads === "number"
      ? downloads.body.downloads
      : null;
  const description =
    registry.body && typeof registry.body.description === "string"
      ? cleanDescription(registry.body.description)
      : null;

  return {
    definitive: downloads.definitive && registry.definitive,
    stat: {
      stars: null,
      weeklyDownloads: downloadsCount,
      description,
    },
  };
}

async function fetchJson(
  fetchImpl: typeof fetch,
  url: string,
): Promise<{ definitive: boolean; body: Record<string, unknown> | null }> {
  const response = await fetchWithTimeout(fetchImpl, url, {
    headers: { Accept: "application/json", "User-Agent": "johanneskonings-dev" },
  });

  if (response.status === 404) return { definitive: true, body: null };
  if (!response.ok) return { definitive: false, body: null };

  const body = (await response.json()) as Record<string, unknown>;
  return { definitive: true, body };
}

async function fetchWithTimeout(
  fetchImpl: typeof fetch,
  url: string,
  init: RequestInit,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    return await fetchImpl(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function cleanDescription(value: unknown): string | null {
  if (typeof value !== "string") return null;

  const cleaned = value
    .replace(/:[a-z0-9_+-]+:/gi, "")
    .replace(/\p{Extended_Pictographic}/gu, "")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) return null;
  if (cleaned.length <= 180) return cleaned;
  return `${cleaned.slice(0, 177).replace(/\s+\S*$/, "")}...`;
}

async function mapWithConcurrency<T>(
  items: T[],
  concurrency: number,
  worker: (item: T) => Promise<void>,
): Promise<void> {
  let cursor = 0;

  async function run(): Promise<void> {
    while (cursor < items.length) {
      const current = items[cursor];
      cursor += 1;
      if (current === undefined) return;
      await worker(current);
    }
  }

  const workers = Array.from({ length: Math.min(concurrency, items.length) }, () => run());
  await Promise.all(workers);
}
