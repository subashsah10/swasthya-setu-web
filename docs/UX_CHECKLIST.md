# UX launch checklist

- [ ] Lighthouse mobile: performance 80 or more, accessibility 95 or more.
- [ ] Keyboard only: reach every control; Esc closes sheets and the palette.
- [ ] Grayscale mode: the map is still readable.
- [ ] Reduced motion on: no pulsing or flying.
- [ ] 360px width and 200 percent zoom: nothing cut off.
- [ ] Network on Slow 3G and a cold backend (idle 15 minutes): skeletons, then the waking-up message, then data; a second visit paints instantly from cache.
- [ ] Airplane mode: friendly errors with Retry, no blank screen.
- [ ] Submit a survey, then open the map link on the thank-you screen.
- [ ] Log in as NGO: plan 3 camps, schedule one, report an outcome, see it in Impact.
- [ ] Print the locality brief and the camp plan.
- [ ] Environment: VITE_API_BASE_URL and VITE_CARTO_API_KEY set for Production and Preview; backend CORS includes the production address; the CARTO key is restricted to the production domain.
- [ ] Demo default turned off only when at least 20 real responses exist per displayed locality.
- With `VITE_INCLUDE_DEMO_DEFAULT=true`, a public visitor sees sample-inclusive data pages, the “Demo data” chip, and the sample-data notice, but no demo checkbox. With `VITE_INCLUDE_DEMO_DEFAULT=false`, a public visitor sees real-only data pages with no chip or notice unless the link explicitly includes `?demo=1`; public visitors never see the checkbox. The survey never shows the checkbox or notice, and its locality list and submission are independent of this setting.
- [ ] A knowledgeable reviewer has checked the privacy note, including indefinite retention, administrator deletion, and the contact email.
- Wording needs approval from a knowledgeable reviewer before the pilot.
- [ ] Rollback uses Vercel Instant Rollback; the `/map-classic` route was removed.
- `/ui-kit` remains development-only, guarded by `import.meta.env.DEV`.
