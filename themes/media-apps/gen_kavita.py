"""Generate Obando Dark/Light themes for Kavita from one palette."""
from pathlib import Path

HERE = Path(__file__).resolve().parent
FONTS = (HERE / "jellyfin-fonts.css").read_text(encoding="utf-8").strip()
HONEYCOMB = (
    "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 27.7128'%3E"
    "%3Cpath d='M8 0L16 4.6188V13.8564L8 18.4752L0 13.8564V4.6188L8 0M8 18.4752V27.7128' fill='none' "
    "stroke='%237d879b' stroke-opacity='.15' stroke-width='.5'/%3E%3C/svg%3E\")"
)

PALETTES = {
    "dark": dict(
        scheme="dark", bg="#171d2b", surface="#222b3b", text="#f0f1f5", muted="#bac3d5",
        line="#8d99af", surface_line="#465166", focus="#d0bbfa", lift="#b8a0df",
        edge="color-mix(in srgb, #b8a0df 65%, #171d2b)", danger="#ffacc0", on_danger="#3b0a17",
        success="#8ad9ba", warning="#f3c98b", link="#c6adf7", primary="#c6adf7",
        ink="240 241 245", icon_filter="invert(1) grayscale(100%) brightness(200%)",
    ),
    "light": dict(
        scheme="light", bg="#f6f6f2", surface="#fffefa", text="#242a3b", muted="#5a6273",
        line="#868a9a", surface_line="#d3d5dc", focus="#60398e", lift="#694298",
        edge="#694298", danger="#a02240", on_danger="#ffffff", success="#166449",
        warning="#8a5a12", link="#60398e", primary="#694298",
        ink="36 42 59", icon_filter="none",
    ),
}
ACCENT, ON_ACCENT = "#c6adf7", "#261936"
BODY = '"Obando Plex", "IBM Plex Sans", system-ui, sans-serif'
HEADING = '"Obando Outfit", Outfit, system-ui, sans-serif'


