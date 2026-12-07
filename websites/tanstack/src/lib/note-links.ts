/**
 * Tool links on a note.
 *
 * Add one in frontmatter (rendered as a card, grouped by `section`):
 *
 * ```yaml
 * links:
 *   - title: aws-nuke
 *     url: https://github.com/rebuy-de/aws-nuke
 *     description: Deletes every resource in an AWS account.
 *     section: Accounts
 *     npm: https://www.npmjs.com/package/example   # optional weekly downloads
 *     github: https://github.com/owner/repo        # optional stars when url is not the repo
 * ```
 *
 * A newsletter or other source can be one line. `name` and `link` are the
 * same as `title` and `url`. `topic` is an optional label on the card:
 *
 * ```yaml
 * links:
 *   - { name: Name, link: https://example.com, description: What it covers., topic: aws }
 * ```
 *
 * Or place a fence under a heading so the card sits in that section:
 *
 * ```tool
 * title: aws-nuke
 * url: https://github.com/rebuy-de/aws-nuke
 * description: Deletes every resource in an AWS account.
 * ```
 *
 * A paragraph or list item that is only a GitHub repository or npm package
 * link is rendered as a card too. Star counts and weekly downloads are fetched
 * when the site is built.
 */

export type NoteLinkInput = {
  title: string;
  url: string;
  description?: string;
  section?: string;
  topic?: string;
  github?: string;
  npm?: string;
};

export type NoteLinkDraft = {
  title?: string;
  name?: string;
  url?: string;
  link?: string;
  description?: string;
  section?: string;
  topic?: string;
  github?: string;
  npm?: string;
};

export type LinkStat = {
  stars: number | null;
  weeklyDownloads: number | null;
  description: string | null;
};

export type LinkStatMap = Record<string, LinkStat>;

export type StatTarget =
  | { kind: "github"; canonicalUrl: string; owner: string; repo: string }
  | { kind: "npm"; canonicalUrl: string; name: string };

export type ResolvedLink = {
  title: string;
  url: string;
  description: string;
  section?: string;
  topic?: string;
  stars: number | null;
  weeklyDownloads: number | null;
};

export type GithubRepo = {
  owner: string;
  repo: string;
  canonicalUrl: string;
};

export type NpmPackage = {
  name: string;
  canonicalUrl: string;
};

const GITHUB_HOSTS = new Set(["github.com", "www.github.com"]);
const NPM_HOSTS = new Set(["npmjs.com", "www.npmjs.com"]);

/** Accepts `title`/`url` or the one-line `name`/`link` shape, plus an optional topic. */
export function normalizeNoteLink(entry: NoteLinkDraft): NoteLinkInput | null {
  const title = (entry.title ?? entry.name ?? "").trim();
  const url = (entry.url ?? entry.link ?? "").trim();
  if (!title || !isHttpUrl(url)) return null;

  const description = entry.description?.trim();
  const section = entry.section?.trim();
  const topic = entry.topic?.trim();
  const github = entry.github?.trim();
  const npm = entry.npm?.trim();

  return {
    title,
    url,
    ...(description ? { description } : {}),
    ...(section ? { section } : {}),
    ...(topic ? { topic } : {}),
    ...(github ? { github } : {}),
    ...(npm ? { npm } : {}),
  };
}

export function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export function parseGithubRepo(value: string): GithubRepo | null {
  if (!value) return null;

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }

  if (!GITHUB_HOSTS.has(url.hostname.toLowerCase())) return null;

  const parts = url.pathname.split("/").filter(Boolean);
  const owner = parts[0];
  const repo = parts[1]?.replace(/\.git$/i, "");
  if (!owner || !repo) return null;
  if (parts.length > 3) return null;
  if (parts.length === 3 && parts[2]?.toLowerCase() !== "stargazers") return null;

  const canonicalOwner = owner.toLowerCase();
  const canonicalRepo = repo.toLowerCase();
  return {
    owner: canonicalOwner,
    repo: canonicalRepo,
    canonicalUrl: `https://github.com/${canonicalOwner}/${canonicalRepo}`,
  };
}

export function parseNpmPackage(value: string): NpmPackage | null {
  if (!value) return null;

  if (!value.includes("://")) {
    return npmPackage(value);
  }

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }

  if (!NPM_HOSTS.has(url.hostname.toLowerCase())) return null;

  const parts = url.pathname.split("/").filter(Boolean);
  if (parts[0] !== "package" || !parts[1]) return null;

  const name = parts[1].startsWith("@") && parts[2] ? `${parts[1]}/${parts[2]}` : parts[1];
  return npmPackage(name);
}

