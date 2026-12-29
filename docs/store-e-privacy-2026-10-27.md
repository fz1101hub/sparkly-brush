# Testi per gli store e privacy policy — bozze da validare (voce B)

Bozze per App Store e Google Play nelle cinque lingue con contenuti completi. Vanno riviste prima della pubblicazione da chi gestisce l’account sviluppatore (nome del titolare, contatto, paese) e, per la privacy policy, da un consulente: qui sono scritte in modo coerente con il comportamento attuale dell’app, verificato nel codice il 27 ottobre 2026 e aggiornato il 27 dicembre 2026.

Limiti degli store: titolo App Store 30 caratteri, sottotitolo 30; titolo Play 30, descrizione breve 80; descrizione lunga 4.000.

## Fatti su cui si basano i testi

- Nessun account, nessun server dell’app, nessuna pubblicità, nessuno strumento di analisi o di crash reporting.
- I dati (spazzolate, premi, impostazioni, villaggio, libretto dentale, date dei denti, spese del dentista, numeri di telefono di dentista e pediatra, giorno e mese del compleanno, calendario del ciuccio, storie scritte in casa, nomi e spazzolate dei grandi di casa) restano sul telefono, in SQLite e nella memoria locale dell’app.
- Bluetooth: solo per collegarsi al Philips Sonicare for Kids e leggere le sessioni registrate dal manico (`neverForLocation` su Android).
- Notifiche: solo locali (promemoria, visita dal dentista, riepilogo settimanale); nessun token push.
- Backup: file creati solo quando il genitore lo chiede o, se lo attiva, ogni settimana nella memoria dell’app e in una cartella che sceglie; escono dal telefono solo tramite il foglio di condivisione o la cartella scelta. Il genitore può mettere una password al file di famiglia (cifrato sul telefono, AES-GCM); il backup di un solo bambino, i rapporti e i file precedenti restano leggibili da chi li riceve.
- Password dimenticata: la recuperano solo il codice di recupero o un telefono che ha già aperto il file. Non esiste una chiave nostra: non va promesso il recupero nei testi degli store.
- Copia automatica del telefono (iCloud, Google): se è attiva nel telefono, comprende anche i dati dell’app; la gestisce il sistema, non l’app. Google salva al massimo 25 MB per app e oltre non salva niente: per questo su Android restano fuori le canzoni scelte dalla famiglia e i file del backup settimanale (`plugins/with-android-backup-rules.js`); passando i dati da telefono a telefono va tutto.
- Foto (solo iOS): permesso di sola aggiunta, usato quando si sceglie «Salva immagine» per la cartolina.
- L’informativa in breve è anche nell’app, nelle undici lingue.
- Face ID / impronta: solo per aprire l’area genitori; l’app riceve solo «riuscito» o «non riuscito».
- Microfono: solo quando il genitore registra il messaggio vocale per il bambino (al massimo 20 secondi); l’audio resta negli extra di quel bambino sul telefono e nei backup che il genitore fa. Anche quando un adulto registra una storia (al massimo 40 secondi per pagina): i file restano sul telefono e nel file di famiglia. La capsula del tempo (al massimo 15 secondi) la può registrare anche il bambino: resta negli extra e nei backup.
- Telefonate: i pulsanti del pronto soccorso aprono il telefono con il numero già scritto (`tel:`); nessun permesso, la chiamata la fa partire la persona e l’app non sa se è stata fatta.
- Calendario: l’app apre il modulo del telefono già compilato (nome, giorno, ora, studio e telefono della visita) e non chiede né usa il permesso di leggerlo; lo salva la persona. Il file .ics esce solo con il foglio di condivisione. Le voci di Apple su calendario e promemoria in `Info.plist` ci sono perché la libreria li comprende, non perché l’app li legga. Se il calendario è di Google o di iCloud, l’evento segue le loro regole.
- Canzone scelta dalla famiglia: il file audio viene copiato nella cartella dell’app su quel telefono, non esce e non entra nei backup dell’app (solo il titolo) né nella copia di Google; può entrare in quella di iCloud.
- Compleanno: solo giorno e mese, senza anno; facoltativo.
- Amico ospite: non si chiede il nome e non si salva niente.
- Fotocamera: lo «Specchio» durante la spazzolata, che mostra l’immagine e basta, e la foto del **mostro disegnato**: scattata da un grande con la fotocamera posteriore, ridotta a un quadrato piccolo, salvata negli extra di quel bambino e nei suoi backup, mai nella galleria né altrove. L’app chiede di inquadrare solo il disegno; se nella foto entra una persona, l’app non lo sa.
- Movimento: per il «telefono a faccia in giù» l’app legge l’accelerometro solo mentre aspetta che il telefono venga posato, al massimo per un minuto. Non chiede permessi e non salva niente; il permesso Android sull’attività fisica, che la libreria aggiunge, è tolto (`app.config.ts`).
- Messaggio della giornata: contiene nome del bambino, orari e durata delle spazzolate di un giorno, in un codice che **non è cifrato**. Esce solo con il foglio di condivisione, verso la persona e con l’app scelte dal genitore.
- Messaggio della visita: contiene la creatura, il nome che le ha dato il bambino, un regalo e un saluto scelti da un elenco e la data, in un codice che **non è cifrato**. Il nome del bambino non c’è: se la creatura si chiama come lui, viaggia con il suo primo nome. Esce solo con il foglio di condivisione, dopo il blocco genitori se è attivo; anche per far entrare la creatura di un altro serve un grande. L’app non mette in contatto i bambini tra loro e non riceve niente da sola.
- Indovinello da mandare a una persona cara: il messaggio contiene solo la domanda del giorno, senza nomi né dati.
- Giornale del villaggio: è un’immagine o un PDF con le notizie della settimana (denti caduti o nuovi, visita dal dentista, spazzolate, giochi vinti). Il nome del bambino compare solo nella settimana del compleanno; possono comparire il nome della creatura, del mostro e di una creatura in visita. Esce solo con il foglio di condivisione, dopo il blocco genitori se è attivo.
- «Stasera no»: i motivi delle spazzolate saltate restano sul telefono e nei backup; non entrano nel rapporto per il dentista né nel giornale.
- Fino alla Luna insieme: il messaggio contiene, per ogni famiglia a bordo, il nome dell’equipaggio (scelto dai grandi), la creatura con il suo stadio, i secondi totali e la data dell’ultimo aggiornamento, più un codice a caso per il viaggio e uno per la famiglia. Il nome dei bambini, gli orari e le singole spazzolate no. Non è cifrato e chi lo riceve lo passa agli altri con il suo messaggio successivo. Esce solo con il foglio di condivisione, dopo il blocco genitori se è attivo.
- Fumetto: l’immagine e il PDF contengono le battute scritte dal bambino, il suo nome come autore e, se c’è, la foto del mostro disegnato. Escono solo con il foglio di condivisione, dopo il blocco genitori se è attivo.
- Scheda salute, cura, prove delle pastiglie e diario delle merende: restano sul telefono, nei backup e nei rapporti stampati. La scheda si vede nel pronto soccorso, che si apre senza blocco genitori: il genitore può toglierla da lì.