def variables(p):
    selected = f"color-mix(in srgb, {ACCENT} 19%, {p['surface']})"
    raised = f"color-mix(in srgb, {p['text']} 6%, {p['surface']})"
    v = {
        # Base
        "color-scheme": p["scheme"], "theme-color": p["surface"], "tile-color": p["primary"],
        "bs-body-bg": p["bg"], "bs-body-color": p["text"], "bs-heading-color": p["text"],
        "bs-emphasis-color": p["text"], "bs-secondary-color": p["muted"],
        "bs-border-color": p["surface_line"], "bs-link-color": p["link"],
        "bs-link-hover-color": p["link"], "bs-secondary-bg": p["surface"],
        "bs-tertiary-bg": p["surface"], "bs-body-font-family": BODY,
        "body-font-family": BODY, "brand-font-family": HEADING,
        "login-input-font-family": BODY,
        "body-text-color": p["text"], "text-muted-color": p["muted"],
        "offwhite-text-color": p["muted"], "white-text-color": p["text"],
        "btn-icon-filter": p["icon_filter"], "hr-color": p["surface_line"],
        "accent-bg-color": p["surface"], "accent-text-color": p["muted"],
        "primary-color-scrollbar": f"rgb({p['ink']} / 30%)",
        # Accent and status
        "primary-color": p["primary"], "primary-color-dark-shade": p["lift"],
        "primary-color-darker-shade": p["lift"],
        "primary-color-darkest-shade": f"color-mix(in srgb, {p['lift']} 60%, {p['bg']})",
        "error-color": p["danger"], "error-accent-color": p["danger"],
        "success-color": p["success"], "warning-color": p["warning"],
        # Colorscape falls back to the flat page colours.
        "colorscape-primary-default-color": p["bg"], "colorscape-lighter-default-color": p["bg"],
        "colorscape-darker-default-color": p["bg"], "colorscape-complementary-default-color": p["bg"],
        # Navbar
        "navbar-bg-color": p["surface"], "navbar-text-color": p["text"],
        "navbar-fa-icon-color": p["text"], "navbar-btn-hover-outline-color": p["focus"],
        "searchbar-bg-color": p["bg"], "search-list-group-item-bg-color": p["surface"],
        "search-overlay-bg-color": f"color-mix(in srgb, {p['bg']} 60%, transparent)",
        "input-hint-border-color": p["line"], "input-hint-text-color": p["muted"],
        # Side nav
        "side-nav-bg-color": p["surface"], "side-nav-mobile-bg-color": p["surface"],
        "side-nav-hover-bg-color": raised, "side-nav-hover-text-color": p["text"],
        "side-nav-text-color": p["text"], "side-nav-header-text-color": p["text"],
        "side-nav-item-active-color": "transparent", "side-nav-item-active-text-color": p["text"],
        "side-nav-active-bg-color": selected, "side-nav-item-color": "transparent",
        "side-nav-item-closed-color": p["muted"], "side-nav-item-closed-hover-color": p["text"],
        "side-nav-box-shadow": "none", "side-nav-border-radius": "8px",
        "side-nav-overlay-color": f"color-mix(in srgb, {p['bg']} 60%, transparent)",
        "pref-side-nav-header-text-color": p["muted"],
        # Inputs and focus
        "input-bg-color": p["bg"], "input-bg-readonly-color": p["surface"],
        "input-text-color": p["text"], "input-placeholder-color": p["muted"],
        "input-border-color": p["line"], "input-focused-border-color": p["focus"],
        "input-focus-boxshadow-color": f"color-mix(in srgb, {p['focus']} 45%, transparent)",
        "btn-focus-boxshadow-color": f"color-mix(in srgb, {p['focus']} 45%, transparent)",
        "checkbox-checked-bg-color": p["primary"], "checkbox-border-color": p["line"],
        "checkbox-focus-border-color": p["focus"],
        "checkbox-focus-boxshadow-color": f"color-mix(in srgb, {p['focus']} 45%, transparent)",
        "radio-accent-color": p["primary"], "radio-hover-accent-color": p["primary"],
        "radio-focus-boxshadow-color": f"color-mix(in srgb, {p['focus']} 45%, transparent)",
        "input-range-color": p["primary"], "input-range-active-color": p["lift"],
        # Buttons
        "btn-fa-icon-color": p["text"], "btn-actions-border-radius": "8px",
        "btn-actions-hover-bg": f"rgb({p['ink']} / 12%)",
        "btn-primary-text-color": ON_ACCENT, "btn-primary-bg-color": ACCENT,
        "btn-primary-border-color": ACCENT, "btn-primary-hover-text-color": ON_ACCENT,
        "btn-primary-hover-bg-color": ACCENT, "btn-primary-hover-border-color": ACCENT,
        "btn-outline-primary-text-color": p["link"], "btn-primary-text-text-color": p["link"],
        "btn-primary-text-hover-color": p["link"],
        "btn-secondary-text-color": p["text"], "btn-secondary-bg-color": p["surface"],
        "btn-secondary-border-color": p["line"], "btn-secondary-font-weight": "600",
        "btn-outline-secondary-text-color": p["text"], "btn-secondary-text-text-color": p["muted"],
        "btn-secondary-text-hover-color": p["text"],
        "btn-alt-bg-color": p["surface"], "btn-alt-border-color": p["line"],
        "btn-alt-hover-bg-color": raised, "btn-alt-focus-bg-color": raised,
        "btn-disabled-bg-color": p["surface"], "btn-disabled-text-color": p["muted"],
        "btn-disabled-border-color": p["surface_line"],
        "btn-danger-text-color": p["on_danger"], "btn-danger-bg-color": p["danger"],
        "btn-danger-border-color": p["danger"], "btn-danger-hover-text-color": p["on_danger"],
        "btn-danger-hover-bg-color": p["danger"], "btn-danger-hover-border-color": p["danger"],
        "btn-outline-danger-text-color": p["danger"], "btn-danger-text-text-color": p["danger"],
        "btn-danger-text-hover-color": p["danger"],
        # Tabs
        "nav-tab-border-color": p["surface_line"], "nav-tab-text-color": p["muted"],
        "nav-tab-active-text-color": p["text"], "nav-tab-hover-text-color": p["text"],
        "nav-tab-hover-border-color": p["link"], "nav-tab-border-bottom": p["link"],
        "nav-tab-hover-border-bottom": p["line"], "nav-link-bg-color": selected,
        "nav-link-active-text-color": p["text"], "nav-link-text-color": p["muted"],
        "nav-header-text-color": p["text"], "nav-header-bg-color": p["surface"],
        # Surfaces
        "modal-bg-color": p["surface"], "modal-body-bg-color": p["surface"],
        "modal-footer-bg-color": p["surface"], "modal-footer-border-top-color": p["surface_line"],
        "drawer-bg-color": p["surface"], "drawer-text-color": p["text"],
        "dropdown-item-bg-color": p["surface"], "dropdown-item-text-color": p["text"],
        "dropdown-item-hover-bg-color": selected, "dropdown-item-hover-text-color": p["text"],
        "popover-body-bg-color": p["surface"], "popover-body-text-color": p["text"],
        "popover-bg-color": p["surface"], "popover-border-color": p["surface_line"],
        "tooltip-bg-color": p["text"], "tooltip-outline-color": p["surface_line"],
        "list-group-item-bg-color": "transparent", "list-group-item-text-color": p["text"],
        "list-group-hover-bg-color": raised, "list-group-hover-text-color": p["text"],
        "list-group-item-border-color": p["surface_line"],
        "list-group-active-border-color": p["link"],
        "accordion-surface-bg-color": p["surface"], "accordion-body-border-color": p["surface_line"],
        "accordion-hairline-color": p["surface_line"], "accordion-header-text-color": p["text"],
        "accordion-body-text-color": p["text"], "accordion-header-collapsed-text-color": p["text"],
        "accordion-border-hover-color": p["line"], "accordion-radius": "12px",
        "breadcrumb-bg-color": p["surface"], "breadcrumb-item-text-color": p["text"],
        "setting-header-text-color": p["text"], "setting-break-color": p["surface_line"],
        "label-card-bg": p["surface"], "label-card-border": p["surface_line"],
        "label-card-icon-color": p["link"], "label-card-label-color": p["muted"],
        "label-card-value-color": p["text"], "label-card-value-muted-color": p["muted"],
        "file-path-color": p["muted"], "detail-title-color": p["text"],
        "detail-subtitle-color": p["muted"], "alert-text-color": p["text"],
        "table-header-bg-color": p["surface"], "table-header-text-color": p["text"],
        "table-body-bg-color": "transparent", "table-body-text-color": p["text"],
        "table-body-striped-bg-color": raised,
        "tagbadge-border-color": p["surface_line"], "tagbadge-text-color": p["text"],
        "tagbadge-bg-color": "transparent", "tagbadge-filled-border-color": p["surface_line"],
        "tagbadge-filled-text-color": p["text"], "tagbadge-filled-bg-color": selected,
        "tagbadge-pill-hover-bg-color": selected,
        "pagination-link-bg-color": p["surface"], "pagination-link-border-color": p["surface_line"],
        "pagination-link-text-color": p["text"], "pagination-active-link-bg-color": ACCENT,
        "pagination-active-link-border-color": ACCENT, "pagination-active-link-text-color": ON_ACCENT,
        "pagination-focus-border-color": p["focus"], "pagination-link-hover-color": p["link"],
        "progress-bg-color": p["surface_line"], "progress-bar-color": p["primary"],
        "event-widget-bg-color": p["surface"], "event-widget-item-bg-color": p["surface"],
        "event-widget-text-color": p["text"], "event-widget-item-border-color": p["surface_line"],
        "event-widget-border-color": p["surface_line"],
        "bulk-selection-bg-color": p["surface"], "bulk-selection-text-color": p["text"],
        "bulk-selection-highlight-text-color": p["link"],
        "review-spoiler-bg-color": p["surface"], "review-spoiler-text-color": p["text"],
        "rating-star-color": p["primary"], "ratingstar-star-filled": p["primary"],
        "ratingstar-star-empty": p["line"], "carousel-btn-color": p["text"],
        "carousel-header-text-color": p["text"],
        # Cards
        "card-bg-color": p["surface"], "card-text-color": p["text"],
        "card-title-text-color": p["text"], "card-border-color": "transparent",
        "card-border-radius": "12px", "card-progress-bar-color": p["primary"],
        "card-hover-bg-color": p["surface"], "card-hover-text-color": p["text"],
        "card-overlay-hover-bg-color": f"color-mix(in srgb, {p['bg']} 55%, transparent)",
        "card-list-item-bg-color": "transparent",
        # Login
        "login-card-bg-color": p["surface"], "login-card-border-color": p["link"],
        "login-input-background-color": p["bg"], "login-input-color": p["text"],
        "login-input-placeholder-color": p["muted"], "login-forgot-password-color": p["link"],
        "login-input-box-shadow-focus": f"0 0 0 2px {p['focus']}",
        "login-background-color": p["bg"], "login-background-opacity": ".12",
    }
    if p["scheme"] == "light":
        for i, a in enumerate((0, 3, 4, 5, 6, 7, 8, 9, 10, 11, 30)):
            v[f"elevation-layer{i}"] = f"rgb({p['ink']} / {a}%)"
        v.update({"card-overlay-text-color": p["text"], "badge-text-color": p["text"],
                  "manga-reader-overlay-text-color": p["text"]})
    return v


