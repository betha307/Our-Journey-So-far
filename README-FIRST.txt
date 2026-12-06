THE BEAUTIFUL ACCIDENT — AN ARCHIVE OF US
3D DIGITAL MEMORY CAPSULE · QUICK START

WHAT THIS VERSION CONTAINS
- index.html + styles.css: complete responsive archive and visual design
- js/scene.js: actual Three.js / WebGL scene (3D memory core, signal rings, architecture-inspired wireframe, nodes and particles)
- js/app.js: chapter reveals, scroll progress, audio visualizer, interactive postscript
- assets/: all eight original photographs/audio/video files, including the new TikTok DM screenshot
- gift-card.html: premium printable QR invitation
- make_qr.py: local QR generator (run only after the final site URL exists)
- MASTER-PROMPT-v2.txt: full creative and technical brief

QUICK PREVIEW ON YOUR COMPUTER
Because Three.js uses JavaScript modules, do not double-click index.html (file://). Start a local server:

  cd Mamaye_Archive_3D
  python -m http.server 8000

Then open:
  http://localhost:8000

The 3D scene loads Three.js 0.187.0 from jsDelivr. Your computer needs an internet connection for the 3D canvas. If WebGL or the CDN fails, the story, photos, audio and video remain readable and usable with the visual fallback.

FAST FREE DEPLOYMENT — NETLIFY DROP
1. Extract this project ZIP.
2. Open https://app.netlify.com/drop
3. Drag the extracted Mamaye_Archive_3D folder into the Drop area. The folder contains index.html at its root; no build step is needed.
4. Copy the HTTPS URL ending in netlify.app.
5. Generate the final QR code:

  python -m pip install "qrcode[pil]"
  python make_qr.py "https://YOUR-SITE.netlify.app"

6. The script creates qr-code.png in this folder. Open gift-card.html in your browser; the card will show the QR image. Print it on A5 landscape or scale to 5x7 inches. Scan the QR with a second phone before gifting.

IMPORTANT: QR CODE AND PRIVACY
The QR code is a doorway, not a lock. Anyone who gets the URL or scans the code may be able to open the site. The page requests search engines not to index it, but noindex is not password protection. Netlify Free is currently $0, but a deployed URL should be treated as shareable unless real access control/encryption is separately added. Publish the personal screenshot, photos and original voice note only if you are comfortable with that. For a truly offline/private presentation, keep the folder locally and open it via a local server on a device you control; that is not a remotely shareable QR experience.

TIMELINE DETAILS INCLUDED
- First direct message: February 17, 2022 · 6:55 PM (from your original screenshot)
- First proposed meeting: ሰኔ 4, 2014 E.C. / June 11, 2022. The handwritten “May 11” in the calendar image is clarified as your mistaken Gregorian annotation.
- Actual first meeting: Saturday, May 21, 2022 / ግንቦት 13, 2014 E.C. at Bar Centro, Piassa, after 11:30 AM and just before midday.
- Mystery photo: 1:32 AM only; date omitted because 12-04-2022 can be read in more than one format.
- First voice note: date not assigned.

FINAL CHECKLIST
[ ] Run local server and open site in Chrome/Firefox/Safari
[ ] Check 360px / 390px / 430px mobile widths and desktop
[ ] Confirm original DM screenshot is legible and not cropped awkwardly
[ ] Confirm calendar text and proposed-date wording
[ ] Confirm meeting date/location wording: Bar Centro, Piassa; May 21, 2022 / Ginbot 13, 2014 E.C.
[ ] Play the original Amharic voice note manually; check sound on phone
[ ] Play the video manually; check poster and controls
[ ] Check all photos and the first joined-hands photograph
[ ] Test reduced-motion mode and WebGL fallback
[ ] Check CDN/3D works on mobile data and Wi-Fi
[ ] Decide whether the materials are suitable for a hosted link
[ ] Generate QR from the actual hosted URL, print, and scan it with another phone

No paid framework, API, analytics, account, database or external font is required. The 3D renderer itself is an open-source Three.js module served through a free CDN.
