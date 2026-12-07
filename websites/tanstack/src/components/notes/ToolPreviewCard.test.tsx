import { render, screen } from "@testing-library/react";
import { describe, it } from "vite-plus/test";
import { expect } from "../../test/expect";
import { BlogMarkdown } from "../blog/BlogMarkdown";
import { parseBlogMarkdown } from "../../lib/blog-markdown";
import { ToolPreviewCard } from "./ToolPreviewCard";

describe("ToolPreviewCard", () => {
  it("shows the tool name, description, stars, and weekly downloads", () => {
    render(
      <ToolPreviewCard
        title="cdk-nag"
        url="https://www.npmjs.com/package/cdk-nag"
        description="Checks CDK apps against AWS best practices."
        stars={1200}
        weeklyDownloads={3400}
      />,
    );

    const link = screen.getByRole("link", { name: /cdk-nag/ });
    expect(link).toHaveAttribute("href", "https://www.npmjs.com/package/cdk-nag");
    expect(link).toHaveAttribute("target", "_blank");
    expect(screen.getByText("Checks CDK apps against AWS best practices.")).toBeInTheDocument();
    expect(screen.getByText("1,200 GitHub stars")).toBeInTheDocument();
    expect(screen.getByText("3,400 weekly npm downloads")).toBeInTheDocument();
  });

  it("shows an optional topic on the card", () => {
    render(
      <ToolPreviewCard
        title="A newsletter"
        url="https://example.com/news"
        description="What it covers."
        topic="aws"
        stars={null}
        weeklyDownloads={null}
      />,
    );

    expect(screen.getByText("aws")).toBeInTheDocument();
  });

  it("still renders the link when counts are missing", () => {
    render(
      <ToolPreviewCard
        title="Awseye"
        url="https://awseye.com/"
        description="Tracks publicly accessible AWS data."
        stars={null}
        weeklyDownloads={null}
      />,
    );

    expect(screen.getByRole("link", { name: /Awseye/ })).toHaveAttribute(
      "href",
      "https://awseye.com/",
    );
    expect(screen.queryByText(/GitHub stars/)).not.toBeInTheDocument();
    expect(screen.queryByText(/weekly npm downloads/)).not.toBeInTheDocument();
  });

  it("renders a tool fence with build-time counts", () => {
    const document = parseBlogMarkdown(`\`\`\`tool
title: aws-nuke
url: https://github.com/rebuy-de/aws-nuke
description: Deletes every resource in an AWS account.
\`\`\``);

    render(
      <BlogMarkdown
        document={document}
        linkStats={{
          "https://github.com/rebuy-de/aws-nuke": {
            stars: 5780,
            weeklyDownloads: null,
            description: null,
          },
        }}
      />,
    );

    expect(screen.getByRole("link", { name: /aws-nuke/ })).toHaveAttribute(
      "href",
      "https://github.com/rebuy-de/aws-nuke",
    );
    expect(screen.getByText("5,780 GitHub stars")).toBeInTheDocument();
    expect(screen.getByText("Deletes every resource in an AWS account.")).toBeInTheDocument();
  });
});