def rules(cls, p):
    s = f".{cls}"
    return f"""
/* Page: flat colour with the Obando honeycomb, replacing colorscape gradients. */
:root {s}, {s} .default-background {{
  background-color: {p['bg']} !important;
  background-image: {HONEYCOMB} !important;
  background-size: 16px 27.7128px !important;
}}
:root {s}, {s} :is(input, button, select, textarea, .btn, .form-control) {{
  font-family: var(--body-font-family);
}}
{s} :is(h1, h2, h3, h4, h5, h6, .header, .navbar-brand, .title, .modal-title, .side-nav-header) {{
  font-family: var(--brand-font-family);
  font-weight: 650;
  letter-spacing: -.015em;
}}
{s} :is(h1, h2, .navbar-brand) {{ letter-spacing: -.025em; }}

/* Header and side nav: a solid surface with a hairline instead of a shadow. */
{s} nav.navbar {{ box-shadow: 0 1px {p['surface_line']}; }}
{s} nav.navbar :is(.navbar-brand, .navbar-brand span, .nav-link) {{ color: {p['text']}; }}
{s} .side-nav-item.active {{
  box-shadow: inset 0 2px {p['edge']};
  border-radius: 8px;
}}
{s} .side-nav-item.active .side-nav-text {{ color: {p['text']}; }}

/* Cards: 12px radius, hairline ring, lift offset on hover. */
{s} .card-item-container {{
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 0 0 1px {p['surface_line']};
}}
{s} .card-item-container :is(.overlay, app-image img, .card-img-top) {{
  border-top-left-radius: 12px;
  border-top-right-radius: 12px;
}}
@media (hover: hover) and (forced-colors: none) {{
  {s} .card-item-container:hover {{ box-shadow: 0 0 0 1px {p['line']}, 2px 2px {p['lift']}; }}
  {s} .btn:not(.btn-icon, .btn-actions, .btn-link, .dropdown-toggle, .carousel-btn):not(:disabled):hover {{
    box-shadow: inset 0 0 0 1px {p['line']}, 2px 2px {p['lift']};
  }}
}}
@media (hover: hover) and (forced-colors: none) and (prefers-reduced-motion: no-preference) {{
  {s} :is(.card-item-container, .btn) {{
    transition: box-shadow 100ms cubic-bezier(.2, .7, .2, 1), background-color 100ms cubic-bezier(.2, .7, .2, 1);
  }}
}}

/* Buttons: surface with a 1px line; primary is the lavender fill. */
{s} .btn:not(.btn-icon, .btn-actions, .btn-link, .carousel-btn) {{ border-radius: 8px; }}
{s} .btn-primary:not(:disabled) {{ color: {ON_ACCENT}; }}
{s} .btn-outline-secondary {{ border-color: {p['line']}; }}

/* Keyboard focus stays distinct from selection. */
@media (forced-colors: none) {{
  {s} :is(a, button, .btn, input, select, textarea, [tabindex]):focus-visible {{
    outline: 2px solid {p['focus']};
    outline-offset: 2px;
    box-shadow: none;
  }}
}}
"""