## Da decidere prima della pubblicazione: la cifratura

L’app ora cifra il file di famiglia con algoritmi standard (AES-GCM e scrypt). In `app.config.ts` la dichiarazione per Apple è `ITSAppUsesNonExemptEncryption: false`, cioè «solo cifratura esente». È la risposta usata di solito dalle app che proteggono i dati dell’utente con algoritmi standard, ma è una dichiarazione legale: **chi pubblica deve confermarla** con il questionario di App Store Connect. Google Play chiede una dichiarazione simile sulle norme di esportazione.

Il diario dei fastidi, la scheda salute (allergie, medicine, malattie) e la cura data dal dentista sono informazioni di salute scritte dal genitore: restano sul telefono e l’app non fa diagnosi né propone rimedi o quantità. Il pronto soccorso dei denti dà indicazioni generali di primo soccorso, uguali per tutti, con l’invito a chiamare un professionista: **va approvato da un dentista prima della pubblicazione**, come la guida per lavare i denti, «Che cosa mi fa la dentista?», la cura, la scheda salute e la prova delle pastiglie colorate. Tutto questo nei questionari degli store (App Privacy, Sicurezza dei dati, app per la salute) va considerato.

## Italiano

- **Titolo:** Sparkly Brush
- **Sottotitolo (App Store):** Lavarsi i denti è un’avventura
- **Descrizione breve (Play):** Due minuti di spazzolino diventano un gioco, con o senza Sonicare for Kids.
- **Descrizione:**
  Sparkly Brush trasforma lo spazzolino di mattina e di sera in una piccola avventura. Il bambino sceglie la sua creatura, segue le quattro zone della bocca con il timer guidato e vede le macchie sciogliersi mentre spazzola. Ogni spazzolata completa fa crescere la creatura, riempie l’album di figurine e porta avanti il villaggio.
  Con il Philips Sonicare for Kids le sessioni arrivano dal manico via Bluetooth; senza, basta il timer.
  Per i genitori: promemoria che saltano se si è già spazzolato, premi decisi insieme, serie che perdona un giorno di malattia, rapporto per il dentista da stampare, libretto dentale, profili per tutti i fratelli e backup di tutta la famiglia in un file.
  Nessun account, nessuna pubblicità, nessun dato raccolto: tutto resta sul telefono.
