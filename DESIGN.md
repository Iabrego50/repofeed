# Snap Snacks design system

An executive research digest in a reel shell. Tokens live in `src/tokens.css`.

## References

The earlier RepoFeed demo (`a7ba73a`, `/demo`) is the reel reference: a full-bleed dark scene, a bold white headline, the study name under it, and a quiet right rail whose baseline lines up with the caption. Desktop there is the reel plus a discussion panel, with no left column.

Short-video apps keep the right rail and the bottom caption out of each other’s way. On a 1080×1920 frame, YouTube Shorts reserves about 192px on the right for actions ([Shotcraft safe zones](https://shotcraft.video/reference/platform-safe-zones/)). This feed uses the same idea: text stops before the rail.

Linear and Vercel keep a neutral canvas and let type carry the hierarchy ([Linear palette notes](https://www.webdesignhot.com/design.md/linear/), [Geist colors](https://vercel.com/geist/colors)). Axios-style brevity is the reading model: study, then the finding, then the quote ([Axios Smart Brevity](https://wan-ifra.org/2022/10/axios-publisher-offers-a-master-class-in-engagement/)).

## Type

Geist Sans, SIL Open Font License 1.1, self-hosted. One family for display and UI. Reel headlines are weight 780, about 44–52px on a 390-wide phone, leading 0.96, tracking −4%. Body is 16px / 1.5.

Satoshi and General Sans were rejected because their ITF license restricts redistribution. Bricolage was the previous pairing and is not used here.

## Color

Neutral paper and ink. The signature accent is Snap Blue `#3D5CCF`. That value is on [snapfinance.com](https://snapfinance.com), in the [Snap brand guide](https://brandguides.brandfolder.com/snap-brandguide/snap-colors), and on `cursor/oh-snap-branding-9050` (PR #72). Snap Dark Blue is `#062D4E`. Medium Blue `#5FA4F9` is the brand tint used for the highlighted word on dark video.

| Token | Value | Contrast |
| --- | --- | --- |
| `--paper` | `#F5F6F8` | |
| `--ink` | `#12141A` | 17.0:1 on paper |
| `--accent` | `#3D5CCF` | white on accent 5.8:1 |
| `--navy` | `#062D4E` | white on navy 14.1:1 |
| `--highlight` | `#5FA4F9` | 7.7:1 on media. Snap Blue itself is 3.4:1 on the dark reel, so the highlighted word uses Medium Blue. |

Each study gets a stable chip color from an editorial palette. Researchers can override a study color in the studio. The override stays in this browser.

## Reel hierarchy

1. Study name as a colored chip, prominent and allowed to wrap.
2. Huge insight headline, with one word in the Snap accent.
3. Quote, then speaker type.

## Space, radius, motion

4/8 grid. Radii 8 / 12 / 20 / pill. Touch targets at least 44px. Reduced motion sets durations to 0.

## Reel rules

- One thin progress bar at the top of the reel. The mobile top bar keeps the wordmark and the profile menu. Search, Saved, Deck, and the tour live in that menu. The feed shows every published reel.
- The top bar and progress fade while a reel plays, and a tap brings them back.
- A bottom-up scrim keeps white type readable on any frame.
- Insight holds at least 5 seconds; a quote holds at least 7 seconds. Playback is 0.75×. The progress bar, Ken Burns stills, and auto-advance all use that same reading window.
- Save and Heard this before stay separate.
- Add to PPT puts the reel on a deck. The deck view previews the 16:9 slides, then Export PowerPoint writes the file.
- Desktop is the reel and the evidence panel. There is no studies column.
