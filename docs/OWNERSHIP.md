# Maalikana hak aur nakal ki rok (2 January 2027)

**Maalik:** Kshiteesh Singh. Akela banane wala, akela maalik. Kisi company ke liye nahi.

## App ke andar kya laga hai
| Cheez | Kaise |
|---|---|
| Hamesha ka maalik | Ek hi verified Gmail (code me sirf uska SHA-256). Koi team member, koi database entry ise badal nahi sakti. |
| Saathi maalik, moderator | Maalik console > Team se jodta hai. Hatate hi adhikar khatam. Ban, phone wipe, team aur switch sirf maalik ke paas. |
| Itihaas | Console ka har kaam `audit` me darj. App se koi mita nahi sakta. |
| Nakli website | `src/guard.js`: doosre pate par app nahi khulta. |
| Naam | LICENSE, app ka footer, Terms, aur har bundle ki pehli line. |

## Sach
Website ka code har browser tak pahunchta hai, isliye koi bhi website "nakal-proof" nahi hoti. Idea par copyright nahi milta, code aur design par milta hai.
Asli suraksha: users ka data aur adhikar server par band hain, isliye code ki nakal se na users milte hain na data.

## Tumhe kya karna hai
1. **Copyright darj karao** (copyright.gov.in, Form XIV, "literary work", software). Source code ke pehle 10 aur aakhri 10 panne lagte hain, fees lagbhag ₹500. Copyright banate hi mil jaata hai; registration adaalat me saboot hai. Aadhaar sirf usi sarkari site par, khud daalo. Chat, app ya GitHub me kabhi nahi.
2. **Naam ka trademark:** "Pulse" aam shabd hai. Bade launch se pehle ipindia.gov.in par khojo; shayad "Pulse" ke saath koi apna shabd jodna pade.
3. **Naukri ke niyam:** apni company ke conduct aur IP niyam dekho. Pulse office ke samay, laptop ya email se mat banao. Kamai shuru karne se pehle likhit anumati ya vakil ki salah lo.
4. **GitHub repo private karo** (neeche ka kram zaroori hai).
5. **API key par taala:** Google Cloud Console > Credentials > Browser key > Website restrictions me sirf `pulse-704e7.web.app/*`, `pulse-704e7.firebaseapp.com/*`, `localhost/*` (Android app ke liye). Ise badalne ke baad website aur APK dono me login karke dekho.
6. Keystore aur passwords ki do copy: ek ghar par, ek bharose ke insaan ke paas band lifafe me.

## Repo private karne ka kram
Repo abhi khula hai. Seedha private kiya to APK/EXE ke download aur app ka update check band ho jaayega. Isliye:
1. Ek khaali public repo banao, sirf downloads ke liye (jaise `pulse-downloads`), aur usme likhne ka token secret me daalo.
2. Workflows aur `src/update.js`, `src/remote.js` ka pata us repo par badlo, naya APK nikalo, aur purane users ko us par aane do.
3. Uske baad `pulse-app` ko private karo.
Jo log pehle copy le chuke hain unki copy wapas nahi aati, par LICENSE unhe istemal ka hak nahi deta.

Ye kanooni salah nahi hai. Darj karne se pehle IP vakil se ek baar baat kar lo.