function npmPackage(name: string): NpmPackage | null {
  const trimmed = name.trim().toLowerCase();
  if (!/^(@[^/\s]+\/)?[^/\s]+$/.test(trimmed)) return null;
  if (trimmed.startsWith("@") && !trimmed.includes("/")) return null;
  return {
    name: trimmed,
    canonicalUrl: `https://www.npmjs.com/package/${trimmed}`,
  };
}

export function parseStatShield(value: string): { github?: string; npm?: string } | null {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }

  if (url.hostname.toLowerCase() !== "img.shields.io") return null;

  const parts = url.pathname.split("/").filter(Boolean);
  if (parts[0] === "github" && parts[1] === "stars" && parts[2] && parts[3]) {
    const repo = parseGithubRepo(`https://github.com/${parts[2]}/${parts[3]}`);
    return repo ? { github: repo.canonicalUrl } : null;
  }

  if (parts[0] === "npm" && parts[1]?.startsWith("d") && parts[2]) {
    const name = parts[2].startsWith("@") && parts[3] ? `${parts[2]}/${parts[3]}` : parts[2];
    const pkg = npmPackage(name);
    return pkg ? { npm: pkg.canonicalUrl } : null;
  }

  return null;
}

export function parseToolFence(source: string): NoteLinkInput | null {
  const fields = new Map<string, string>();

  for (const line of source.split("\n")) {
    const match = /^([A-Za-z][A-Za-z0-9]*)\s*:\s*(.*)$/.exec(line.trim());
    if (!match) continue;
    const key = match[1]?.toLowerCase();
    const value = match[2]?.trim() ?? "";
    if (!key || fields.has(key)) continue;
    fields.set(key, value);
  }

  return normalizeNoteLink({
    title: fields.get("title"),
    name: fields.get("name"),
    url: fields.get("url"),
    link: fields.get("link"),
    description: fields.get("description"),
    section: fields.get("section"),
    topic: fields.get("topic"),
    github: fields.get("github"),
    npm: fields.get("npm"),
  });
}

export function statTargetsForLink(link: NoteLinkInput): StatTarget[] {
  const targets: StatTarget[] = [];
  const github = parseGithubRepo(link.github ?? "") ?? parseGithubRepo(link.url);
  if (github) {
    targets.push({
      kind: "github",
      canonicalUrl: github.canonicalUrl,
      owner: github.owner,
      repo: github.repo,
    });
  }

  const npm = parseNpmPackage(link.npm ?? "") ?? parseNpmPackage(link.url);
  if (npm) {
    targets.push({
      kind: "npm",
      canonicalUrl: npm.canonicalUrl,
      name: npm.name,
    });
  }

  return targets;
}

export function collectStatTargets(
  content: string,
  frontmatterLinks: NoteLinkInput[] = [],
): StatTarget[] {
  const seen = new Set<string>();
  const targets: StatTarget[] = [];
  const { links } = scanNoteLinks(content);

  for (const link of [...links, ...frontmatterLinks]) {
    for (const target of statTargetsForLink(link)) {
      if (seen.has(target.canonicalUrl)) continue;
      seen.add(target.canonicalUrl);
      targets.push(target);
    }
  }

  return targets;
}

export function resolveLinkPresentation(link: NoteLinkInput, stats: LinkStatMap): ResolvedLink {
  const github = parseGithubRepo(link.github ?? "") ?? parseGithubRepo(link.url);
  const npm = parseNpmPackage(link.npm ?? "") ?? parseNpmPackage(link.url);
  const githubStat = github ? stats[github.canonicalUrl] : undefined;
  const npmStat = npm ? stats[npm.canonicalUrl] : undefined;
  const authored = link.description?.trim() ?? "";

  return {
    title: link.title,
    url: link.url,
    description: authored || githubStat?.description || npmStat?.description || "",
    ...(link.section ? { section: link.section } : {}),
    ...(link.topic ? { topic: link.topic } : {}),
    stars: githubStat?.stars ?? null,
    weeklyDownloads: npmStat?.weeklyDownloads ?? null,
  };
}

export function listNotePreviews(
  content: string,
  frontmatterLinks: NoteLinkInput[] = [],
  stats: LinkStatMap = {},
): ResolvedLink[] {
  const { links } = scanNoteLinks(content);
  return dedupeLinks([...links, ...frontmatterLinks]).map((link) =>
    resolveLinkPresentation(link, stats),
  );
}

