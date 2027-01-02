# ॥ श्री राधा ॥ ऑडिट टीम

8 जाँचकर्ता, एक Python फ़ाइल, **0 AI credit**। © 2026-2027 Kshiteesh Singh

| जाँचकर्ता | क्या देखता है |
|---|---|
| नाम प्रहरी | ऐप में "श्री राधा" नाम बना रहे |
| सुरक्षा | कोड में चाबी/पासवर्ड, खुले database नियम, http |
| कानून | शर्तें, निजता नीति, account मिटाना, झूठे दावे |
| Play Store | target version, खास permission |
| UI | भाषा, ज़ूम, बिना नाम के बटन/खाने/photo |
| Offline | service worker की गायब फ़ाइल, भारी फ़ाइलें |
| कोड | टूटी JSON/XML/Python/JS, अधूरा merge |
| Test | ऐप के अपने tests चलाना; न चलें तो साफ़ कहना |

- खुद चलाना: `python3 ops/audit/audit.py --run`
- GitHub पर: हर रविवार और हर pull request पर अपने-आप। नतीजा: Actions > team-audit > Summary
- 🔴 = ज़रूरी (check लाल), 🟡 = सुधार, ⚪ = कारण सहित माफ़
- माफ़ी: `ops/audit/accepted.txt` में `CODE path # कारण`
- सीमा: यह कोड देखता है। फ़ोन पर चलाकर देखना और नए सुझाव Claude या आप करते हैं।