- **Note di rilascio:** Album di figurine, sfide della settimana, boss di famiglia, storia a puntate, modalità tranquilla e per chi non sa leggere, rapporto per il dentista e backup di famiglia.

## English

- **Title:** Sparkly Brush
- **Subtitle (App Store):** Brushing becomes an adventure
- **Short description (Play):** Two minutes of brushing turn into a game, with or without Sonicare for Kids.
- **Description:**
  Sparkly Brush turns morning and evening brushing into a small adventure. Your child picks a creature, follows the four zones of the mouth with the guided timer and watches the stains melt away while brushing. Every complete brushing helps the creature grow, fills the sticker album and builds up the village.
  With a Philips Sonicare for Kids, sessions arrive from the handle over Bluetooth; without one, the timer is all you need.
  For parents: reminders that skip when brushing is already done, rewards agreed together, a streak that forgives a sick day, a printable report for the dentist, a dental booklet, profiles for every sibling and a whole-family backup in one file.
  No account, no ads, no data collected: everything stays on the phone.
- **Release notes:** Sticker album, weekly challenges, family boss, story in episodes, calm and pre-reader modes, report for the dentist and family backup.

## Deutsch

- **Titel:** Sparkly Brush
- **Untertitel (App Store):** Zähneputzen wird ein Abenteuer
- **Kurzbeschreibung (Play):** Zwei Minuten Putzen werden zum Spiel – mit oder ohne Sonicare for Kids.
- **Beschreibung:**
  Sparkly Brush macht das Zähneputzen am Morgen und am Abend zu einem kleinen Abenteuer. Dein Kind wählt seine Kreatur, folgt mit dem geführten Timer den vier Zonen des Mundes und sieht, wie die Flecken beim Putzen verschwinden. Jedes vollständige Putzen lässt die Kreatur wachsen, füllt das Stickeralbum und baut das Dorf aus.
  Mit einer Philips Sonicare for Kids kommen die Putzeinheiten per Bluetooth vom Handgriff; ohne genügt der Timer.
  Für Eltern: Erinnerungen, die entfallen, wenn schon geputzt wurde, gemeinsam vereinbarte Belohnungen, eine Serie, die einen Krankheitstag verzeiht, ein druckbarer Bericht für die Zahnärztin, ein Zahnpass, Profile für alle Geschwister und ein Familien-Backup in einer Datei.
  Kein Konto, keine Werbung, keine Daten gesammelt: Alles bleibt auf dem Telefon.
- **Versionshinweise:** Stickeralbum, Wochenherausforderungen, Familienboss, Fortsetzungsgeschichte, ruhiger Modus und Modus für Kinder, die noch nicht lesen, Bericht für die Zahnärztin und Familien-Backup.

## Français

- **Titre :** Sparkly Brush
- **Sous-titre (App Store) :** Le brossage devient une aventure
- **Description courte (Play) :** Deux minutes de brossage deviennent un jeu, avec ou sans Sonicare for Kids.
- **Description :**
  Sparkly Brush transforme le brossage du matin et du soir en petite aventure. L’enfant choisit sa créature, suit les quatre zones de la bouche avec le minuteur guidé et voit les taches fondre pendant qu’il se brosse. Chaque brossage complet fait grandir la créature, remplit l’album d’autocollants et fait avancer le village.
  Avec une Philips Sonicare for Kids, les séances arrivent du manche en Bluetooth ; sans, le minuteur suffit.
  Pour les parents : des rappels qui sautent si le brossage est déjà fait, des récompenses décidées ensemble, une série qui pardonne un jour de maladie, un rapport à imprimer pour le dentiste, un carnet dentaire, des profils pour tous les frères et sœurs et une sauvegarde de toute la famille dans un seul fichier.
  Pas de compte, pas de publicité, aucune donnée collectée : tout reste sur le téléphone.
- **Notes de version :** Album d’autocollants, défis de la semaine, boss de la famille, histoire à épisodes, modes calme et pour ceux qui ne lisent pas encore, rapport pour le dentiste et sauvegarde familiale.

## Español

- **Título:** Sparkly Brush
- **Subtítulo (App Store):** Cepillarse es una aventura
- **Descripción breve (Play):** Dos minutos de cepillado se vuelven un juego, con o sin Sonicare for Kids.
- **Descripción:**
  Sparkly Brush convierte el cepillado de la mañana y de la noche en una pequeña aventura. El niño elige su criatura, sigue las cuatro zonas de la boca con el temporizador guiado y ve cómo las manchas se deshacen mientras se cepilla. Cada cepillado completo hace crecer a la criatura, llena el álbum de cromos y hace avanzar el pueblo.
  Con un Philips Sonicare for Kids, las sesiones llegan del mango por Bluetooth; sin él, basta el temporizador.
  Para los padres: recordatorios que se saltan si ya se ha cepillado, premios acordados juntos, una racha que perdona un día de enfermedad, un informe imprimible para el dentista, una cartilla dental, perfiles para todos los hermanos y una copia de toda la familia en un archivo.
  Sin cuenta, sin publicidad, sin datos recogidos: todo se queda en el teléfono.