LIGHT_EXTRA = """
/* Light-mode fixes adapted from Kavita's reference Light theme. */
.bg-obando-light .typeahead-input:not(.focused) {
  --input-hint-text-color: var(--input-placeholder-color);
  --input-hint-border-color: var(--input-placeholder-color);
}
.bg-obando-light .typeahead-input.focused { --searchbar-bg-color: var(--input-bg-color); }
.bg-obando-light .list-group-item.active {
  color: #242a3b;
  background-color: color-mix(in srgb, #c6adf7 19%, #fffefa);
}
.bg-obando-light :is(.btn-actions, .btn.dropdown-toggle, .btn-icon):hover i { color: #60398e; }
.bg-obando-light .publisher-img-container { background-color: transparent; }
.bg-obando-light .subtitle + * img { filter: invert(70%); }
.bg-obando-light .navbar-dark .navbar-toggler-icon { filter: invert(1); }
.bg-obando-light .info-container :is(.under-image, .continue-from) { color: #242a3b; }
"""


def build(name):
    p = PALETTES[name]
    cls = f"bg-obando-{name}"
    head = (
        f"/* Obando {name.title()} for Kavita: matches the Obando UI 0.7.3 Jellyfin theme.\n"
        "   Outfit (Copyright 2021 The Outfit Project Authors) and IBM Plex Sans\n"
        "   (Copyright 2019 IBM Corp.) are embedded under the SIL Open Font License 1.1. */\n"
    )
    body = "\n".join(f"  --{k}: {v};" for k, v in variables(p).items())
    css = f"{head}{FONTS}\n\n:root .{cls} {{\n{body}\n}}\n{rules(cls, p)}"
    if name == "light":
        css += LIGHT_EXTRA
    out = HERE / f"obando-{name}.css"
    out.write_text(css, encoding="utf-8", newline="\n")
    print(out.name, len(css.encode()), "bytes")


if __name__ == "__main__":
    for n in PALETTES:
        build(n)
