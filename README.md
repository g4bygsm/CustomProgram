# Pontaj ⏱

Aplicație React (Vite + TypeScript) pentru evidența orelor de lucru: te pontezi și te depontezi de pe telefon, iar orele, suplimentarele și soldul se calculează automat. Login cu Google, datele în Firebase (Firestore), găzduire pe Vercel.

## Funcționalități

- Buton **Pontează / Depontează** (pauza = golul dintre intervale).
- Introducere și corectare manuală pe orice zi, plus CO / CM / zi liberă și notițe.
- Normă 8h/zi, luni–vineri (configurabil). **Suplimentare** = peste 8h într-o zi lucrătoare + tot ce lucrezi în weekend sau de sărbători legale RO.
- Sărbătorile legale din România, calculate automat (inclusiv Paștele și Rusaliile ortodoxe).
- Login cu Google, cu opțiunea „Ține-mă minte”. Fiecare utilizator vede doar datele lui.
- Funcționează și offline: pontajul se sincronizează când revine internetul.
- Se instalează pe telefon ca aplicație (PWA).
- Export CSV pentru Excel, backup / import JSON.

---

## Setup Firebase (o singură dată, ~5 minute)

1. Intră pe https://console.firebase.google.com → **Add project** (Google Analytics nu e necesar).
2. **Build → Authentication → Get started → Sign-in method → Google → Enable** (alegi un email de suport) → Save.
3. **Build → Firestore Database → Create database** → alegi locația `eur3 (europe-west)` → **Start in production mode**.
4. În Firestore → tab-ul **Rules**, înlocuiește conținutul cu cel din [`firestore.rules`](firestore.rules) → **Publish**.
5. **Project settings (⚙) → General → Your apps → Web (`</>`)** → dai un nume și apeși Register (fără Hosting). Copiezi valorile din `firebaseConfig`.
6. Local: copiezi `.env.example` în `.env.local` și completezi valorile.

Configul web Firebase nu e secret: e public în orice aplicație web. Datele sunt protejate de regulile din `firestore.rules`.

## Deploy pe Vercel

1. Urci proiectul pe GitHub.
2. Pe https://vercel.com → **Add New → Project** → alegi repo-ul (Vercel detectează automat Vite).
3. La **Environment Variables** adaugi cele 6 variabile `VITE_FIREBASE_*` din `.env.local` → **Deploy**.
4. În Firebase → **Authentication → Settings → Authorized domains → Add domain** → adaugi domeniul de la Vercel (ex. `pontaj-xyz.vercel.app`). Fără pasul ăsta, login-ul cu Google dă eroarea `unauthorized-domain`.

## Pe telefon

Deschizi link-ul de la Vercel și te loghezi cu Google, apoi:
- **iPhone (Safari):** Share → *Add to Home Screen*
- **Android (Chrome):** meniul ⋮ → *Add to Home screen* / *Install app*

## Dezvoltare locală

```bash
npm install
npm run dev
```

Fără `.env.local`, aplicația pornește în **mod local** (fără login, datele rămân în browser).
