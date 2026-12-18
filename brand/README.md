# Kunnandi brand assets

The mark is a **plumb line**: a bar, a line and a bob. It is a craftsman's test of what is true. It is drawn on
a 44 × 44 grid. The same geometry is used at every size, from 16 px up; it was tested at 16 and 32 px.

The name, *kunnandi*, is the present participle of the Old Norse verb *kunna*, "know how to" (Faulkes). The tagline,
"the one who knows how", is the brand's own line, not a dictionary translation.

## Files

| File                                                                              | Use                                                                       |
|-----------------------------------------------------------------------------------|---------------------------------------------------------------------------|
| `mark.svg`                                                                        | The mark, ink on transparent                                              |
| `mark-white.svg`                                                                  | The mark in white, for photos and dark brand surfaces                     |
| `mark-block.svg`                                                                  | The mark in paper colour on an ink square: avatars, app icons             |
| `mark-512.png`                                                                    | Raster mark, 512 px                                                       |
| `wordmark.svg` / `wordmark-dark.svg`                                              | "kunnandi" alone, outlined (no font needed), for light / dark backgrounds |
| `lockup.svg` / `lockup-dark.svg`                                                  | Mark + wordmark, for light / dark backgrounds                             |
| `lockup-map.svg`, `lockup-playhold.svg`, `lockup-seedward.svg`, `lockup-pour.svg` | Subdomain lockups in the area accent colour (light backgrounds)           |
| `favicon.svg`                                                                     | Browser favicon (block version), readable on any tab colour               |
| `favicon.ico`                                                                     | Fallback favicon, 16 / 32 / 48 px (block version)                         |
| `apple-touch-icon.png`                                                            | 180 px, iOS home screen                                                   |
| `icon-192.png`, `icon-512.png`                                                    | Web app manifest icons                                                    |
| `github-avatar.png`                                                               | 500 px, for the `kunnandi-dev` organisation                               |
| `social-card.png` / `social-card.svg`                                             | 1200 × 630, Open Graph / link previews                                    |

## Colours

| Name              | Hex       | Use                                                         |
|-------------------|-----------|-------------------------------------------------------------|
| Ink               | `#14243a` | Mark and wordmark on light backgrounds                      |
| Paper             | `#eef2f5` | Light background; mark colour inside the block              |
| Ink (dark mode)   | `#dde6ee` | Mark and wordmark on dark backgrounds                       |
| Paper (dark mode) | `#0f1a29` | Dark background                                             |
| Verdigris         | `#1f6f62` | Brand default accent; measurement and verification (`map.`) |
| Ochre             | `#8a4a12` | Game backends (`playhold.`)                                 |
| Violet            | `#5b3f8c` | Chain launch and operations (`seedward.`, `pour.`)          |

## Rules

- **Clear space:** keep empty space around the mark and the lockup at least as wide as the mark's bar is tall (5.5 / 44
  of the mark's height), and at least half the mark's width on each side of a lockup.
- **Minimum size:** the mark alone at 16 px; the lockup at 20 px tall.
- **One colour only.** No gradients, shadows, outlines, rotation or stretching. The mark never changes shape between
  sizes.
- The mark may appear in an area accent colour only next to the wordmark (subdomain lockups) or as a small accent; the
  main brand mark is ink.

## HTML head

```html
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/manifest.webmanifest">
<meta property="og:image" content="https://kunnandi.dev/social-card.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
```

`manifest.webmanifest`:

```json
{
  "name": "Kunnandi",
  "icons": [
    {
      "src": "/icon-192.png",
      "type": "image/png",
      "sizes": "192x192"
    },
    {
      "src": "/icon-512.png",
      "type": "image/png",
      "sizes": "512x512"
    }
  ]
}
```

## Typeface

The wordmark and the social card text are Bricolage Grotesque (96pt Bold / SemiBold; Regular for the URL), converted to
outlines. Bricolage Grotesque is licensed under the SIL Open Font License 1.1, which allows using it in a logo. The site
itself loads it self-hosted through `@fontsource-variable/bricolage-grotesque`.
