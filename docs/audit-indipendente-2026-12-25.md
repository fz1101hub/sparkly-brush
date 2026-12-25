# Audit indipendente del 25 dicembre 2026 — tutti i rami

**Ramo delle correzioni:** `ccr-2641c3c7-7vb0o0` (PR #12 verso `main`).
**Metodo:** sei revisioni separate (Bluetooth e sessioni; archivio e backup; logica e premi; schermate e accessibilità; testi nelle otto lingue; piattaforma e CI), ognuna sul codice e non sui rapporti precedenti. Ogni rilievo è stato riverificato prima di correggerlo; quelli sui dati hanno un test di regressione. Gli altri rami sono stati letti e confrontati, senza modificarli.
**Limiti:** nessun manico HX6322/04, nessun iPhone o Android fisico, nessuna build iOS. I testi di salute e le traduzioni non sono stati validati da un dentista o da madrelingua.

## Esito in breve

- Il ramo della PR #12 è molto più sicuro di `main`: su `main` restano difetti che fanno perdere o contare due volte i dati (§3). Conviene unire la PR #12 presto.
- I difetti più gravi trovati su questo ramo erano sui **dati**: spazzolate contate due volte o perse, una lettura fallita che poteva azzerare un archivio, il backup di famiglia che cambiava i dati prima di averli controllati tutti. Sono corretti.
- Nessun segreto trovato nel codice o nella storia dei rami.
- Avvisi di sicurezza: da 1 critico e 7 alti di produzione a **2 moderati**, entrambi in strumenti di build.

## 1. Che cosa è stato corretto

### Spazzolate e Bluetooth
- Una sola spazzolata quando il collegamento cade prima della fine, il telefono resta bloccato o timer e manico si sovrappongono.
- Un manico mai sincronizzato non riporta più, come nuove, le spazzolate già contate dal vivo.
- Collegamento perso durante le prime letture: l'app non resta più «pronta». Il collegamento automatico non chiede permessi e non va in ciclo.
- Passaggio del manico tra fratelli e reset di fabbrica: contatori letti dall'archivio, niente doppio accredito.
- «Fratelli insieme»: pausa fuori dall'app, schermo acceso, nuovo tentativo senza doppio accredito.

### Archivio e backup
- Una lettura fallita non diventa più un archivio vuoto che il salvataggio successivo scrive sopra quello vero (preferenze, extra, villaggio, apparecchio, premi, creature, collaudo).
- Un salvataggio non riuscito mostra un messaggio.
- Ogni sessione conserva il proprio fuso orario: un viaggio non toglie più monete, giorni perfetti e serie.
- Backup di famiglia: ogni bambino è controllato prima di cambiare qualcosa; le copie automatiche si aprono e si condividono dall'app; i database non sono più esposti nell'app File di iOS.
- Rapporto per il dentista e CSV sull'archivio completo (prima solo 120 sessioni).

### Schermate e accessibilità
- Contrasto leggibile nei sei temi: in Arcade, Cosmo e Sottomarino c'erano testi quasi invisibili sulle schede chiare (collezione, tana, missioni, area genitori, collaudo).
- Avvio guidato, buonanotte e controllo genitori scorrono sugli schermi piccoli; le etichette lunghe vanno a capo.
- Conferma prima di togliere una voce dal libretto dentale o il messaggio vocale.
- Creature intere nelle caselle; nomi di creature, oggetti e missioni tradotti nella ricompensa.
- Su iOS i due pesi del carattere Nunito si vedevano uguali: ora hanno nomi distinti.

### Testi, promemoria, piattaforma
- 508 testi rivisti nelle otto lingue, più plurali e frasi che non corrispondevano a ciò che l'app fa.
- Promemoria programmati per due settimane invece di sei giorni, entro il limite di iOS.
- Android: hardware facoltativo, icone di notifica e a tema, controllo dei permessi sensibili nell'APK. `SYSTEM_ALERT_WINDOW` è ammesso solo nella build di sviluppo, dove lo aggiunge il modello di Expo; nella release resta un errore.
- Expo SDK 57.0.34 e pacchetti collegati (`expo-doctor` 21/21).

## 2. Controlli eseguiti sul ramo corretto

| Controllo | Esito |
|---|---|
| TypeScript e lint | verdi, zero avvisi |
| `pnpm test` | 110 file, 689 test verdi |
| `pnpm test:i18n` | 116 test verdi |
| `pnpm test:stress` | verde |
| Percorsi funzionali nel browser | 43/43 |
| Accessibilità axe (WCAG 2.x A/AA) | 21/21, con sei schermate in più per ogni tema |
| Misura del contrasto su 6 temi | resta una stella decorativa in Home |
| Export web, iOS, Android | riusciti |
| `expo-doctor` | 21/21 |
| `pnpm audit` | 2 moderati (`minimatch` in `@expo/fingerprint`) |

I percorsi nel browser usano gli export web statici, non il server di sviluppo usato dalla CI.

## 3. Gli altri rami

Nessun ramo è stato modificato o cancellato: la decisione spetta al proprietario.

| Ramo | Stato | Consiglio |
|---|---|---|
| `main` (`a7769e3`) | Difetti sui dati riprodotti: app bloccata su Android dopo un ripristino interrotto; backup rifiutato dopo un cambio di fuso; backup manomesso che inserisce un TRIGGER; «Elimina storico» che perde il cursore; doppio accredito; prima sincronizzazione senza `40d2`; sessioni perse in modalità demo. 2 avvisi critici e 45 alti. | Sostituire unendo la PR #12 |
| `feature/proposed-functions` (PR #11) | 4 commit propri; unirlo darebbe conflitti in 15 file e 45 errori TypeScript. Le parti utili sono state riportate qui. | Chiudere, poi cancellare |
| `feature/ordinary-themes` (PR #10) | Interamente contenuto | Chiudere, poi cancellare |
| `fix/claude-ultracode-audit` (PR #7) | Interamente contenuto | Chiudere, poi cancellare |
| `claude/repository-audit-pdq4ds` | Solo rapporti. Il rilievo M2 era ancora valido ed è corretto qui; il residuo è in §4. | Cancellabile |
| `fix/final-hardening-no-parental-gate`, `fix/lifetime-progression-ledger`, `feature/brushlings-game`, `feat/hardware-validation-assistant` | Già nella storia del progetto | Cancellabili |
| `archive/manus-backend-scaffold` | Già nella storia; esiste anche il tag `backend-scaffold-v1` | Cancellabile |
| `build/android-apk-8da0682`, `maintenance/notifications-lock-20261016` | Superati | Cancellabili |
| `maintenance/brushlings-rounded-font`, `maintenance/design-fonts-20261018` | Superati (il secondo pesa 45,8 MB). Contengono workflow con `contents: write` senza filtro sul ramo. | Cancellare per primi |

Segnalazioni aperte: #8 (`node-forge`) e #9 (CI senza runner) risultano risolte; #3 (prova sul manico reale) resta aperta.

## 4. Che cosa resta

**Decisioni del proprietario**
1. Copia automatica del telefono (iCloud, Google): i dati dell'app ne fanno parte e l'informativa lo dice. L'alternativa è escluderli con `android.allowBackup: false` e l'equivalente iOS, ma cambiando telefono si riparte solo da un backup fatto a mano.
2. Blocco genitori: è spento all'inizio. Per la categoria Bambini degli store va deciso.
3. Contatto del titolare e pubblicazione dell'informativa sulla privacy.
4. Proteggere `main` su GitHub (pull request e controlli obbligatori).

**Prove che servono**
1. Matrice sul manico HX6322/04 con iPhone e Android ([piano](hardware-test-plan.md)).
2. Build iOS e percorsi Maestro, da avviare a mano.
3. Revisione dei testi da parte di un dentista e di madrelingua ([contenuti](contenuti-da-validare-2026-10-27.md)).

**Limiti minori accettati**
- L'identificativo del manico è una SHA-256 senza sale dell'indirizzo Bluetooth: chi ha il file di backup potrebbe risalire all'indirizzo.
- Il portafoglio in modalità demo mescola guadagni finti e spese vere; non tocca i dati reali.
- L'icona Oggi nella barra resta colorata anche nelle altre schede: fa parte delle tavole approvate.
- 68 testi non più usati nei cataloghi.
