# Wedding Design 01 — Cinematic Floral Luxury (Stova Media Template)

A reusable, client-ready interactive wedding invitation template built with vanilla HTML, CSS, and JavaScript.  
Every client detail, date, function, gallery photograph, audio track, and media path is controlled from **`wedding-data.json`**.  
To build a new client site, **do not modify the design (`index.html`, `css/style.css`, `js/script.js`)**—simply duplicate this folder, replace the client media in `assets/`, and update `wedding-data.json` (see `CLIENT-ORDER-FORM.md`).

---

## Project Structure

```text
Wedding-Design-01-Floral-Luxury/
├── index.html                  # Fixed 7-section luxury layout & Pull-to-Reveal tassel
├── wedding-data.json           # CENTRAL CLIENT CONFIGURATION FILE
├── CLIENT-ORDER-FORM.md        # Copy-paste intake form for new wedding clients
├── README.md                   # Template cloning & customization guide
├── css/
│   └── style.css               # Floral Ivory Luxury design system
├── js/
│   └── script.js               # Dynamic JSON hydration, video reveal, tassel drag, carousels
└── assets/
    ├── opening-video.mp4       # Opening doors video (or client-specific video)
    ├── opening-poster.jpg      # Exact first frame of opening-video.mp4
    ├── background.jpg          # Floral arch panel background
    ├── music/
    │   └── wedding-melody.mp3  # Looping background music
    └── photos/                 # Couple gallery photographs
```

---

## Launching a New Client Site (3 Steps)

1. **Duplicate Folder:** Copy `Wedding-Design-01-Floral-Luxury/` to a new folder (e.g. `Client-Groom-Bride/`).
2. **Swap Assets:**
   - Drop couple photos into `assets/photos/`
   - *(Optional)* Replace `assets/music/wedding-melody.mp3`, `assets/opening-video.mp4` (and extract frame 0 to `assets/opening-poster.jpg`), or `assets/background.jpg`.
3. **Update `wedding-data.json`:**
   - Fill in names, parents, dates (`YYYY-MM-DD`, weekdays auto-calculate), `functions[]`, `story.gallery[]`, `reception`, `location`, and family `closing.whatsapp`.

---

## Running Locally

Serve the folder over HTTP (required to fetch `wedding-data.json`):

```bash
npx serve .
# or with Python:
python -m http.server 4175
```
