"""Generate the Obando override for Audiobookshelf's React client."""
from gen_kavita import ACCENT, BODY, FONTS, HEADING, HERE, HONEYCOMB, ON_ACCENT, PALETTES


def tokens(p):
    selected = f"color-mix(in srgb, {ACCENT} 19%, {p['surface']})"
    raised = f"color-mix(in srgb, {p['text']} 6%, {p['surface']})"
    v = {
        "tc-primary": p["surface"], "tc-primary-hover": raised,
        "tc-background": p["bg"], "tc-background-hover": f"rgb({p['ink']} / 10%)",
        "tc-background-read-only": p["surface"], "tc-background-disabled": p["surface"],
        "tc-foreground": p["text"], "tc-foreground-muted": p["muted"],
        "tc-foreground-subdued": p["line"] if p["scheme"] == "dark" else p["muted"],
        "tc-border": p["surface_line"], "tc-disabled": p["line"], "tc-read-only": p["muted"],
        "tc-checkbox-disabled": p["line"], "tc-checkbox-bg-disabled": p["surface"],
        "tc-button-selected-bg": selected, "tc-button-foreground-muted": p["text"],
        "tc-button-foreground": p["text"],
        "tc-dropdown-item-hover": raised, "tc-dropdown-item-focused": selected,
        "tc-dropdown-item-selected": p["link"], "tc-dropdown-menu-border": p["surface_line"],
        "tc-nav-item-hover": raised, "tc-nav-item-selected": selected,
        "tc-table-header-bg": p["surface"],
        "tc-table-row-bg-even": f"color-mix(in srgb, {p['text']} 3%, {p['bg']})",
        "tc-table-row-bg-hover": f"rgb({p['ink']} / 5%)",
        "tc-page-gradient": "none",
        "tc-modal-content-box-shadow": f"0 0 0 1px {p['surface_line']}",
        "tc-shadow-media-player": f"0 -1px {p['surface_line']}",
        "tc-track-bg": p["surface_line"], "tc-track-progress": p["primary"],
        "heatmap-bg-color": p["surface"],
        "default-font-family": BODY,
        # Audiobookshelf's highlight yellow becomes the Obando lavender.
        "color-yellow-300": p["focus"], "color-yellow-400": ACCENT, "color-yellow-500": p["lift"],
    }
    return "\n".join(f"  --{k}: {val};" for k, val in v.items())


def rules(scope, p):
    return f"""
{scope} :is(#bookshelf, .page-bg-gradient) {{
  background-color: {p['bg']};
  background-image: {HONEYCOMB};
  background-size: 16px 27.7128px;
}}
{scope} .box-shadow-appbar {{ box-shadow: 0 1px {p['surface_line']}; }}
{scope} .box-shadow-toolbar {{ box-shadow: 0 1px {p['surface_line']}; }}
{scope} .box-shadow-side {{ box-shadow: 1px 0 {p['surface_line']}; }}
{scope} .box-shadow-book {{
  border-radius: 12px;
  box-shadow: 0 0 0 1px {p['surface_line']};
}}
{scope} .box-shadow-book > .rounded-sm {{ border-radius: 12px; }}
@media (hover: hover) and (forced-colors: none) {{
  {scope} .cursor-pointer:hover > .box-shadow-book {{ box-shadow: 0 0 0 1px {p['line']}, 2px 2px {p['lift']}; }}
  {scope} .btn:not(.btn-borderless):not(:disabled):hover {{ box-shadow: inset 0 0 0 1px {p['line']}, 2px 2px {p['lift']}; }}
}}
@media (hover: hover) and (forced-colors: none) and (prefers-reduced-motion: no-preference) {{
  {scope} :is(.box-shadow-book, .btn) {{ transition: box-shadow 100ms cubic-bezier(.2, .7, .2, 1); }}
}}
{scope} .bg-nav-item-selected {{ box-shadow: inset 0 2px {p['edge']}; }}
{scope} :is(h1, h2, h3, header a > span.text-xl):not(.material-symbols) {{
  font-family: {HEADING};
  font-weight: 650;
  letter-spacing: -.015em;
}}
{scope} .btn:not(.btn-borderless) {{ border-radius: 8px; }}
{scope} .bg-yellow-400 {{ color: {ON_ACCENT}; }}
{scope} .btn.bg-success:not(:disabled) {{ background-color: {ACCENT}; color: {ON_ACCENT}; }}
@media (forced-colors: none) {{
  {scope} :is(a, button, input, select, textarea, [tabindex]):focus-visible {{
    outline: 2px solid {p['focus']};
    outline-offset: 2px;
  }}
}}"""


DARK = PALETTES["dark"]
LIGHT = PALETTES["light"]
css = f"""/* Obando UI 0.7.3 look for Audiobookshelf, injected by Caddy at listen.chrisobando.dev.
   Outfit (Copyright 2021 The Outfit Project Authors) and IBM Plex Sans
   (Copyright 2019 IBM Corp.) are embedded under the SIL Open Font License 1.1. */
{FONTS}

:root, html.theme-dark, html.theme-black {{
  color-scheme: dark;
{tokens(DARK)}
}}
html.theme-light {{
  color-scheme: light;
{tokens(LIGHT)}
}}
.font-sans {{ font-family: {BODY}; }}
{rules('html:not(.theme-light)', DARK)}
{rules('html.theme-light', LIGHT)}
"""
out = HERE / "obando-abs.css"
out.write_text(css, encoding="utf-8", newline="\n")
print(out.name, len(css.encode()), "bytes")
