# Obando themes for media apps

These standalone stylesheets bring the Obando UI 0.7.3 look to Jellyfin, Kavita, and Audiobookshelf. They live in the repository, not in the Obando UI package or build. Deploy them manually.

| File | Purpose |
| --- | --- |
| `jellyfin-fonts.css` | Embedded Outfit and IBM Plex Sans font faces for all three apps. |
| `jellyfin-rules.css` | Jellyfin Web 12.4 overrides for the built-in Light and Dark themes. Together with the font file, this is the repository copy of Jellyfin's Custom CSS. |
| `gen_kavita.py` | Defines the shared palette and generates `obando-dark.css` and `obando-light.css` for Kavita. |
| `gen_abs.py` | Reuses the Kavita generator's palette and font faces to generate `obando-abs.css` for Audiobookshelf. |

Keep the font copyright notices and [SIL Open Font License 1.1 text](../../FONT-LICENSES.txt) with any redistributed copies.

## Regenerate

From the repository root, run with Python 3.10 or newer (no third-party dependencies; use `python3` if that's your Python 3 command):

```sh
python -B themes/media-apps/gen_kavita.py
python -B themes/media-apps/gen_abs.py
```

Both scripts read and write next to the scripts, independent of the working directory. Edit the generators rather than the generated CSS. To change colors across all three apps, update the palette in `gen_kavita.py` and the corresponding values in `jellyfin-rules.css`; the generators don't read the Jellyfin rules.

## Deploy

- **Kavita:** Upload `obando-dark.css` and `obando-light.css` via **Settings > Theme** or the theme API. Each user then selects a theme in their preferences. Keep the filenames unchanged: Kavita matches each filename stem to the theme's `:root .bg-<filename>` selector.
- **Audiobookshelf:** Copy `obando-abs.css` to `%LOCALAPPDATA%\Programs\Jellyfin\https\obando-theme\` on the Caddy host. Serve the file with Caddy and use its `replace-response` module to insert a stylesheet `<link>` to the served URL immediately before `</head>` in Audiobookshelf's HTML. Verify the stylesheet loads on a fresh page.
- **Jellyfin:** Paste the contents of `jellyfin-fonts.css` followed by `jellyfin-rules.css` into **Dashboard > General > Custom CSS**, then save. Reload Jellyfin Web to see the changes in its built-in Light or Dark theme.
