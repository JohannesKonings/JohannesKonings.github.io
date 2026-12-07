import type { JSX } from "react";
import {
  groupResolvedLinks,
  resolveLinkPresentation,
  type LinkStatMap,
  type NoteLinkInput,
} from "../../lib/note-links";
import { ToolPreviewCard } from "./ToolPreviewCard";

export function NoteLinkGroups({
  links,
  linkStats,
}: {
  links: NoteLinkInput[];
  linkStats: LinkStatMap;
}): JSX.Element | null {
  const groups = groupResolvedLinks(links.map((link) => resolveLinkPresentation(link, linkStats)));
  if (groups.length === 0) return null;

  return (
    <div className="mt-10 space-y-8">
      {groups.map((group) => {
        const headingId = `linked-tools-${group.section
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "")}`;
        return (
          <section
            key={group.section || "entries"}
            aria-labelledby={group.section ? headingId : undefined}
          >
            {group.section ? (
              <h2 id={headingId} className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                {group.section}
              </h2>
            ) : null}
            <div className="mt-3">
              {group.links.map((link) => (
                <ToolPreviewCard key={`${link.url}-${link.title}`} {...link} />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