- **Notas de la versión:** Álbum de cromos, retos semanales, jefe de la familia, historia por capítulos, modos tranquilo y para quien no sabe leer, informe para el dentista y copia de la familia.

## Privacy policy (italiano; da tradurre dopo la validazione)

**Titolare:** [nome e contatto del titolare da completare]. **Ultimo aggiornamento:** [data].

1. **Quali dati raccogliamo.** Nessuno. L’app non ha account, server, pubblicità né strumenti di analisi. Non riceviamo né conserviamo dati dei bambini o dei genitori.
2. **Dati sul telefono.** Le spazzolate, i premi, le impostazioni, il villaggio, il libretto dentale, le date dei denti, i fastidi segnati e le domande per il dentista, la scheda salute (allergie, medicine, malattie), le cure con gli orari, le prove con le pastiglie colorate, il diario delle merende, le capsule del tempo, la foto del mostro disegnato, la caccia al tesoro con gli indizi scritti da voi, gli indovinelli risolti, le creature in visita, i motivi delle spazzolate saltate, il giro del mondo e gli strumenti della banda, il viaggio sulla Luna con i nomi degli equipaggi, i fumetti, le spese e i numeri di telefono che scrivi, il giorno e il mese del compleanno, il calendario per ciuccio o pollice, le storie scritte in casa, le note dei genitori e i nomi e le spazzolate degli adulti aggiunti in «I grandi di casa» sono salvati solo sul telefono, nella memoria dell’app. Cancellando l’app o usando «Cancella tutti i dati della famiglia» vengono eliminati.
3. **Bluetooth.** Serve solo per collegarsi allo spazzolino Philips Sonicare for Kids e leggere le sessioni che il manico registra. Non viene usato per conoscere la posizione.
4. **Notifiche.** Sono solo locali: promemoria, orari della cura, visita dal dentista e riepilogo settimanale, programmati sul telefono. Non usiamo notifiche push.
5. **Backup e condivisioni.** I file di backup, i rapporti, i PDF, la cartolina e il messaggio con la giornata per l’altro genitore (nome, orari e durata delle spazzolate) e quello con la creatura in visita (creatura, il nome che le avete dato, regalo, saluto e data), quello del razzo per la Luna (nome dell’equipaggio, creatura, minuti in tutto e date di ogni famiglia a bordo), il giornale del villaggio e i fumetti escono dal telefono solo se il genitore li condivide (foglio di condivisione) o se attiva il backup automatico in una cartella che sceglie. Il file di famiglia può essere protetto con una password scelta dal genitore, che noi non conosciamo e non possiamo recuperare; gli altri file può leggerli chi li riceve. Se sul telefono è attiva la copia automatica di iCloud o di Google, anche i dati dell’app ne fanno parte e valgono le regole di quel servizio.
6. **Microfono e fotocamera.** Il microfono si usa solo quando registrate un messaggio, una storia o una capsula del tempo: la registrazione resta sul telefono (e nei backup che il genitore crea) e si può cancellare in qualsiasi momento. La fotocamera si usa come specchio durante la spazzolata, senza scattare né salvare niente, e per fotografare il mostro disegnato dal bambino: quella foto resta nell’app su quel telefono e nei backup che il genitore crea, e si può eliminare. Entrambi i permessi vengono chiesti solo al primo uso.
7. **Face ID e impronta.** Servono solo ad aprire l’area genitori; l’app riceve dal sistema solo l’esito della verifica, mai i dati biometrici.
8. **Telefonate.** I pulsanti «Chiama» del pronto soccorso dei denti aprono il telefono con il numero scritto da te o con quello di emergenza. La chiamata la fai partire tu.
9. **Calendario e canzone.** «Metti nel calendario» apre il calendario del telefono con la visita già scritta: decidi tu se salvarla, e l’app non legge i tuoi eventi. Il brano che scegli per la spazzolata viene copiato nell’app e resta su quel telefono.
10. **Movimento del telefono.** Per far partire la spazzolata quando posi il telefono a faccia in giù, l’app legge per pochi secondi il sensore di movimento. Non salva niente e non sa quanto cammini.
11. **Bambini.** L’app è pensata per bambini con un adulto: le aree con impostazioni, backup e rapporti possono essere protette con il blocco genitori.
12. **Contatti.** [indirizzo e-mail del titolare].
