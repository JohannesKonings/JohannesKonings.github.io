import { Link } from "@tanstack/react-router";
import { format } from "date-fns";
import { useMemo, type JSX } from "react";
import {
  listNotePreviews,
  noteBlurb,
  type LinkStatMap,
  type NoteLinkInput,
} from "../../lib/note-links";
import { ToolPreviewCard } from "./ToolPreviewCard";

const PREVIEW_LIMIT = 3;

export type NoteCardNote = {
  title: string;
  url: string;
  date: Date;
  summary: string;
  excerpt: string;
  tags: string[];
  readingTime: { text: string };
  content: string;
  links: NoteLinkInput[];
  linkStats: LinkStatMap;
};

export function NoteCard({ note }: { note: NoteCardNote }): JSX.Element {
  const previews = useMemo(
    () => listNotePreviews(note.content, note.links, note.linkStats),
    [note.content, note.links, note.linkStats],
  );
  const shown = previews.slice(0, PREVIEW_LIMIT);
  const extra = previews.length - shown.length;
  const blurb = noteBlurb(note);

  return (
    <article className="rounded-xl border border-gray-200 bg-white/90 p-5 shadow-sm transition-colors hover:border-cyan-500/60 dark:border-gray-700 dark:bg-gray-800/80 dark:hover:border-cyan-400/50">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:justify-between">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
          <Link
            to={note.url}
            className="rounded-sm hover:text-cyan-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 dark:hover:text-cyan-300"
          >
            {note.title}
          </Link>
        </h2>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          <time dateTime={note.date.toISOString()}>{format(note.date, "MMM d, yyyy")}</time>
          <span aria-hidden="true"> · </span>
          <span>{note.readingTime.text}</span>
        </p>
      </div>

      {blurb ? (
        <p className="mt-2 line-clamp-3 text-sm leading-6 text-gray-600 dark:text-gray-300">
          {blurb}
        </p>
      ) : null}

      {shown.length > 0 ? (
        <ul className="mt-4 space-y-2">
          {shown.map((preview) => (
            <li key={`${preview.url}-${preview.title}`}>
              <ToolPreviewCard variant="compact" {...preview} />
            </li>
          ))}
        </ul>
      ) : null}

      {extra > 0 ? (
        <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
          {extra} more linked {extra === 1 ? "tool" : "tools"}
        </p>
      ) : null}

      {note.tags.length > 0 ? (
        <ul className="mt-4 flex list-none flex-wrap gap-2 p-0">
          {note.tags.map((tag) => (
            <li key={tag}>
              <Link
                to="/blog/tag/$tag"
                params={{ tag }}
                className="inline-block rounded-full bg-blue-100 px-2.5 py-0.5 text-xs text-blue-700 hover:bg-blue-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 dark:bg-blue-900/30 dark:text-blue-300 dark:hover:bg-blue-900/50"
              >
                {tag}
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </article>
  );
}
