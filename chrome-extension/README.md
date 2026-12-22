# Travel Data Helper (Firefox, Chrome and Edge extension)

- **Data estimate:** pick a destination, days and how you use your phone → estimated GB for the trip, with a link to eSIM plans for that place.
- **iPhone eSIM check:** pick the model and where it was bought. The answer is worked out inside the extension, from what Apple publishes.
- **New time zone reminder (off by default):** tick it and the extension remembers your current time zone; when your computer switches to a new one, it shows one notification per zone.
- English, Spanish and Chinese.

**Privacy:** the extension collects and sends nothing. Your choices stay in the browser's local storage. It makes no network requests; our website opens only when you click a link or a reminder. Those links carry a campaign tag saying "browser extension", and nothing about you or your choices except the destination page you asked for.

Permissions: `storage` (your last choices), `alarms` (hourly time zone check, only when the reminder is on), `notifications` (the reminder).

Same folder for every browser (Firefox 140+, Chrome / Edge 121+). Plain JavaScript, no build step, nothing minified.

- Firefox: `about:debugging` → This Firefox → Load Temporary Add-on → `manifest.json`
- Chrome / Edge: `chrome://extensions` → Developer mode → Load unpacked → this folder

MIT licensed.
