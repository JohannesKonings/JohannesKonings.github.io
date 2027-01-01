import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vite-plus/test";
import {
  collectStatTargets,
  extraFrontmatterLinks,
  groupResolvedLinks,
  listNotePreviews,
  normalizeNoteLink,
  parseGithubRepo,
  parseNpmPackage,
  parseToolFence,
  promoteNoteToolBlocks,
  resolveLinkPresentation,
  scanNoteLinks,
} from "./note-links";

describe("note link parsing", () => {
  it("accepts a repository root and a stargazers link, and ignores issues and releases", () => {
    expect(parseGithubRepo("https://github.com/rebuy-de/aws-nuke")).toMatchObject({
      owner: "rebuy-de",
      repo: "aws-nuke",
      canonicalUrl: "https://github.com/rebuy-de/aws-nuke",
    });
    expect(parseGithubRepo("https://github.com/getsops/sops/stargazers")?.canonicalUrl).toBe(
      "https://github.com/getsops/sops",
    );
    expect(
      parseGithubRepo(
        "https://github.com/coreybutler/nvm-windows/issues/321#issuecomment-382396940",
      ),
    ).toBeNull();
    expect(parseGithubRepo("https://github.com/microsoft/cascadia-code/releases")).toBeNull();
    expect(parseGithubRepo("https://github.com/aws-observability")).toBeNull();
  });

  it("reads npm package urls and bare package names", () => {
    expect(parseNpmPackage("https://www.npmjs.com/package/lumigo-cli")).toMatchObject({
      name: "lumigo-cli",
      canonicalUrl: "https://www.npmjs.com/package/lumigo-cli",
    });
    expect(parseNpmPackage("@scope/name")?.canonicalUrl).toBe(
      "https://www.npmjs.com/package/@scope/name",
    );
    expect(parseNpmPackage("https://github.com/rebuy-de/aws-nuke")).toBeNull();
  });

  it("parses a tool fence", () => {
    expect(
      parseToolFence(`title: Cloud Custodian
url: https://cloudcustodian.io/
github: https://github.com/cloud-custodian/cloud-custodian
description: Rules engine for cloud security, cost optimization, and governance.`),
    ).toEqual({
      title: "Cloud Custodian",
      url: "https://cloudcustodian.io/",
      github: "https://github.com/cloud-custodian/cloud-custodian",
      description: "Rules engine for cloud security, cost optimization, and governance.",
    });
  });
});

