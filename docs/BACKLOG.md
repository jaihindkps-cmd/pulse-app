# Pulse backlog (prioritised)

Written from a code audit and public market research (Dec 2026). 🔒 = needs human approval (auth, security, schema, deploy, secrets) per `CLAUDE.md`.
Status today: stable signing key via CI cache, E2E-encrypted chat **text**, adaptive call bitrate, in-app update banner.

## Why these items (research)
- WhatsApp has ~3.3B and Telegram ~1B monthly users. Pulse cannot win on feature count alone; it should win on **trust, low-data call quality and India-first UX**.
- Signal's edge is default E2E encryption with minimal metadata; Telegram's is customisation, channels and 2 GB files.
- Meta reports AV1 needs at least 20% less bitrate than H.264 for the same quality in real-time calls; Google Meet tested AV1 down to about 40 kbps. Support depends on the phone, so it must be a preference with fallback.

## Items
1. 🔒 Encrypt photos and voice notes (extend `src/e2e.js`; Storage rules; key-loss UX). Biggest gap vs Signal.
2. 🔒 Disappearing messages (per-chat timer; field `expiresAt`; rules + cleanup).
3. 🔒 Edit message (`editedAt`; rules allow only the sender to edit own text within 15 min).
4. Forward message (client only: copy text to another chat, re-encrypted).
5. Call codec preference: use VP9/AV1 where `RTCRtpSender.getCapabilities` lists them and the device is not CPU-limited; fall back to the current H264 order. Needs a real-phone A/B test before merge.
6. 🔒 Push notifications (needs `google-services.json` and an FCM server key from the owner).
7. 🔒 Own TURN server credentials (owner supplies the key; store outside the repo).
8. Language consistency pass (decide Hindi-first vs English; one string table).
9. Split `src/app.js` (about 2300 lines) into modules without changing behaviour, with the smoke test as guard.
10. 🔒 Release build (minify, R8, signed AAB) for Play Store, see `docs/PLAY-STORE.md`.
