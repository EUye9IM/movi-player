import { describe, expect, it } from "vitest";
import type { SubtitleCue } from "../types";
import {
  escapeSubtitleText,
  isAssDrawingCue,
  pickPrimarySubtitleCue,
  selectActiveSubtitleCues,
} from "./subtitleCues";

const cue = (start: number, end: number, text: string): SubtitleCue => ({
  start,
  end,
  text,
});

describe("selectActiveSubtitleCues", () => {
  it("keeps both languages when their cues share a timeline", () => {
    const cues = [cue(1, 3, "中文"), cue(1, 3, "English")];
    expect(selectActiveSubtitleCues(cues, 2).map((c) => c.text)).toEqual([
      "中文",
      "English",
    ]);
  });

  it("keeps overlapping cues instead of the single most-centred one", () => {
    const cues = [cue(1, 3.5, "中文"), cue(1.2, 3, "English")];
    expect(selectActiveSubtitleCues(cues, 2.4)).toHaveLength(2);
  });

  it("uses 100ms before the start and 200ms after the end", () => {
    const cues = [cue(1, 2, "x")];
    expect(selectActiveSubtitleCues(cues, 0.91)).toHaveLength(1);
    expect(selectActiveSubtitleCues(cues, 0.89)).toHaveLength(0);
    expect(selectActiveSubtitleCues(cues, 2.19)).toHaveLength(1);
    expect(selectActiveSubtitleCues(cues, 2.21)).toHaveLength(0);
  });

  it("returns nothing outside every cue", () => {
    expect(selectActiveSubtitleCues([cue(1, 2, "x")], 5)).toEqual([]);
  });
});

describe("pickPrimarySubtitleCue", () => {
  it("picks the cue closest to its own centre", () => {
    const a = cue(1, 3, "a"); // centre 2
    const b = cue(1.2, 2.2, "b"); // centre 1.7
    expect(pickPrimarySubtitleCue([a, b], 2)).toBe(a);
    expect(pickPrimarySubtitleCue([a, b], 1.3)).toBe(b);
  });

  it("returns null for an empty list", () => {
    expect(pickPrimarySubtitleCue([], 1)).toBeNull();
  });
});

describe("escapeSubtitleText", () => {
  it("keeps text and escapes markup", () => {
    expect(escapeSubtitleText("Tom & <Jerry>")).toBe(
      "Tom &amp; &lt;Jerry&gt;",
    );
  });

  it("decodes entity-encoded input once before escaping", () => {
    expect(escapeSubtitleText("&lt;i&gt;hi&lt;/i&gt;")).toBe(
      "&lt;i&gt;hi&lt;/i&gt;",
    );
  });
});

describe("isAssDrawingCue", () => {
  it("recognises ASS vector paths", () => {
    expect(isAssDrawingCue("m -298 49.2 l 297.2 -66.8 298 -53.2")).toBe(true);
    expect(isAssDrawingCue("<b>m -298 49.2 l 297.2 -66.8")).toBe(true);
    expect(isAssDrawingCue("<i><b>m -298 49.2 l 297.2 -66.8")).toBe(true);
    expect(
      isAssDrawingCue("-15 44 -12 45 b -10 47 -7 43 -10 41 -13 38"),
    ).toBe(true);
  });

  it("keeps dialogue in every script", () => {
    expect(isAssDrawingCue("我决定了 我要当音乐家")).toBe(false);
    expect(isAssDrawingCue("決めた 俺 ミュージシャンになる")).toBe(false);
    expect(isAssDrawingCue("Hello world")).toBe(false);
  });

  it("keeps plain numbers and empty text", () => {
    expect(isAssDrawingCue("42")).toBe(false);
    expect(isAssDrawingCue("")).toBe(false);
    expect(isAssDrawingCue(undefined)).toBe(false);
  });
});