export function extraFrontmatterLinks(
  content: string,
  frontmatterLinks: NoteLinkInput[] = [],
): NoteLinkInput[] {
  const seen = new Set(scanNoteLinks(content).links.map(linkKey));
  return frontmatterLinks.filter((link) => !seen.has(linkKey(link)));
}

export function groupResolvedLinks(
  links: ResolvedLink[],
): Array<{ section: string; links: ResolvedLink[] }> {
  const order: string[] = [];
  const groups = new Map<string, ResolvedLink[]>();

  for (const link of links) {
    const section = link.section?.trim() ?? "";
    const existing = groups.get(section);
    if (!existing) {
      order.push(section);
      groups.set(section, [link]);
      continue;
    }
    existing.push(link);
  }

  return order.map((section) => ({ section, links: groups.get(section) ?? [] }));
}

export function promoteNoteToolBlocks(content: string): string {
  return scanNoteLinks(content).markdown;
}

export function noteBlurb(note: { title: string; summary: string; excerpt: string }): string {
  const summary = note.summary.trim();
  if (summary && summary.toLowerCase() !== note.title.trim().toLowerCase()) return summary;
  return note.excerpt;
}

export function formatCount(value: number): string {
  return new Intl.NumberFormat("en-US").format(value);
}

type ScannedNotes = {
  markdown: string;
  links: NoteLinkInput[];
};

type BadgeStat = {
  github?: string;
  npm?: string;
};

export function scanNoteLinks(content: string): ScannedNotes {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const out: string[] = [];
  const links: NoteLinkInput[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index] ?? "";
    const fence = readFence(lines, index);
    if (fence) {
      out.push(lines.slice(index, fence.end + 1).join("\n"));
      if (fence.info === "tool") {
        const parsed = parseToolFence(fence.body);
        if (parsed) links.push(parsed);
      }
      index = fence.end + 1;
      continue;
    }

    const solo = parseSoloToolLine(line);
    if (solo) {
      const badges: BadgeStat[] = [];
      const identity = badgeIdentity(solo);
      let next = index + 1;
      while (next < lines.length) {
        const badge = parseBadgeLine(lines[next] ?? "");
        if (!badge || !canAddBadge(identity, badge)) break;
        badges.push(badge);
        identity.github = identity.github ?? badge.github;
        identity.npm = identity.npm ?? badge.npm;
        next += 1;
      }
      const link = mergeSolo(solo, badges);
      links.push(link);
      out.push("");
      out.push(fenceFor(link));
      out.push("");
      index = next;
      continue;
    }

    const badge = parseBadgeLine(line);
    if (badge && !isIndentedCode(line)) {
      const badges = [badge];
      let next = index + 1;
      while (next < lines.length) {
        const another = parseBadgeLine(lines[next] ?? "");
        if (!another || !canAddBadge(combinedBadge(badges), another)) break;
        badges.push(another);
        next += 1;
      }
      const link = mergeBadges(badges);
      if (link) {
        links.push(link);
        out.push("");
        out.push(fenceFor(link));
        out.push("");
        index = next;
        continue;
      }
    }

    out.push(line);
    index += 1;
  }

  return { markdown: out.join("\n"), links };
}

function dedupeLinks(links: NoteLinkInput[]): NoteLinkInput[] {
  const seen = new Set<string>();
  const unique: NoteLinkInput[] = [];
  for (const link of links) {
    const key = linkKey(link);
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(link);
  }
  return unique;
}

function linkKey(link: NoteLinkInput): string {
  const github = parseGithubRepo(link.github ?? "") ?? parseGithubRepo(link.url);
  const npm = parseNpmPackage(link.npm ?? "") ?? parseNpmPackage(link.url);
  return github?.canonicalUrl ?? npm?.canonicalUrl ?? link.url;
}

function fenceFor(link: NoteLinkInput): string {
  const lines = ["```tool", `title: ${link.title}`, `url: ${link.url}`];
  if (link.github) lines.push(`github: ${link.github}`);
  if (link.npm) lines.push(`npm: ${link.npm}`);
  if (link.description) lines.push(`description: ${link.description}`);
  if (link.section) lines.push(`section: ${link.section}`);
  if (link.topic) lines.push(`topic: ${link.topic}`);
  lines.push("```");
  return lines.join("\n");
}

