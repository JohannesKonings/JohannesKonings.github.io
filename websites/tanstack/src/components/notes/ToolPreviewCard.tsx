import type { JSX } from "react";
import { formatCount } from "../../lib/note-links";

export type ToolPreview = {
  title: string;
  url: string;
  description: string;
  topic?: string;
  stars: number | null;
  weeklyDownloads: number | null;
};

type ToolPreviewCardProps = ToolPreview & {
  variant?: "full" | "compact";
};

export function ToolPreviewCard({
  title,
  url,
  description,
  topic,
  stars,
  weeklyDownloads,
  variant = "full",
}: ToolPreviewCardProps): JSX.Element {
  if (variant === "compact") {
    return (
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-start justify-between gap-3 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-left transition-colors hover:border-cyan-500/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 dark:border-gray-700 dark:bg-gray-900/40 dark:hover:border-cyan-400/50"
      >
        <span className="min-w-0">
          <span className="block truncate font-medium text-gray-900 dark:text-gray-100">
            {title}
            {topic ? <TopicTag topic={topic} /> : null}
          </span>
          {description ? (
            <span className="mt-0.5 block truncate text-sm text-gray-600 dark:text-gray-400">
              {description}
            </span>
          ) : null}
        </span>
        <StatPills stars={stars} weeklyDownloads={weeklyDownloads} />
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
    );
  }

  return (
    <article className="my-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm transition-colors hover:border-cyan-500/60 dark:border-gray-700 dark:bg-gray-800/80 dark:hover:border-cyan-400/50">
      <h3 className="m-0 text-base font-semibold text-gray-900 dark:text-white">
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-cyan-700 no-underline hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 dark:text-cyan-300"
        >
          {title}
          <ExternalIcon />
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      </h3>
      {topic ? <TopicTag topic={topic} /> : null}
      {description ? (
        <p className="mb-0 mt-1 line-clamp-3 text-sm leading-6 text-gray-600 dark:text-gray-300">
          {description}
        </p>
      ) : null}
      <StatPills stars={stars} weeklyDownloads={weeklyDownloads} className="mt-3" />
    </article>
  );
}

export function StatPills({
  stars,
  weeklyDownloads,
  className = "",
}: {
  stars: number | null;
  weeklyDownloads: number | null;
  className?: string;
}): JSX.Element | null {
  if (stars == null && weeklyDownloads == null) return null;

  return (
    <ul
      aria-label="Project statistics"
      className={`m-0 flex list-none flex-wrap gap-2 p-0 ${className}`.trim()}
    >
      {stars != null ? (
        <li
          data-github-stars={stars}
          className="inline-flex shrink-0 items-center rounded-full border border-cyan-200 bg-cyan-50 px-2.5 py-1 text-xs font-medium text-cyan-900 dark:border-cyan-500/30 dark:bg-cyan-500/10 dark:text-cyan-100"
        >
          {formatCount(stars)} GitHub {stars === 1 ? "star" : "stars"}
        </li>
      ) : null}
      {weeklyDownloads != null ? (
        <li
          data-npm-downloads={weeklyDownloads}
          className="inline-flex shrink-0 items-center rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-900 dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-blue-100"
        >
          {formatCount(weeklyDownloads)} weekly npm{" "}
          {weeklyDownloads === 1 ? "download" : "downloads"}
        </li>
      ) : null}
    </ul>
  );
}

function TopicTag({ topic }: { topic: string }): JSX.Element {
  return (
    <span className="ml-2 inline-block rounded-full bg-gray-100 px-2 py-0.5 align-middle text-xs font-medium text-gray-600 dark:bg-gray-700 dark:text-gray-300">
      {topic}
    </span>
  );
}

function ExternalIcon(): JSX.Element {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      className="h-3.5 w-3.5 shrink-0"
      fill="none"
      stroke="currentColor"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
        d="M8 5H5.5A1.5 1.5 0 0 0 4 6.5v8A1.5 1.5 0 0 0 5.5 16h8a1.5 1.5 0 0 0 1.5-1.5V12M11 4h5m0 0v5m0-5L9 11"
      />
    </svg>
  );
}
