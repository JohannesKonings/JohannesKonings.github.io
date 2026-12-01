import { defineWorkspaceConfig } from "@jaykingson/vite-plus-base";

export default defineWorkspaceConfig({
  bingo: {
    blockPackageJson: { name: "johanneskonings.github.io" },
    blockAgentSkills: {
      glossaryMap: {
        root: {
          glossary: "GLOSSARY.md",
          adr: "docs/adr",
          summary: "Content authoring, sync, and cross-post distribution",
        },
        "websites/tanstack": {
          glossary: "websites/tanstack/GLOSSARY.md",
          summary: "TanStack Start blog website",
        },
      },
    },
  },
  lint: {
    options: {
      typeAware: true,
      typeCheck: true,
    },
    env: {
      browser: true,
      node: true,
      es2022: true,
    },
    ignorePatterns: [
      "**/next-blog/.next/**",
      "**/next-blog/out/**",
      "**/.astro",
      "**/dist/**",
      "**/.vinxi",
      "**/.output",
      "**/.tanstack",
      "**/.content-collections",
      "**/.nitro",
      "websites/tanstack/src/routeTree.gen.ts",
      "websites/tanstack/test-results/**",
      ".agents/skills/archify/**",
      // Diagram generator. It imports sharp, which is not an app dependency.
      // Content sync copies the post directory, so ignore every copy.
      "**/2026-11-30-tanstack-start-with-aws-lambda-web-functions/architecture.ts",
    ],
  },
  fmt: {
    ignorePatterns: [
      "**/next-blog/.next/**",
      "**/next-blog/out/**",
      "**/.astro",
      "**/dist/**",
      "**/.vinxi",
      "**/.output",
      "**/.tanstack",
      "**/.content-collections",
      "**/.nitro",
      "websites/tanstack/src/routeTree.gen.ts",
      "websites/tanstack/test-results/**",
      "node_modules/",
      "*.min.js",
      "*.min.css",
      "pnpm-lock.yaml",
      "package-lock.json",
      "yarn.lock",
      ".agents/skills/archify/**",
    ],
  },
});
