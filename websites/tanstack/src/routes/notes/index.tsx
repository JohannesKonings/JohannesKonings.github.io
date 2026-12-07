import * as React from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { allNotes } from "content-collections";
import { BlogLayout } from "../../components/blog/BlogLayout";
import { NoteCard } from "../../components/notes/NoteCard";
import { createRouteHead, generateSEOTags } from "../../lib/seo";
import { siteConfig } from "../../lib/site";

export const Route = createFileRoute("/notes/")({
  head: () =>
    createRouteHead({
      seo: generateSEOTags({
        title: "Notes",
        description: "Quick reference notes on topics I care about.",
        url: "/notes",
        image: siteConfig.defaultSocialImage,
      }),
    }),
  component: NotesPage,
});

function NotesPage() {
  // Filter for published notes and sort by date (newest first)
  const publishedNotes = React.useMemo(() => {
    return allNotes
      .filter((note) => note.published)
      .sort((a, b) => b.date.getTime() - a.date.getTime());
  }, []);

  return (
    <BlogLayout title="Notes" description="Quick reference notes on topics I care about.">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <p className="text-gray-600 dark:text-gray-400">
            {publishedNotes.length} note{publishedNotes.length !== 1 ? "s" : ""} available
          </p>
          <Link
            to="/search"
            className="inline-flex items-center text-cyan-600 dark:text-cyan-400 hover:underline"
          >
            Search all posts and notes →
          </Link>
        </div>

        <div className="space-y-4">
          {publishedNotes.map((note) => (
            <NoteCard key={note.slug} note={note} />
          ))}
        </div>

        {publishedNotes.length === 0 && (
          <p className="text-center text-gray-500 dark:text-gray-400 py-12">
            No notes available yet.
          </p>
        )}
      </div>
    </BlogLayout>
  );
}
