import { describe, expect, it, vi } from "vite-plus/test";
import { loadCachedLinkStats, resolveLinkStats } from "./link-stats";
import type { StatTarget } from "./note-links";

const nuke: StatTarget = {
  kind: "github",
  canonicalUrl: "https://github.com/rebuy-de/aws-nuke",
  owner: "rebuy-de",
  repo: "aws-nuke",
};

const dashboard: StatTarget = {
  kind: "npm",
  canonicalUrl: "https://www.npmjs.com/package/cdk-dashboard",
  name: "cdk-dashboard",
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function requestUrl(input: RequestInfo | URL): string {
  if (typeof input === "string") return input;
  if (input instanceof URL) return input.toString();
  return input.url;
}

describe("resolveLinkStats", () => {
  it("stores GitHub stars and a cleaned description", async () => {
    const fetchImpl = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      expect(requestUrl(input)).toBe("https://api.github.com/repos/rebuy-de/aws-nuke");
      expect(new Headers(init?.headers).get("Authorization")).toBe("Bearer test-token");
      return jsonResponse({
        stargazers_count: 5780,
        description: ":art: Nuke a whole AWS account.",
      });
    });

    const stats = await resolveLinkStats([nuke], {
      fetchImpl: fetchImpl as typeof fetch,
      token: "test-token",
      cache: new Map(),
    });

    expect(stats[nuke.canonicalUrl]).toMatchObject({
      stars: 5780,
      description: "Nuke a whole AWS account.",
    });
  });

  it("returns a stale count when GitHub fails and does not throw", async () => {
    const cache = new Map([
      [
        nuke.canonicalUrl,
        {
          fetchedAt: 0,
          ok: true as const,
          stat: {
            stars: 12,
            weeklyDownloads: null,
            description: "Cached",
          },
        },
      ],
    ]);

    const stats = await resolveLinkStats([nuke], {
      fetchImpl: vi.fn(async () => {
        throw new Error("network down");
      }) as typeof fetch,
      now: 1_000_000_000,
      cache,
    });

    expect(stats[nuke.canonicalUrl]?.stars).toBe(12);
    expect(cache.get(nuke.canonicalUrl)?.ok).toBe(true);
  });

  it("returns empty stats when there is no cache and the request is rate limited", async () => {
    const stats = await resolveLinkStats([nuke], {
      fetchImpl: vi.fn(async () => jsonResponse({ message: "rate limit" }, 403)) as typeof fetch,
      cache: new Map(),
    });

    expect(stats[nuke.canonicalUrl]).toEqual({
      stars: null,
      weeklyDownloads: null,
      description: null,
    });
  });

  it("reads weekly npm downloads and the package description", async () => {
    const fetchImpl = vi.fn(async (input: RequestInfo | URL) => {
      const url = requestUrl(input);
      if (url.includes("api.npmjs.org")) return jsonResponse({ downloads: 17 });
      return jsonResponse({ description: "AWS CDK construct for creating dashboards" });
    });

    const stats = await resolveLinkStats([dashboard], {
      fetchImpl: fetchImpl as typeof fetch,
      cache: new Map(),
    });

    expect(stats[dashboard.canonicalUrl]).toMatchObject({
      weeklyDownloads: 17,
      description: "AWS CDK construct for creating dashboards",
    });
  });
});

describe("loadCachedLinkStats", () => {
  it("does not call the network while unit tests are running", async () => {
    const fetchImpl = vi.fn();
    vi.stubGlobal("fetch", fetchImpl);

    await expect(loadCachedLinkStats([nuke])).resolves.toEqual({});
    expect(fetchImpl).not.toHaveBeenCalled();

    vi.unstubAllGlobals();
  });
});
