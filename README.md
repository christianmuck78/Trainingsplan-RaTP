# Haltija

Trainingsapp (früher „RTP Trainingskalender“) als installierbare Web-App (GitHub Pages).

- `index.html` – die App
- `refresh.js` – holt über den Button oben rechts den aktuellen Stand direkt aus intervals.icu (nur lesen; Schlüssel nur auf dem Gerät)
- `ziele.js` – Notizen an Claude und Ziele (GPX-Auswertung), abgelegt im intervals.icu-Kalender
- `warum.js` – kurze Erklärung zu jedem Training („Warum?“), aus Tagestext und Woche
- `data/plan.json` – Trainingsplan, wird jeden Abend automatisch aktualisiert
- `sw.js`, `manifest.webmanifest`, `icons/` – Offline-Betrieb und Installation

Android: in Chrome öffnen → Menü → „App installieren“ bzw. „Zum Startbildschirm hinzufügen“.