function readFence(
  lines: string[],
  start: number,
): { end: number; info: string; body: string } | null {
  const open = /^( {0,3})(`{3,})([^`]*)$/.exec(lines[start] ?? "");
  const marker = open?.[2];
  if (!open || !marker) return null;

  const info = (open[3] ?? "").trim().split(/\s+/)[0] ?? "";
  const close = new RegExp(`^ {0,3}${escapeRegExp(marker)}\\s*$`);
  const body: string[] = [];

  for (let index = start + 1; index < lines.length; index += 1) {
    if (close.test(lines[index] ?? "")) {
      return { end: index, info, body: body.join("\n") };
    }
    body.push(lines[index] ?? "");
  }

  return null;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function isIndentedCode(line: string): boolean {
  return line.startsWith("\t") || line.startsWith("    ");
}

function parseSoloToolLine(line: string): NoteLinkInput | null {
  if (isIndentedCode(line)) return null;

  const rest = line.trim().replace(/^(?:[-*+]|\d+\.)\s+/, "");
  const linked = /^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)\s*$/.exec(rest);
  if (linked) {
    const rawTitle = linked[1]?.trim() ?? "";
    const url = linked[2] ?? "";
    if (!rawTitle || rawTitle.startsWith("!")) return null;
    const github = parseGithubRepo(url);
    const npm = parseNpmPackage(url);
    if (!github && !npm) return null;
    const title = isHttpUrl(rawTitle) ? (github?.repo ?? npm?.name ?? rawTitle) : rawTitle;
    return { title, url };
  }

  const bare = /^(https?:\/\/\S+)$/.exec(rest);
  if (!bare?.[1]) return null;

  const url = bare[1].replace(/[.,)]$/, "");
  const github = parseGithubRepo(url);
  const npm = parseNpmPackage(url);
  if (!github && !npm) return null;

  return {
    title: github?.repo ?? npm?.name ?? url,
    url,
  };
}

function parseBadgeLine(line: string): BadgeStat | null {
  if (isIndentedCode(line)) return null;

  const trimmed = line.trim().replace(/^(?:[-*+]|\d+\.)\s+/, "");
  const image = /^!\[[^\]]*\]\((https?:\/\/[^)\s]+)\)\s*$/.exec(trimmed);
  if (image?.[1]) return shieldOrNull(image[1]);

  const linked = /^\[!\[[^\]]*\]\((https?:\/\/[^)\s]+)\)\]\((https?:\/\/[^)\s]+)\)\s*$/.exec(
    trimmed,
  );
  if (!linked) return null;

  return shieldOrNull(linked[1] ?? "") ?? shieldOrNull(linked[2] ?? "");
}

function shieldOrNull(value: string): BadgeStat | null {
  const shield = parseStatShield(value);
  if (shield) return shield;

  const github = parseGithubRepo(value);
  if (github) return { github: github.canonicalUrl };

  const npm = parseNpmPackage(value);
  if (npm) return { npm: npm.canonicalUrl };

  return null;
}

function badgeIdentity(link: NoteLinkInput): BadgeStat {
  return {
    github: parseGithubRepo(link.github ?? link.url)?.canonicalUrl,
    npm: parseNpmPackage(link.npm ?? link.url)?.canonicalUrl,
  };
}

function canAddBadge(current: BadgeStat, badge: BadgeStat): boolean {
  if (badge.github && current.github && badge.github !== current.github) return false;
  if (badge.npm && current.npm && badge.npm !== current.npm) return false;
  return Boolean(badge.github || badge.npm);
}

function combinedBadge(badges: BadgeStat[]): BadgeStat {
  return badges.reduce<BadgeStat>(
    (current, badge) => ({
      github: current.github ?? badge.github,
      npm: current.npm ?? badge.npm,
    }),
    {},
  );
}

function mergeSolo(solo: NoteLinkInput, badges: BadgeStat[]): NoteLinkInput {
  const badge = combinedBadge(badges);
  const github = parseGithubRepo(solo.github ?? solo.url)?.canonicalUrl ?? badge.github;
  const npm = parseNpmPackage(solo.npm ?? solo.url)?.canonicalUrl ?? badge.npm;

  return {
    title: solo.title,
    url: solo.url,
    ...(github ? { github } : {}),
    ...(npm ? { npm } : {}),
  };
}

function mergeBadges(badges: BadgeStat[]): NoteLinkInput | null {
  const badge = combinedBadge(badges);
  if (!badge.github && !badge.npm) return null;

  const npmName = badge.npm ? parseNpmPackage(badge.npm)?.name : undefined;
  const repoName = badge.github ? parseGithubRepo(badge.github)?.repo : undefined;
  const url = badge.npm ?? badge.github;
  if (!url) return null;

  return {
    title: npmName ?? repoName ?? url,
    url,
    ...(badge.github ? { github: badge.github } : {}),
    ...(badge.npm ? { npm: badge.npm } : {}),
  };
}
