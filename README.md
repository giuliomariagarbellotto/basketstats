# Basket Stat Tracker

Web app per tracciare le azioni di un singolo giocatore di basket durante una partita.
Include timer, log eventi, box score, PIR Eurolega ed export in PDF/Word.

## Sviluppo locale
```bash
npm install
npm run dev
# apri l'URL mostrato in console (es. http://localhost:5173)
```

## Build
```bash
npm run build
npm run preview
```

## Deploy su Vercel (consigliato)
1. Crea un nuovo repo su GitHub e carica questa cartella.
2. Vai su https://vercel.com, crea un progetto collegandolo al repo.
3. Framework Preset: **Vite** (auto).
4. Clicca **Deploy**.

## Deploy su Netlify
1. Esegui `npm run build` (crea la cartella `dist/`).
2. Su https://app.netlify.com/drop trascina la cartella `dist/`.
3. Ottieni subito l'URL pubblico.

---

Se vuoi tracciare più giocatori o suddividere per quarti/OT, vanno aggiunte poche opzioni allo stato e all'UI.
