import type { SubtitleCue } from "../types";

/** A cue is on screen 100ms before its start and 200ms after its end. */
export const SUBTITLE_START_TOLERANCE = 0.1;
const SUBTITLE_END_TOLERANCE = 0.2;
/** Extra grace after the end, so a one-frame gap doesn't blink the caption. */
export const SUBTITLE_EXTENDED_END_TOLERANCE = 0.3;

/**
 * Every cue whose display window covers `adjustedTime`, in list order.
 *
 * Overlapping cues are legitimate: bilingual subtitle files put the two
 * languages in separate cues with the same (or overlapping) timeline, and an
 * ASS track carries one event per language. All of them belong on screen; the
 * old single-cue selection was why only one language ever appeared.
 */
export function selectActiveSubtitleCues(
  cues: readonly SubtitleCue[],
  adjustedTime: number,
): SubtitleCue[] {
  return cues.filter(
    (cue) =>
      adjustedTime >= cue.start - SUBTITLE_START_TOLERANCE &&
      adjustedTime <= cue.end + SUBTITLE_END_TOLERANCE,
  );
}

/**
 * The cue that drives the single-cue paths (image rendering, karaoke
 * lookahead): the one closest to its own centre. Null only for an empty list.
 */
export function pickPrimarySubtitleCue(
  cues: readonly SubtitleCue[],
  adjustedTime: number,
): SubtitleCue | null {
  let best: SubtitleCue | null = null;
  let bestScore = Infinity;
  for (const cue of cues) {
    const score = Math.abs(adjustedTime - (cue.start + cue.end) / 2);
    if (score < bestScore) {
      bestScore = score;
      best = cue;
    }
  }
  return best;
}

/**
 * True when a decoded ASS cue is vector-drawing data rather than dialogue.
 *
 * The WASM subtitle decoder strips `{\p1}` override blocks and hands back the
 * path commands (`m -298 49.2 l 297.2 -66.8 ...`). libass would draw them; the
 * built-in text overlay can only print them, which covers the picture in
 * coordinates. Real dialogue always contains a character outside the path
 * alphabet (CJK, Latin, kana); a drawing path contains only commands,
 * numbers, signs and separators, and at least one coordinate.
 */
export function isAssDrawingCue(text: string | undefined): boolean {
  if (!text) return false;
  // The decoder turns any override tag containing \b/\i/\u into <b>/<i>/<u>
  // (including \bord, \blur and \iclip), so a drawing can start with markup.
  const value = text.replace(/<[^>]*>/g, " ").trim();
  if (!value || !/[mlbspcn]/i.test(value) || !/\d/.test(value)) return false;
  return /^[\s\d.,+\-mlbspcn]+$/i.test(value);
}

/**
 * Escape one plain subtitle line for the overlay. Non-primary cues take this
 * path: they are stacked as-is, without the karaoke word spans or the inline
 * formatting tags the primary line supports.
 */
export function escapeSubtitleText(text: string): string {
  return text
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