describe("note tool blocks", () => {
  it("turns a repository link and its shields badge into one card and leaves prose alone", () => {
    const source = `# sops

- [SOPS: Secrets OPerationS github](https://github.com/getsops/sops)
  [![GitHub Repo stars](https://img.shields.io/github/stars/getsops/sops)](https://github.com/getsops/sops/stargazers)
- [age github](https://github.com/FiloSottile/age)
  [![GitHub Repo stars](https://img.shields.io/github/stars/FiloSottile/age)](https://github.com/FiloSottile/age/stargazers)

See [the issue](https://github.com/coreybutler/nvm-windows/issues/321#issuecomment-1) for details.
`;
    const scanned = scanNoteLinks(source);

    expect(scanned.links.map((link) => link.title)).toEqual([
      "SOPS: Secrets OPerationS github",
      "age github",
    ]);
    expect(scanned.markdown).not.toContain("img.shields.io");
    expect(scanned.markdown).toContain("the issue");
    expect(scanNoteLinks(scanned.markdown).markdown).toBe(scanned.markdown);
  });

  it("merges consecutive GitHub and npm badges and keeps an unrelated badge", () => {
    const source = `[![View on Construct Hub](https://constructs.dev/badge?package=cdk-nag)](https://constructs.dev/packages/cdk-nag)
[![GitHub Repo stars](https://img.shields.io/github/stars/cdklabs/cdk-nag)](https://github.com/cdklabs/cdk-nag/stargazers)
[![NPM Downloads](https://img.shields.io/npm/dw/cdk-nag)](https://www.npmjs.com/package/cdk-nag)
`;
    const scanned = scanNoteLinks(source);

    expect(scanned.links).toEqual([
      expect.objectContaining({
        title: "cdk-nag",
        url: "https://www.npmjs.com/package/cdk-nag",
        github: "https://github.com/cdklabs/cdk-nag",
        npm: "https://www.npmjs.com/package/cdk-nag",
      }),
    ]);
    expect(scanned.markdown).toContain("constructs.dev/packages/cdk-nag");
    expect(promoteNoteToolBlocks(source)).toBe(scanned.markdown);
  });

  it("keeps an authored tool fence and uses its description over the API text", () => {
    const content =
      "```tool\ntitle: delstack\nurl: https://github.com/go-to-k/delstack\ndescription: Force-deletes a stuck stack.\n```\n";
    const [preview] = listNotePreviews(content, [], {
      "https://github.com/go-to-k/delstack": {
        stars: 96,
        weeklyDownloads: null,
        description: "A much longer API description",
      },
    });

    expect(preview).toMatchObject({
      title: "delstack",
      description: "Force-deletes a stuck stack.",
      stars: 96,
      weeklyDownloads: null,
    });
  });

  it("renders frontmatter links that are not already in the body, grouped by section", () => {
    const content = "[aws-nuke](https://github.com/rebuy-de/aws-nuke)\n";
    const frontmatter = [
      {
        title: "aws-nuke",
        url: "https://github.com/rebuy-de/aws-nuke",
        description: "Already in the body",
        section: "Accounts",
      },
      {
        title: "Cloud Custodian",
        url: "https://cloudcustodian.io/",
        github: "https://github.com/cloud-custodian/cloud-custodian",
        description: "Rules engine for cloud governance.",
        section: "Security",
      },
    ];

    expect(extraFrontmatterLinks(content, frontmatter).map((link) => link.title)).toEqual([
      "Cloud Custodian",
    ]);
    expect(
      groupResolvedLinks(
        listNotePreviews(content, frontmatter, {
          "https://github.com/cloud-custodian/cloud-custodian": {
            stars: 6122,
            weeklyDownloads: null,
            description: null,
          },
        }),
      ).map((group) => group.section),
    ).toEqual(["", "Security"]);
  });

  it("accepts a one-line newsletter entry with an optional topic", () => {
    expect(
      normalizeNoteLink({
        name: "Last Week in AWS",
        link: "https://www.lastweekinaws.com/",
        description: "A weekly AWS roundup.",
        topic: "aws",
      }),
    ).toEqual({
      title: "Last Week in AWS",
      url: "https://www.lastweekinaws.com/",
      description: "A weekly AWS roundup.",
      topic: "aws",
    });
  });

  it("lists Last Week in AWS on the newsletters note", () => {
    const notePath = [
      path.resolve(process.cwd(), "_notes/2026-12-07-newsletters.md"),
      path.resolve(process.cwd(), "../../_notes/2026-12-07-newsletters.md"),
    ].find((candidate) => existsSync(candidate));
    if (!notePath) throw new Error("newsletters note was not found");
    const note = readFileSync(notePath, "utf8");
    expect(note).toContain("title: Newsletters");
    expect(note).toContain("Newsletters and other info sources worth reading.");
    expect(note).toContain("name: Last Week in AWS");
    expect(note).toContain("link: https://www.lastweekinaws.com/");
    expect(note).toContain("topic: AWS");
    expect(note).toContain("Corey Quinn's weekly AWS newsletter");
    expect(note).toContain('name: "Ready, Set, Cloud"');
    expect(note).toContain("link: https://www.readysetcloud.io/newsletter/");
    expect(note).toContain("https://www.readysetcloud.io/newsletter/245/");
    expect(note).toContain("topic: Serverless");
    expect(note).toContain("Allen Helton's weekly builder picks");
  });

  it("lists sem under Tools on the git note", () => {
    const notePath = [
      path.resolve(process.cwd(), "_notes/2024-07-30-git.md"),
      path.resolve(process.cwd(), "../../_notes/2024-07-30-git.md"),
    ].find((candidate) => existsSync(candidate));
    if (!notePath) throw new Error("git note was not found");
    const note = readFileSync(notePath, "utf8");
    expect(note).toContain("title: git");
    expect(note).toContain("## delete all local branches, which not exist remotely");
    expect(note).toContain("## Tools");
    expect(note).toContain("url: https://github.com/Ataraxy-Labs/sem");
    expect(note).toContain("npm: https://www.npmjs.com/package/@ataraxy-labs/sem");
    expect(note).toContain("https://ataraxy-labs.github.io/sem/");
    const [card] = scanNoteLinks(note).links.filter((link) => link.title === "sem");
    expect(card?.url).toBe("https://github.com/Ataraxy-Labs/sem");
    expect(card?.npm).toBe("https://www.npmjs.com/package/@ataraxy-labs/sem");
  });

  it("lists TLA-ts under Tools on the AI tools note", () => {
    const notePath = [
      path.resolve(process.cwd(), "_notes/2026-12-18-ai-tools.md"),
      path.resolve(process.cwd(), "../../_notes/2026-12-18-ai-tools.md"),
    ].find((candidate) => existsSync(candidate));
    if (!notePath) throw new Error("AI tools note was not found");
    const note = readFileSync(notePath, "utf8");
    expect(note).toContain("title: AI tools");
    expect(note).toContain("Tools for and around coding agents.");
    expect(note).toContain("## Tools");
    const [card] = scanNoteLinks(note).links.filter((link) => link.title === "TLA-ts");
    expect(card?.url).toBe("https://www.tla-ts.com/");
    expect(card?.npm).toBe("https://www.npmjs.com/package/tla");
    expect(card?.github).toBe("https://github.com/aidenybai/tla-ts");
    expect(card?.description).toBe(
      "Formally verify TypeScript with TLA+: `npx tla file.ts` transpiles your code to TLA+, checks every state, and shows the steps behind each violation. Research project by Aiden Bai.",
    );
  });

  it("lists MintKeep under Tools on the AWS helper note", () => {
    const notePath = [
      path.resolve(process.cwd(), "_notes/2020-08-03-aws-helper.md"),
      path.resolve(process.cwd(), "../../_notes/2020-08-03-aws-helper.md"),
    ].find((candidate) => existsSync(candidate));
    if (!notePath) throw new Error("aws-helper note was not found");
    const note = readFileSync(notePath, "utf8");
    expect(note).toContain("## Tools");
    expect(note).toContain("url: https://mintkeep.dev/");
    expect(note).toContain("github: https://github.com/rehanvdm/mintkeep");
    const [card] = scanNoteLinks(note).links.filter((link) => link.title === "MintKeep");
    expect(card?.url).toBe("https://mintkeep.dev/");
    expect(card?.github).toBe("https://github.com/rehanvdm/mintkeep");
    expect(card?.npm).toBeUndefined();
    expect(card?.description).toBe(
      "Desktop app for AWS access: an encrypted vault for profiles, one-click console sign-in, and coding agents must ask for short-lived, scoped credentials. Free and open source.",
    );
  });

  it("lists security-audit under Tools on the agent skills note", () => {
    const notePath = [
      path.resolve(process.cwd(), "_notes/2026-12-10-agent-skills.md"),
      path.resolve(process.cwd(), "../../_notes/2026-12-10-agent-skills.md"),
    ].find((candidate) => existsSync(candidate));
    if (!notePath) throw new Error("agent skills note was not found");
    const note = readFileSync(notePath, "utf8");
    expect(note).toContain("title: Agent Skills");
    expect(note).toContain("Reusable skills for coding agents.");
    expect(note).toContain("## Tools");
    expect(note).toContain("url: https://github.com/cloudflare/security-audit-skill");
    expect(note).not.toContain("npm:");
    const [card] = scanNoteLinks(note).links.filter((link) => link.title === "security-audit");
    expect(card?.url).toBe("https://github.com/cloudflare/security-audit-skill");
    expect(card?.npm).toBeUndefined();
    expect(card?.description).toBe(
      "A coding-agent skill that audits a codebase and reviews each change in CI. Works with OpenCode, Claude Code, Codex, and Pi / oh-my-pi.",
    );
    const deslop = scanNoteLinks(note).links.find((link) => link.title === "Database Deslop");
    expect(deslop?.url).toBe("https://dbdeslop.com/");
    expect(deslop?.github).toBe("https://github.com/reylosql/database-deslop");
    expect(deslop?.npm).toBeUndefined();
    expect(deslop?.description).toBe(
      "Coding-agent skill with 33 rules for schema modeling, transactions, and migrations, plus packs for ORMs like Drizzle and Prisma, drivers, and platforms. Audits diffs or a whole database layer. `npx skills add reylosql/database-deslop`",
    );
  });

  it("uses the repository name when the link text is the URL itself", () => {
    const { links } = scanNoteLinks(
      "[https://github.com/rebuy-de/aws-nuke](https://github.com/rebuy-de/aws-nuke)\n",
    );
    expect(links[0]?.title).toBe("aws-nuke");
  });

  it("collects one GitHub target and one npm target", () => {
    const targets = collectStatTargets("[cdk-nag](https://www.npmjs.com/package/cdk-nag)\n", [
      {
        title: "aws-nuke",
        url: "https://github.com/rebuy-de/aws-nuke",
      },
    ]);

    expect(targets.map((target) => target.kind).sort()).toEqual(["github", "npm"]);
  });

  it("keeps every link from the AWS helper discussion on the note", () => {
    const notePath = [
      path.resolve(process.cwd(), "_notes/2020-08-03-aws-helper.md"),
      path.resolve(process.cwd(), "../../_notes/2020-08-03-aws-helper.md"),
    ].find((candidate) => existsSync(candidate));
    if (!notePath) throw new Error("aws-helper note was not found");
    const note = readFileSync(notePath, "utf8");
    const discussionLinks = [
      "https://github.com/mingrammer/diagrams",
      "https://github.com/awslabs/threat-composer",
      "https://cloudcustodian.io/",
      "https://www.linkedin.com/posts/theburningmonk_do-you-know-any-underrated-tools-for-building-activity-7214711026749968384-AMTp",
      "https://github.com/Soname-Solutions/salmon",
      "https://github.com/awslabs/security-hub-compliance-analyzer",
      "https://github.com/hotnops/apeman",
      "https://github.com/gabrielsoltz/my-steampipe-arsenal",
      "https://github.com/aws-observability",
      "https://github.com/ServerlessLife/lambda-live-debugger",
      "https://jameskimthing.github.io/aws-icons",
      "https://github.com/synfinatic/aws-sso-cli",
      "https://awseye.com/",
      "https://awsstash.com/#",
      "https://github.com/udondan/cfn-teleport",
      "https://github.com/fourTheorem/slic-watch",
      "https://github.com/tsypuk/aws-client-monitor",
      "https://github.com/dannysteenman/aws-cdk-starterkit",
      "https://iam-liart.vercel.app/",
      "https://github.com/FogSecurity/finders-keypers",
      "https://github.com/zoph-io/kye",
      "https://github.com/alexkates/dynamodb-extended",
      "https://github.com/dacort/s3grep",
      "https://www.fogsecurity.io/blog/aws-size-release",
      "https://www.cdkbooster.com/",
      "https://github.com/go-to-k/delstack",
      "https://dynamodbnavigator.com/",
      "https://event-driven-io.github.io/emmett/",
      "https://www.npmjs.com/package/cdk-dashboard",
      "https://github.com/philippemerle/AWS-CloudFormation-Diagrams",
      "https://www.reddit.com/r/aws/s/3uddWbwPYJ",
      "https://www.dynamolens.com/",
      "https://github.com/awslabs/iam-policy-autopilot",
      "https://github.com/NguyenVanHung24/IAM-SCANNER",
      "https://dev.to/aws-heroes/zero-orphaned-resources-force-deleting-any-cloudformation-stack-3b1h",
      "https://github.com/elC0mpa/aws-doctor",
      "https://github.com/fukusuket/THuntCloud",
    ];

    for (const url of discussionLinks) {
      expect(note, url).toContain(url);
    }

    const cdkNotePath = [
      path.resolve(process.cwd(), "_notes/2024-06-16-cdk.md"),
      path.resolve(process.cwd(), "../../_notes/2024-06-16-cdk.md"),
    ].find((candidate) => existsSync(candidate));
    if (!cdkNotePath) throw new Error("cdk note was not found");
    const cdkNote = readFileSync(cdkNotePath, "utf8");
    expect(cdkNote).toContain("## Tools");
    expect(cdkNote).toContain("## Blog posts");
    expect(cdkNote).toContain("https://github.com/mashharuki/proofgate");
    expect(cdkNote).toContain("Rohini Gaonkar");
    expect(cdkNote).toContain("Haruki Kondo");
    expect(cdkNote).toContain(
      "https://builder.aws.com/content/3Msgd0CGiGmCTobUfsvthwfjodo/how-agents-can-use-the-new-aws-managed-proactive-controls-for-cloudformation-and-cdk",
    );
    expect(cdkNote).toContain(
      "https://dev.to/aws-builders/can-i-trust-ai-generated-aws-cdk-code-i-built-proofgate-to-check-iam-with-kiro-and-lean-4-277p",
    );
    expect(scanNoteLinks(cdkNote).links).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          title: "ProofGate",
          url: "https://github.com/mashharuki/proofgate",
        }),
      ]),
    );

    const scanned = scanNoteLinks(note);
    for (const url of discussionLinks) {
      expect(scanned.links.some((link) => link.url === url || link.github === url)).toBe(true);
    }
  });

  it("fills stars from the canonical repository when the card links to a homepage", () => {
    expect(
      resolveLinkPresentation(
        {
          title: "Cloud Custodian",
          url: "https://cloudcustodian.io/",
          github: "https://github.com/cloud-custodian/cloud-custodian",
          description: "Rules engine.",
        },
        {
          "https://github.com/cloud-custodian/cloud-custodian": {
            stars: 10,
            weeklyDownloads: null,
            description: null,
          },
        },
      ),
    ).toMatchObject({ stars: 10, weeklyDownloads: null, description: "Rules engine." });
  });
});
