import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Logo from "./logo";

describe("Logo", () => {
  it("renders the Oh Snap! wordmark", () => {
    render(<Logo />);
    expect(screen.getByText("Oh Snap!")).toBeInTheDocument();
  });
});
