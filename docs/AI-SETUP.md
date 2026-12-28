# Saathi ka online AI chalu karna (ek baar, ~5 minute, muft)

2 नवंबर 2026 से Google ने Firebase AI Logic पर **App Check ज़रूरी** कर दिया है। इसके बिना Gemini की हर कॉल रुकती है। Saathi का अपना (फ़ोन वाला) दिमाग इसके बिना भी चलता है।

1. console.cloud.google.com → project **pulse-704e7** → search में "reCAPTCHA" → माँगे तो reCAPTCHA Enterprise API **Enable**।
2. **Create key** → Platform: **Website** → Domains: `pulse-704e7.web.app`, `pulse-704e7.firebaseapp.com`, और Android ऐप के लिए `localhost` → "Use checkbox challenge" **बंद** → Create → **Key ID** कॉपी करो।
3. console.firebase.google.com → pulse-704e7 → Security → **App Check** → Apps → web app → **reCAPTCHA Enterprise** → वही Key ID → Save।
4. Key ID को `public/firebase-config.json` में जोड़ो: `"recaptchaKey": "यहाँ"` और deploy करो। (यह key गुप्त नहीं है। Firebase की secret key कभी यहाँ मत डालो।)

**`localhost` के बारे में:** Android ऐप अंदर से `https://localhost` पर चलता है, इसलिए यह चाहिए। Google production key में localhost की सलाह नहीं देता, क्योंकि कोई अपने कंप्यूटर से भी token ले सकता है। हमारी दूसरी रोक यह है कि AI सिर्फ़ login किए यूज़र को मिलता है। Play Store पर आने के बाद Play Integrity लगाकर localhost हटा दो।

**जाँच:** Saathi से पूछो "Python mein list aur tuple ka fark batao"। ऊपर "AI online ✦" आना चाहिए।
