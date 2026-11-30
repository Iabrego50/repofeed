import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/native", () => ({
  isNativePlatform: vi.fn(() => false),
}));

import { isNativePlatform } from "@/lib/native";
import {
  isNativeViewerShell,
  nativeViewerHomePath,
  nativeViewerRedirect,
} from "./native-viewer-gate";

describe("native viewer gate", () => {
  beforeEach(() => {
    vi.mocked(isNativePlatform).mockReturnValue(false);
  });

  it("is inactive on web", () => {
    expect(isNativeViewerShell()).toBe(false);
    expect(nativeViewerRedirect("/studies", false)).toBeNull();
    expect(nativeViewerRedirect("/welcome", true)).toBeNull();
  });

  it("sends native visitors without a workspace to /join from any other path", () => {
    vi.mocked(isNativePlatform).mockReturnValue(true);
    expect(isNativeViewerShell()).toBe(true);
    expect(nativeViewerHomePath()).toBe("/feed");
    expect(nativeViewerRedirect("/welcome", false)).toBe("/join");
    expect(nativeViewerRedirect("/home", false)).toBe("/join");
    expect(nativeViewerRedirect("/studies/new", false)).toBe("/join");
    expect(nativeViewerRedirect("/landing", false)).toBe("/join");
    expect(nativeViewerRedirect("/join", false)).toBeNull();
    expect(nativeViewerRedirect("/signin", false)).toBeNull();
    expect(nativeViewerRedirect("/auth/callback", false)).toBeNull();
  });

  it("sends native visitors with a workspace to the feed from non-viewer paths", () => {
    vi.mocked(isNativePlatform).mockReturnValue(true);
    expect(nativeViewerRedirect("/welcome", true)).toBe("/feed");
    expect(nativeViewerRedirect("/home", true)).toBe("/feed");
    expect(nativeViewerRedirect("/d/product", true)).toBe("/feed");
    expect(nativeViewerRedirect("/explore", true)).toBe("/feed");
    expect(nativeViewerRedirect("/feed", true)).toBeNull();
    expect(nativeViewerRedirect("/join", true)).toBeNull();
  });
});
