# Come pubblicare Flusso su GitHub (gratis)

Tutto il progetto è già pronto e salvato con git. Mancano solo i passi che richiedono **il tuo account**.

## 1. Crea l'account (una volta sola)
1. Apri **Chrome o Edge** e vai su <https://github.com/signup>.
2. Email, password e un **nome utente** corto senza spazi (es. `mario-rossi-5g`): sarà nell'indirizzo del sito.
3. Completa il controllo anti-robot e inserisci il codice che arriva per email.

## 2. Crea il repository
1. Vai su <https://github.com/new>.
2. **Repository name:** `flusso-streaming` · **Public** · **non** spuntare "Add a README".
3. Premi **Create repository**.

## 3. Carica i file — scegli UNO dei due modi

**Modo A — un comando (consigliato).** Apri PowerShell nella cartella `flusso-streaming` e scrivi
(al posto di `IL-TUO-NOME` metti il tuo nome utente):

```powershell
powershell -ExecutionPolicy Bypass -File pubblica.ps1 -Utente IL-TUO-NOME
```

Si apre una finestra di GitHub: accedi e premi **Authorize**. Lo script mette anche il link giusto nel README.

**Modo B — dal sito, senza comandi.** Estrai `flusso-streaming-da-caricare.zip` (è nella cartella Download).
Nella pagina del repository vuoto clicca **uploading an existing file**, trascina **tutto il contenuto** della
cartella estratta (non la cartella stessa) e premi **Commit changes**.

## 4. Accendi il sito
Nel repository: **Settings → Pages → Branch: `main`, cartella `/ (root)` → Save**.
Dopo 1-2 minuti l'app è online su `https://IL-TUO-NOME.github.io/flusso-streaming/`.

## 5. Ultimi ritocchi
- Nel PDF (`docs/Flusso-progetto.pdf`) la copertina ha gli spazi per nome e link: scrivili a mano oppure
  chiedi di rigenerarlo con i tuoi dati.
- Sul telefono: apri il link in Chrome → menu ⋮ → **Installa app**.
