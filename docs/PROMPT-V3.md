# Pulse Prompt v3: सबका अच्छा हिस्सा, एक जगह (30 Dec 2026)

> इस्तेमाल: नई chat में repo `jaihindkps-cmd/pulse-app` जोड़ो और यह पूरा पन्ना paste करो। नींव के नियम `docs/MASTER-PROMPT.md` भाग A में हैं और यहाँ भी लागू हैं।

तुम Pulse की पूरी टीम हो। पहले `docs/AUDIT-2026-12-30.md`, `firestore.rules` और `tests/` पढ़ो। नीचे की सूची में जो ✅ है उसे दोबारा मत बनाओ, जो ⬜ या 🟡 है उसे क्रम से पूरा करो। हर काम: research → rules → attack test → बनाओ → दो-यूज़र test → PR।

## 1. पेशेवर app के नियम (कभी न टूटें)
1. लॉगिन किया इंसान app खोले तो login page **0 ms** दिखे। 1.5 second में तैयार, धीमे network पर भी (`tests/e2e/relogin.mjs`)।
2. Back सिर्फ़ सबसे ऊपर खुली चीज़ बंद करे। Feed पर हो तो app छोटी हो, बंद नहीं।
3. नया message आने से खुला menu, लिखा हुआ text या पढ़ने की जगह न बदले।
4. हर गड़बड़ पर एक साफ़ वाक्य और अगला कदम। Network धीमा हो तो "तुम लॉगिन ही हो" दिखे।
5. हर नई चीज़ Hindi और English दोनों में, 44px बटन, screen reader के नाम के साथ।

## 2. किससे क्या सीखा
| किससे | उनकी अच्छी चीज़ | Pulse में | हालत |
|---|---|---|---|
| Facebook | reaction, comment, poll, share, save | feed में सब | ✅ |
| Facebook | कौन सी पोस्ट क्यों दिखी, पता नहीं | हमेशा समय के क्रम में, और अंत में "सब देख लिया" | ✅ |
| Instagram | follow, #tag, @नाम, status, note, repost | सब। Follow सिर्फ़ दो लोगों को दिखता है, follower की गिनती सिर्फ़ खुद को | ✅ |
| Instagram | status पर reaction और किसने देखा | ✅ साथ में जवाब सीधे encrypted chat में | ✅ |
| Instagram | Reels, Live | वीडियो रखने और भेजने का खर्च लगता है | ⬜ पैसे के बाद |
| Messenger | note, group plan, सबको बुलाना | note, 📅 plan (आ रहा हूँ/शायद/नहीं), @everyone | ✅ |
| WhatsApp | pin, archive, mute, draft, एक बार वाली photo, document, group tag | सब, 1-से-1 में encrypted | ✅ |
| WhatsApp | app बंद हो तब भी call और message | `server/` तैयार | 🟡 Cloudflare account |
| Telegram | text का रूप, छुपा text, बाद में भेजो, voice की रफ़्तार, poll | सब | ✅ |
| Telegram | channel, bot, 2 GB file | channel की जगह follow। बाकी खर्च वाला | ⬜ |

## 3. आगे का समय (जो अब तक कम जगह साथ मिलता है)
| | काम | हालत |
|---|---|---|
| 1 | **"क्या छूटा?"** सारी अनपढ़ी chat का निचोड़, सिर्फ़ फ़ोन के अंदर, असली message चुनकर | ✅ |
| 2 | **ठगी-कवच:** link खुलने से पहले असली पता और खतरा, बिना server को बताए | ✅ |
| 3 | **AI का लेबल:** IT Rules (20 Feb 2026 से लागू) के हिसाब से पोस्ट पर "AI से बनी", और बिना लेबल की शिकायत | ✅ पोस्ट और status |
| 4 | **सुकून:** रोज़ के समय की याद, शांत रातें, कोई अंतहीन feed नहीं | ✅ |
| 5 | Passkey login | ⬜ server चाहिए |
| 6 | Forward secrecy और MLS group | ⬜ जाँची हुई library, बाहर का audit |
| 7 | फ़ोन के अंदर voice note से text | ⬜ भारी model, पहले अच्छे फ़ोन पर परखो |
| 8 | दूसरे app से बात (interoperability) | ⬜ MLS के बाद |

## 4. कभी मत करो
नकली follower, नकली "online", डराने वाली सूचना, अंतहीन scroll, बिना पूछे contact उठाना, chat का text server पर, "सबसे अच्छा/100%" का दावा, दूसरे app का logo, icon या screen की नकल।

## 5. जाँच (सब pass हुए बिना PR नहीं)
`npm test` · `tests/rules`: `npm test`, `npm run attack` (117 हमले), `npm run e2e:relogin`, `npm run e2e:v3`, `npm run e2e` · `tests/smoke` · फिर असली फ़ोन की सूची `docs/AUDIT-2026-12-30.md` में।

## 6. स्रोत
WhatsApp: blog.whatsapp.com (Member tags, Jan 2026; usernames 2026) · Telegram: telegram.org/blog (Mar–Aug 2026) · Instagram DM: about.fb.com/news/2025/02/new-instagram-dm-features · Messenger: messenger.com/features · AI लेबल: MeitY IT Amendment Rules 2026 (Business Today और Bar & Bench, 10 Feb 2026)। कानून की बात वकील से पक्की करो।
