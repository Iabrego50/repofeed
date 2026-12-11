import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Logo from "./logo";

describe("Logo", () => {
  it("renders the Oh Snap! wordmark and outlined snap mark", () => {
    render(<Logo />);
    expect(screen.getByText("Oh Snap!")).toBeInTheDocument();
    const mark = screen.getByTestId("logo-mark");
    expect(mark.tagName.toLowerCase()).toBe("svg");
    // Outlined stroke art (not filled finger blobs)
    expect(mark.querySelectorAll('[stroke="currentColor"]').length).toBeGreaterThanOrEqual(4);
    expect(mark.querySelector('[stroke="#FFCA4D"]')).not.toBeNull();
    expect(mark.querySelector('[stroke="#3D5CCF"]')).not.toBeNull();
    expect(mark.querySelector('circle[fill="currentColor"]')).not.toBeNull();
    expect(mark.querySelectorAll('[fill="#1B844A"]')).toHaveLength(0);
  });

  it("can hide the wordmark while keeping the snap mark", () => {
    render(<Logo withText={false} />);
    expect(screen.queryByText("Oh Snap!")).not.toBeInTheDocument();
    expect(screen.getByTestId("logo-mark")).toBeInTheDocument();
  });
});
