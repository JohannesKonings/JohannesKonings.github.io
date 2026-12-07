import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { allNotes } from "content-collections";
import { format } from "date-fns";
import { useMemo } from "react";
import { BlogLayout } from "../../components/blog/BlogLayout";
import { BlogMarkdown } from "../../components/blog/BlogMarkdown";
import { NoteLinkGroups } from "../../components/notes/NoteLinkGroups";
import { Giscus } from "../../components/Giscus";
import { parseBlogMarkdown } from "../../lib/blog-markdown";
import { extraFrontmatterLinks, promoteNoteToolBlocks } from "../../lib/note-links";
import { createRouteHead, generateSEOTags } from "../../lib/seo";
import { siteConfig } from "../../lib/site";

export const Route = createFileRoute("/notes/$noteId")({
  head: ({ params }) => {
    const note = allNotes.find(
      (candidate) => candidate.slug === params.noteId && candidate.published,
    );

    if (!note) {
      return {};
    }

    return createRouteHead({
      seo: generateSEOTags({
        title: note.title,
        description: note.summary || note.excerpt || `${note.title} note`,
        url: note.url,
        image: siteConfig.defaultSocialImage,
        imageAlt: note.title,
        type: "article",
        publishedTime: note.date.toISOString(),
        modifiedTime: (note.updated ?? note.date).toISOString(),
        tags: [...note.tags, ...note.categories],
      }),
    });
  },
  component: NoteDetailPage,
  loader: ({ params }) => {
    const { noteId } = params;

    // Ignore image requests
    if (
      noteId.endsWith(".png") ||
      noteId.endsWith(".jpg") ||
      noteId.endsWith(".jpeg") ||
      noteId.endsWith(".gif")
    ) {
      throw notFound();
    }

    const note = allNotes.find((n) => n.slug === noteId);
    if (!note || !note.published) {
      throw notFound();
    }
  },
});

function NoteDetailPage() {
  const { noteId } = Route.useParams();
  const note = useMemo(() => {
    const found = allNotes.find((candidate) => candidate.slug === noteId);
    if (!found || !found.published) {
      throw notFound();
    }

    return found;
  }, [noteId]);
  const document = useMemo(
    () => parseBlogMarkdown(promoteNoteToolBlocks(note.content)),
    [note.content],
  );
  const extraLinks = useMemo(
    () => extraFrontmatterLinks(note.content, note.links),
    [note.content, note.links],
  );
  const updatedAt = note.updated ?? note.date;

  return (
    <BlogLayout>
      <article className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Note header */}
        <header className="mb-8">
          <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400 mb-4">
            <Link to="/notes" className="text-cyan-600 dark:text-cyan-400 hover:underline">
              Notes
            </Link>
            <span>/</span>
            <span>{note.title}</span>
          </div>

          <h1 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white mb-4">
            {note.title}
          </h1>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-gray-600 dark:text-gray-400">
            <time dateTime={note.date.toISOString()}>{format(note.date, "MMMM d, yyyy")}</time>
            <span aria-hidden="true">·</span>
            <span>{note.readingTime.text}</span>
            {note.updated ? (
              <>
                <span aria-hidden="true">·</span>
                <time dateTime={note.updated.toISOString()}>
                  Updated {format(note.updated, "MMMM d, yyyy")}
                </time>
              </>
            ) : null}
          </div>

          {/* Tags */}
          {note.tags.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-4">
              {note.tags.map((tag) => (
                <span
                  key={tag}
                  className="px-3 py-1 text-sm bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-full"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </header>

        {/* Note content */}
        <div className="markdown-content max-w-none">
          <BlogMarkdown document={document} linkStats={note.linkStats} />
        </div>

        <NoteLinkGroups links={extraLinks} linkStats={note.linkStats} />

        {/* Note footer */}
        <footer className="mt-12 pt-8 border-t border-gray-200 dark:border-gray-700">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Last updated on {format(updatedAt, "MMMM d, yyyy")}
            </p>

            <Link to="/notes" className="text-cyan-600 dark:text-cyan-400 hover:underline">
              ← Back to Notes
            </Link>
          </div>

          {note.categories.length > 0 && (
            <div className="mt-4">
              <span className="text-sm text-gray-500 dark:text-gray-400">Categories: </span>
              {note.categories.map((category, index) => (
                <span key={category}>
                  <span className="text-sm text-gray-700 dark:text-gray-300">{category}</span>
                  {index < note.categories.length - 1 && ", "}
                </span>
              ))}
            </div>
          )}

          <Giscus category="notes" />
        </footer>
      </article>
    </BlogLayout>
  );
}
