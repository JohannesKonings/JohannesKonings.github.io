import { isValidElement, type ReactNode } from "react";
import {
  Markdown,
  type MarkdownComponentProps,
  type MarkdownComponents,
} from "@tanstack/markdown/react";
import type { MarkdownDocument } from "@tanstack/markdown";
import { StatPills, ToolPreviewCard } from "../notes/ToolPreviewCard";
import { CodeBlock } from "./CodeBlock";
import { FullscreenImage } from "./FullscreenImage";
import {
  blogMarkdownParseOptions,
  resolveBlogImageSrc,
  resolveFenceLanguage,
} from "../../lib/blog-markdown";
import {
  parseStatShield,
  parseToolFence,
  resolveLinkPresentation,
  type LinkStatMap,
} from "../../lib/note-links";

function getTextContent(value: unknown): string {
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "bigint") return value.toString();
  if (Array.isArray(value)) return value.map((item) => getTextContent(item)).join("");
  if (isValidElement<{ children?: unknown }>(value)) {
    return getTextContent(value.props.children);
  }
  return "";
}

function readDataAttr(props: object, name: string): string | undefined {
  const value = (props as Record<string, unknown>)[name];
  return typeof value === "string" ? value : undefined;
}

function PreCodeBlock({
  children,
  linkStats,
  ...props
}: MarkdownComponentProps<"pre"> & { linkStats?: LinkStatMap }) {
  const dataLang = readDataAttr(props, "data-lang");
  const child = Array.isArray(children) ? children[0] : children;
  const childIsCode =
    !!child &&
    typeof child === "object" &&
    isValidElement<{ className?: string; children?: unknown }>(child);
  const language = childIsCode
    ? resolveFenceLanguage(dataLang, child.props.className)
    : resolveFenceLanguage(dataLang, props.className);
  const code = childIsCode ? getTextContent(child.props.children) : getTextContent(children);

  if (language === "tool" && linkStats) {
    const parsed = parseToolFence(code);
    if (parsed) {
      return <ToolPreviewCard {...resolveLinkPresentation(parsed, linkStats)} />;
    }
  }

  return <CodeBlock code={code} language={language} />;
}

function InlineCode({ children, className, ...props }: MarkdownComponentProps<"code">) {
  if (className?.includes("language-")) {
    const language = resolveFenceLanguage(undefined, className);
    return <CodeBlock code={getTextContent(children)} language={language} />;
  }

  return (
    <code {...props} className="bg-gray-100 dark:bg-gray-800 px-1 py-0.5 rounded text-sm">
      {children}
    </code>
  );
}

function Details({ children, ...props }: MarkdownComponentProps<"details">) {
  const summary = readDataAttr(props, "data-summary") || "Details";

  return (
    <details className="my-4 rounded-lg border border-gray-200 dark:border-gray-700 px-4 py-2">
      <summary className="cursor-pointer font-medium text-gray-800 dark:text-gray-200">
        {summary}
      </summary>
      <div className="mt-3">{children}</div>
    </details>
  );
}

export function createBlogMarkdownComponents(options?: {
  imageSlug?: string;
  linkStats?: LinkStatMap;
}): MarkdownComponents {
  const linkStats = options?.linkStats;

  return {
    pre: (props) => <PreCodeBlock {...props} linkStats={linkStats} />,
    code: InlineCode,
    details: Details,
    img: ({ src, alt, ...props }) => {
      if (linkStats && src) {
        const shield = parseStatShield(src);
        if (shield) {
          const presentation = resolveLinkPresentation(
            {
              title: alt || "Package",
              url: shield.github ?? shield.npm ?? src,
              ...(shield.github ? { github: shield.github } : {}),
              ...(shield.npm ? { npm: shield.npm } : {}),
            },
            linkStats,
          );
          if (presentation.stars != null || presentation.weeklyDownloads != null) {
            return (
              <StatPills
                stars={presentation.stars}
                weeklyDownloads={presentation.weeklyDownloads}
                className="my-2"
              />
            );
          }
        }
      }

      const resolvedSrc = options?.imageSlug ? resolveBlogImageSrc(src, options.imageSlug) : src;
      if (!resolvedSrc) return null;

      return (
        <FullscreenImage
          {...props}
          src={resolvedSrc}
          alt={alt ?? ""}
          className="max-w-full h-auto rounded-lg shadow-md mx-auto"
          loading="lazy"
        />
      );
    },
  };
}

interface BlogMarkdownProps {
  document: MarkdownDocument;
  imageSlug?: string;
  linkStats?: LinkStatMap;
}

/** Renders a pre-parsed blog/notes document with must-keep overrides. */
export function BlogMarkdown({ document, imageSlug, linkStats }: BlogMarkdownProps): ReactNode {
  return (
    <Markdown
      allowHtml={blogMarkdownParseOptions.allowHtml}
      extensions={blogMarkdownParseOptions.extensions}
      components={createBlogMarkdownComponents({ imageSlug, linkStats })}
    >
      {document}
    </Markdown>
  );
}
