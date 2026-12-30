# Snap Snacks design system

An executive research digest in a reel shell. Tokens live in `src/tokens.css`.

## Type

| Role | Face | Notes |
| --- | --- | --- |
| Display | Fraunces Variable (OFL, self-hosted) | Insight and quote. Optical size follows the headline. |
| Text | Source Sans 3 Variable (OFL, self-hosted) | UI, evidence, captions. |

Scale: 12 / 14 / 16 / 18 / 22 px text; display 28 / 40 / 52 px. Display tracking −3%, line-height 1.05. Body line-height 1.5.

## Color

### Light UI

| Token | Value | Use |
| --- | --- | --- |
| `--paper` | `#F4F0E8` | App background |
| `--paper-raised` | `#FFFCF8` | Sheets, cards |
| `--ink` | `#1C1915` | Primary text. 15.4:1 on paper |
| `--ink-muted` | `#5C564C` | Secondary text. 6.4:1 on paper |
| `--accent` | `#8C3E24` | Actions, links. 6.5:1 on paper |
| `--accent-ink` | `#FFF8F2` | Text on accent. 7.1:1 |

### Dark media

| Token | Value | Use |
| --- | --- | --- |
| `--media` | `#0B0A09` | Reel ground |
| `--media-ink` | `#F6F1E8` | Overlay text. 17.6:1 on media |
| `--media-muted` | `#D9D0C3` | Secondary overlay. 13.0:1 on media |
| `--highlight` | `#E4B07A` | One key word. 10.2:1 on media |

A scrim (`--scrim`) sits over stills and video so overlay text stays at least 4.5:1 on bright frames.

## Space, radius, elevation, motion

- Space: 4, 8, 12, 16, 24, 32, 48. Touch targets are at least 44×44 px.
- Radius: 8, 14, 22, pill.
- Elevation: three shadows, used on sheets and menus only.
- Motion: 120 / 240 / 320 ms. Ease-out for entrances. Reduced motion sets durations to 0 and turns off Ken Burns.

## Reel rules

- One progress bar per reel.
- Insight holds at least 4 seconds; a quote holds at least 5 seconds. Video plays at 1× and loops until that reading window ends.
- Save and Heard this before are separate actions, each with one name everywhere.
- Desktop (1100px and up): studies on the left, a larger reel in the center, evidence and comments on the right.
- Add to PPT exports the current reel. PDF of saved exports the saved set. Both are generated in the browser.
