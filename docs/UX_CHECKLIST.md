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
- [ ] A knowledgeable reviewer has checked the privacy note, including indefinite retention, administrator deletion, and the contact email.
- [ ] Rollback known: Vercel Instant Rollback.
