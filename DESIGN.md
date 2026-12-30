# Snap Snacks design system

An executive research digest in a reel shell. Tokens live in `src/tokens.css`.

## References

The earlier RepoFeed demo (`a7ba73a`, `/demo`) is the reel reference: a full-bleed dark scene, a bold white headline, the study name under it, and a quiet right rail whose baseline lines up with the caption. Desktop there is the reel plus a discussion panel, with no left column.

Short-video apps keep the right rail and the bottom caption out of each other’s way. On a 1080×1920 frame, YouTube Shorts reserves about 192px on the right for actions ([Shotcraft safe zones](https://shotcraft.video/reference/platform-safe-zones/)). This feed uses the same idea: text stops before the rail.

Linear and Vercel keep a neutral canvas and let type carry the hierarchy ([Linear palette notes](https://www.webdesignhot.com/design.md/linear/), [Geist colors](https://vercel.com/geist/colors)). Axios-style brevity is the reading model: study, then the finding, then the quote ([Axios Smart Brevity](https://wan-ifra.org/2022/10/axios-publisher-offers-a-master-class-in-engagement/)).

## Type

Geist Sans, SIL Open Font License 1.1, self-hosted. One family for display and UI. Headlines are weight 650, tracking −3.5%. Body is 16px / 1.5.

Satoshi and General Sans were rejected because their ITF license restricts redistribution. Bricolage was the previous pairing and is not used here.

## Color

Neutral paper and ink, one indigo accent.

| Token | Value | Contrast |
| --- | --- | --- |
| `--paper` | `#F5F6F8` | |
| `--ink` | `#12141A` | 17.0:1 on paper |
| `--ink-muted` | `#4E5563` | 6.9:1 on paper |
| `--accent` | `#3D4FD6` | white on accent 6.4:1 |
| `--media` | `#08090C` | |
| `--media-ink` | `#F4F6FA` | 18.4:1 on media |
| `--highlight` | `#9AABFF` | 9.1:1 on media |

## Reel hierarchy

1. Study name, prominent and allowed to wrap.
2. Insight headline, with one accent word.
3. Quote, then speaker type.

## Space, radius, motion

4/8 grid. Radii 8 / 12 / 20 / pill. Touch targets at least 44px. Reduced motion sets durations to 0.

## Reel rules

- One progress bar, placed below the top bar.
- Insight holds at least 4 seconds; a quote holds at least 5 seconds. Playback is 1×.
- Save and Heard this before stay separate.
- Desktop is the reel and the evidence panel. There is no studies column.
