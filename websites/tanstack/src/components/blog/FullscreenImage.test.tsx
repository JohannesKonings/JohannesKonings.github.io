import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it } from "vite-plus/test";
import { expect } from "../../test/expect";
import { FullscreenImage } from "./FullscreenImage";

describe("FullscreenImage", () => {
  it("opens the image full screen and closes it", async () => {
    const user = userEvent.setup();
    render(<FullscreenImage src="/shot.png" alt="Lambda breakdown" />);

    await user.click(screen.getByRole("button", { name: "Lambda breakdown" }));

    const dialog = screen.getByRole("dialog", { name: "Lambda breakdown" });
    expect(dialog).toBeInTheDocument();
    expect(dialog.querySelector("img")).toHaveAttribute("src", "/shot.png");

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    await user.keyboard("{Enter}");
    expect(screen.getByRole("dialog", { name: "Lambda breakdown" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Close full screen image" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
