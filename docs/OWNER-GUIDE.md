# Pulse — मालिक की गाइड (Owner guide)

## रोज़ के काम
| काम | कहाँ |
|---|---|
| रिपोर्ट देखना, बैन करना | `/admin.html` → Reports (owner अकाउंट से Google sign-in) |
| किसी डिवाइस पर Pulse लॉक / डेटा मिटाना / app हटाने का अनुरोध | `/admin.html` → Devices |
| कुल यूज़र, रिपोर्ट गिनती | Pulse app → Me → Creator Panel |
| नया वर्ज़न डालना | `git push`, फिर GitHub → Actions → चलाओ (वेब + APK + rules साथ में deploy होते हैं) |

## क्या कर सकते हो और क्या नहीं
- **Lock:** उस फ़ोन पर Pulse बंद हो जाता है, sign-out हो जाता है।
- **Wipe:** फ़ोन का local डेटा मिटता है। Cloud डेटा (प्रोफ़ाइल, पोस्ट) Firebase में रहता है। यूज़र खुद "Delete account" से उसे मिटा सकता है, और "Download my data" से कॉपी ले सकता है।
- **Remove app:** wipe + Android का "Uninstall?" डायलॉग। यूज़र को OK दबाना ही पड़ेगा। यह कोई भी ऐप चुपचाप नहीं कर सकता।
- आदेश तब लगते हैं जब उस फ़ोन पर app खुला हो और इंटरनेट हो।
- बैन: Firebase console → Firestore → `bans` → document ID = यूज़र का uid। या admin पेज के "Ban user" से।

## सुरक्षा
- असली सुरक्षा Firestore rules (`firestore.rules`) में है। Client का कोड कोई भी पढ़ सकता है, उसे छुपाया नहीं जा सकता।
- Rules का टेस्ट: `tests/rules` में `npm test` (सही काम चलें), `npm run attack` (70 हमले रुकें), `npm run e2e` (दो यूज़र, दो browser)। GitHub पर `Rules tests` workflow rules बदलने पर अपने-आप चलता है।
- कोई API key, पासवर्ड या मालिक का ईमेल कभी किसी बाहरी जगह मत भेजो।

## अभी की सीमाएँ (Spark plan)
- App बंद होने पर notification नहीं, जब तक नीचे वाला छोटा server चालू न हो।
- Free TURN अस्थिर है। कॉल न जुड़े तो paid TURN लगाओ।
- Auto-ban और server-side moderation: server चाहिए। (गुमनाम हिस्से में uid अब random id के पीछे छुपा है।)
- APK में Google login: Firebase में SHA-1 जोड़ना होगा।
- Privacy/Terms text वकील से जँचवाओ (DPDP Act, 18+ नियम, रिमोट wipe की सहमति)।

## असली फ़ोन पर जाँचने की सूची (हर release से पहले)
1. दो फ़ोन: Private Talk → टेक्स्ट → voice note → voice call → masked video।
2. Mask: पलक झपकना, सिर घुमाना, लाइट कम करना — चेहरा कभी कच्चा न दिखे।
3. Minimize: कॉल छोटी करके चैट/दूसरे टैब में जाना।
4. Screenshot-block: talk के दौरान screenshot काला आए।
5. Admin पेज: Google login, Lock, Unlock।
6. Install बैनर (Chrome), ऑफ़लाइन खोलना।

## सिर्फ़ मालिक कर सकता है (इसी क्रम में)
1. **Saathi का online AI:** reCAPTCHA Enterprise key। कदम `docs/AI-SETUP.md` में।
2. **APK की पक्की चाबी:** GitHub → Settings → Secrets → Actions में `PULSE_KEYSTORE_B64`, `PULSE_KEYSTORE_PASSWORD`, `PULSE_KEY_ALIAS`। चाबी एक बार बनाओ और दो जगह संभालकर रखो: खो गई तो पुराने फ़ोन पर update नहीं जाएगा।
   ```
   keytool -genkeypair -v -keystore pulse.jks -alias pulse -keyalg RSA -keysize 4096 -validity 10000
   base64 -w0 pulse.jks        (यही PULSE_KEYSTORE_B64 है)
   ```
3. **बंद app पर notification और भरोसेमंद call:**
   - Firebase console → Project settings → Android app `google-services.json` → GitHub secret `GOOGLE_SERVICES_JSON`।
   - Google Cloud → IAM → नया service account, सिर्फ़ दो role: "Firebase Cloud Messaging API Admin" और "Cloud Datastore User" → JSON key।
   - Cloudflare (मुफ़्त account): `cd server`, `npx wrangler login`, `npx wrangler secret put SA_JSON`। Call के लिए Cloudflare Realtime → TURN key → `TURN_KEY_ID`, `TURN_KEY_TOKEN` भी secret में। फिर `npx wrangler deploy`।
   - जो पता मिले उसे `public/firebase-config.json` में `"server": "https://..."` लिखो।
4. **शिकायत का संपर्क:** एक support email चुनो (अपना निजी email नहीं), वह privacy और security page पर लगेगा।
5. **वकील** से Terms/Privacy, और 10,000 यूज़र से पहले बाहर की security company से audit।

JSON key, keystore या password कभी repo या chat में मत डालो।

## Maalik console (v4, 2 January 2027)
App me **Me > Owner console**, ya computer par `https://pulse-704e7.web.app/admin.html`.
- **Team:** Gmail daalo, role chuno. Saathi maalik: shikayat, pehchan jaanch, Premium, errors. Moderator: sirf shikayat. Ban, phone, team aur Controls sirf tumhare.
- **Controls:** sabko soochna, kisi hisse ko band karna, maintenance, purana app rokna.
- **History:** kisne kya kiya. Ise koi mita nahi sakta.
Nakal ki rok aur kanooni kadam: `docs/OWNERSHIP.md`. Lambi umar ki yojana: `docs/LONG-LIFE.md`.
