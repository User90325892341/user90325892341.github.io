# Dhilan Saluja — Personal Website

Bespoke static personal website styled as an **Earth-to-Orbit Field Monograph** (with switchable **Field Survey** archival light and **Observatory** dark themes).

## Structure

- `index.html` — Semantic editorial layout covering Research & Work dossiers (Harvard & Smithsonian CfA, Well Water Finders / Water for Earth, St. Mark's Sustainable Rocketry, Project Green Schools), `dhilan.talks` YouTube spotlight, Education, Honors, Capabilities, and Contact.
- `styles.css` — Handcrafted CSS architecture using `Newsreader`, `Instrument Sans`, and `IBM Plex Mono`, hairline grid rules, and responsive breakpoints.
- `app.js` — Zero-dependency vanilla JS for the interactive altitude spectrum schematic, theme switcher, discipline filters, expandable field notes, live Dallas clock, and copy-email control.
- `favicon.svg` — Custom geometric orbital crosshair mark.

## Local Preview

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000`.
