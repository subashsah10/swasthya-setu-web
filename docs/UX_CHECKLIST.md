# UX launch checklist

Run these checks on the Vercel preview of the merged release.

- [ ] Lighthouse mobile: performance 80 or more; accessibility 95 or more.
- [ ] Keyboard only: reach every control; Escape closes sheets and the command palette; focus returns to the opener.
- [ ] Grayscale display: map meaning remains clear through shapes and labels, not colour alone.
- [ ] Reduced motion: pulsing and flying stop.
- [ ] At 360px width and 200% zoom, no content or controls are cut off.
- [ ] Slow 3G with a cold backend after 15 minutes: skeletons appear, then the waking message, then data; a repeat visit paints from cache.
- [ ] Airplane mode: errors offer Retry and no route becomes a blank screen.
- [ ] Submit a survey and follow its thank-you map link.
- [ ] As an NGO, plan three camps, schedule one, report an outcome, and confirm it appears in Impact.
- [ ] Print a locality brief and a camp plan.
- [ ] Confirm `VITE_API_BASE_URL` is set for Vercel Production and Preview, and backend CORS includes the production address.
- [ ] Keep demo data enabled until at least five real responses exist for every locality to be shown and your own test submissions are removed. If switching the Vercel production default off, set `VITE_INCLUDE_DEMO_DEFAULT=false`; make the matching Flutter default change at the same time. Keep the visible demo chip while demo data is enabled.
- [ ] Verify rollback by locating the last good Vercel deployment and its Instant Rollback action. Keep `/map-classic` as the in-app fallback until the new map is accepted.
- [ ] Before public Flutter APK release, have a native speaker review Kannada and Hindi survey wording and the new English-only v2 strings.
