import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Logo from "./logo";

describe("Logo", () => {
  it("renders the Oh Snap! wordmark and snapping-fingers mark", () => {
    render(<Logo />);
    expect(screen.getByText("Oh Snap!")).toBeInTheDocument();
    const mark = screen.getByTestId("logo-mark");
    expect(mark.tagName.toLowerCase()).toBe("svg");
    expect(mark.querySelectorAll('g[stroke="#FFCA4D"], [stroke="#FFCA4D"]').length).toBeGreaterThan(0);
    expect(mark.querySelector('[fill="#1B844A"]')).not.toBeNull();
    expect(mark.querySelector('[fill="#3D5CCF"]')).not.toBeNull();
  });

  it("can hide the wordmark while keeping the snap mark", () => {
    render(<Logo withText={false} />);
    expect(screen.queryByText("Oh Snap!")).not.toBeInTheDocument();
    expect(screen.getByTestId("logo-mark")).toBeInTheDocument();
  });
});
