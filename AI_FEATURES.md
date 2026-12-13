# Divina Providența — grounded assistant, guided enquiries and optional OpenAI voices

**Scope:** A small noncommercial association site for seniors, volunteers, partners and supporters. The update keeps the existing standalone `index.html`, images, multilingual support and native device read-aloud controls.

## User friction and choices
1. **People cannot quickly find verified facts on a phone.** A nonintrusive “Întreabă Asociația” section after Services offers four immediate six-language FAQ answers and links back to site sections. Free-text questions use `/api/ask` only if the owner later configures `OPENAI_API_KEY`; missing or low-confidence facts receive a clear fallback. No live browsing or fabricated opening times, vacancies, dates or eligibility.
2. **Generic contact messages lack routing context.** The existing Formspree form now requests an enquiry category, concise useful follow-up context, at least one reachable phone/email, and explicit form consent. The route is deterministic, not AI-driven; personal enquiry content is NOT sent to the AI provider.
3. **Senior visitors may prefer warmer speech than local-device voices.** Existing free device speech remains the default. On approved *short assistant FAQ summaries*, visitors can opt in to OpenAI's `marin` or `cedar` synthetic voices, only after backend TTS is deliberately enabled.

**Not added:** Product recommendations, semantic vector search, dynamic profiling, automatic news generation, OCR. These do not solve a current bottleneck.

## Vercel configuration
Repository: `Nistorsf/DivinaProvidenta`. The existing `vercel.json` builds `dist` with static HTML/photos. The additional `api/*.mjs` files are Vercel Node.js Functions, with source data in `lib/approved-content.mjs`.

For safe initial deployment, **no API key is needed**. The four instant verified answers and smarter contact form work immediately. Free-text assistant falls back transparently. Existing `Ascultă` buttons use browser speech.

To enable paid AI later, visit Vercel Project Settings → Environment Variables and set:
- `OPENAI_API_KEY` = project-specific private key (**only in Vercel**, NEVER in GitHub or HTML).
- `AI_MODEL` = optional cheap text model, default `gpt-4o-mini`.
- `AI_TTS_ENABLED` = `1` only after approving text-to-speech API charges.
- `TTS_MODEL` = optional, default `gpt-4o-mini-tts`.

Select Preview first and redeploy; verify cost controls and privacy notice, then enable Production when approved. **ChatGPT Plus does not pay for OpenAI API requests**. These OpenAI voices are **API-generated voices, not an actual embedded ChatGPT session or the assistant's identical voice**. The built-in voices support Romanian, but quality should be tested with Romanian-language listeners.

**Security:** Approved public facts only; origin checks, input validation, source-ID allowlists, short request timeouts, no model browsing/tools, `store:false`, limited data sent, no-store Q&A, optional TTS off by default, short allowlisted server-side TTS scripts (no user text accepted). Both endpoints have best-effort per-instance request counters; they are NOT distributed abuse protection. Before turning on paid API access, configure Vercel WAF/rate limiting, project usage limits and spend alerts. Review personal-data and cookie disclosures and any relevant GDPR requirements before publishing enquiry enhancements.

**Audio behavior:** Click a quick-answer topic, choose **OpenAI — Marin** or **OpenAI — Cedar**, press **Ascultă**. The audio is generated only for reviewed public summary scripts. If TTS is disabled, the site falls back to the device's voice. The existing article read-aloud buttons stay independent and free. Some browsers require a fresh user interaction before starting audio.

## Quality gates
`node --test tests/assistant.test.mjs`

Tests cover six-language content, source URLs, deterministic retrieval, prompt input shape, cross-origin blocking, missing-key fallback, voice allowlist, disabled TTS, and both inline JavaScript scripts.

## Review checklist for PR
- Open Vercel Preview URL (do not merge first).
- Confirm images, language switch, `Noutăți`, support link, and native voice reading remain unchanged.
- Use the four quick FAQ buttons in Romanian and English, then switch all six languages.
- Try a made-up question; receive a fallback rather than a fabricated fact.
- Submit a **test enquiry only with permission**, verify Formspree receives `inquiry_type`, `routing_summary`, `contact_consent`.
- With no API key, try Marin voice: fallback to device voice.
- Only after explicit API account setup, test OpenAI speech in Romanian and check Vercel WAF and usage dashboard.

**This is a review branch, not an automatic production change.** Merge the PR after preview checks.
