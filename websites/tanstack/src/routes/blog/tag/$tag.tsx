import { createFileRoute, notFound } from "@tanstack/react-router";
import { useMemo } from "react";
import { getPostsByTag, getNotesByTag, getAllTags } from "../../../lib/content-utils";
import { BlogLayout } from "../../../components/blog/BlogLayout";
import { BlogPostList } from "../../../components/blog/BlogPostList";
import { NoteCard } from "../../../components/notes/NoteCard";
import { createRouteHead, generateSEOTags } from "../../../lib/seo";
import { siteConfig } from "../../../lib/site";

export const Route = createFileRoute("/blog/tag/$tag")({
  head: ({ params }) =>
    createRouteHead({
      seo: generateSEOTags({
        title: `Posts tagged with "${params.tag}"`,
        description: `All blog posts tagged with ${params.tag}.`,
        url: `/blog/tag/${encodeURIComponent(params.tag)}`,
        image: siteConfig.defaultSocialImage,
        tags: [params.tag],
      }),
    }),
  component: RouteComponent,
  loader: ({ params }) => {
    const { tag } = params;
    const allTags = getAllTags();

    if (!allTags.includes(tag)) {
      throw notFound();
    }
  },
});

function RouteComponent() {
  const { tag } = Route.useParams();
  const posts = useMemo(() => getPostsByTag(tag), [tag]);
  const notes = useMemo(() => getNotesByTag(tag), [tag]);

  return (
    <BlogLayout
      title={`Posts tagged with "${tag}"`}
      description={`All blog posts tagged with ${tag}`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-8">
        <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-6">
          <h2 className="text-2xl font-bold text-blue-900 dark:text-blue-100 mb-2">Tag: {tag}</h2>
          <p className="text-blue-700 dark:text-blue-300">
            {posts.length} post{posts.length !== 1 ? "s" : ""}
            {notes.length > 0
              ? ` and ${notes.length} note${notes.length !== 1 ? "s" : ""}`
              : ""}{" "}
            found
          </p>
        </div>
      </div>

      {posts.length > 0 && <BlogPostList posts={posts} showFilters={false} />}

      {notes.length > 0 && (
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
          <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Notes</h3>
          <div className="space-y-4">
            {notes.map((note) => (
              <NoteCard key={note.slug} note={note} />
            ))}
          </div>
        </div>
      )}
    </BlogLayout>
  );
}
