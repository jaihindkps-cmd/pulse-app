# 50+ saal chalne ki yojana

Koi 50 saal ki guarantee nahi de sakta: phone, browser, kanoon sab badlenge. Isliye Pulse aisa bana hai ki **har hissa bina baaki ko tode badla ja sake**.

| Kya badlega | Pulse me aaj kya hai |
|---|---|
| Taale kamzor honge (quantum computer) | Har naya message do taalon me: aaj ka ECDH P-256 aur ML-KEM-768 (NIST FIPS 203). Roop ka number message me likha hai (`e2e1`, `e2e2`), isliye `e2e3` jod sakte hain aur purane message phir bhi khulenge. |
| Purana app naye ke saath na chale | `LEVEL` (`src/remote.js`). Console > Controls se purane app ko update maangne par laga sakte ho. |
| Koi hissa bigde | Console se wo hissa band, baaki app chalta rahe. |
| Firebase band ya mehnga ho | Data ke naam aur niyam `firestore.rules` me ek jagah. User apna data download kar sakta hai. Badalna pade to server ka hissa alag hai, par ye bada kaam hoga. |
| Code samajhne wala badle | Saada JavaScript, koi bhaari framework nahi, har file ke upar uska kaam, aur tests jo purana kaam tootne nahi dete. |

## Abhi kya quantum-safe NAHI hai
Group message, calls, login, aur pehle ke message. `@noble/post-quantum` library ka swatantra audit nahi hua, isliye wo purane taale ke saath lagi hai, uski jagah nahi.

## Saal me ek baar (January)
1. `npm outdated`, security advisories, aur Firebase ki band hone wali suvidhayein dekho.
2. NIST / Signal ne taala badla ho to naya roop jodo.
3. Backup se naye phone par chat kholkar dekho. Signing key aur passwords ki copy jaancho.
4. Kanoon (DPDP, IT Rules) aur Play Store ke niyam.
5. Har 3 saal me bahar ke insaan se security audit.

## Maalik ke baad
Ek bharose ka vaaris likhit me chuno: GitHub, Firebase, domain, signing key kahan hai. Google "Inactive Account Manager" laga do.
