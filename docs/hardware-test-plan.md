# Piano di prova hardware — Philips Sonicare for Kids HX6322/04

## Scopo

Questa prova convalida il protocollo BLE, il lifecycle della connessione e la contabilizzazione lifetime su un manico reale. Deve essere eseguita con una development build iOS e una Android perché Expo Go non include `react-native-ble-plx`.

## Prerequisiti

| Elemento | Requisito |
|---|---|
| Spazzolino | Philips Sonicare for Kids HX6322/04 carico e non connesso a un’altra app |
| iPhone | Bluetooth attivo, build nativa installata, permesso Bluetooth concesso |
| Android | Bluetooth attivo, build nativa installata, permessi Dispositivi nelle vicinanze concessi; posizione solo dove richiesta dalla versione Android |
| Dati | Modalità demo disattivata; annotare il numero iniziale di sessioni e le monete disponibili |

## Assistente in-app

Aprire **Spazzolino → Prova guidata e report**. La schermata conserva localmente lo stato del collaudo, presenta gli stessi tredici casi della matrice e permette di segnare **Superato**, **Fallito**, **Bloccato** o **Da fare**, con una nota fino a 1.000 caratteri. Il pulsante **Condividi report** crea un Markdown con versione app/OS, snapshot BLE, conteggi lifetime, esiti e log sanitizzati. Il report esclude l’ID persistente del dispositivo e oscura UUID, MAC e identificativi espliciti nei log.

## Matrice minima

| Caso | iOS | Android | Criterio di successo |
|---|---:|---:|---|
| Scansione e connessione | Da eseguire | Da eseguire | Il manico appare come Sonicare4Kids e lo stato diventa Collegato |
| Lettura metadati | Da eseguire | Da eseguire | Modello, firmware e batteria sono mostrati senza perdere campi dopo update batteria |
| Timer live | Da eseguire | Da eseguire | Avvio/arresto seguono il manico; tempo e zone avanzano senza salti anomali |
| Sync sessione | Da eseguire | Da eseguire | Una sessione terminata compare una sola volta nello storico |
| Due stop ravvicinati | Da eseguire | Da eseguire | Entrambe le sessioni vengono conservate e contabilizzate una sola volta |
| Sessioni offline / salto ID | Da eseguire | Da eseguire | Due sessioni fatte ad app chiusa vengono entrambe importate in ordine; il fallback live viene riconciliato senza doppio accredito e l’orario è ricostruito o dichiarato approssimato |
| Deduplica | Da eseguire | Da eseguire | Sincronizzare di nuovo non accredita XP/monete né duplica la sessione |
| Demo durante scansione | Da eseguire | Da eseguire | Attivando la demo la scansione viene annullata e nessun manico reale resta connesso |
| Disconnect/reconnect | Da eseguire | Da eseguire | Dopo tre cicli non compaiono doppi eventi, timer duplicati o crash |
| Reset di fabbrica | Da eseguire | Da eseguire | Dimenticando il solo manico, il contatore riparte senza perdere o duplicare storico e reward |
| App in background | Da eseguire | Da eseguire | Al ritorno l’app recupera uno stato coerente; nessuna sessione fantasma |
| Riavvio app | Da eseguire | Da eseguire | Storico, progressione e dispositivo precedente restano coerenti |
| Backup/restore | Da eseguire | Da eseguire | Il file si esporta, si reimporta e conserva storico, progressi e ledger |

## Casi aggiunti dal 27 ottobre 2026 (voce A dell’elenco)

Da eseguire con lo stesso report, una riga per piattaforma. Le funzioni marcate «sperimentale» si accendono in **Spazzolino → Funzioni sperimentali del manico** e restano spente finché questi casi non sono superati.

| Caso | iOS | Android | Criterio di successo |
|---|---:|---:|---|
| Abbinamento e cambio manico | Da eseguire | Da eseguire | Dopo «Cambia manico» si collega solo il manico nuovo; il vecchio non si ricollega da solo |
| «Riprendi dalle ultime sessioni» (B4) | Da eseguire | Da eseguire | Con un salto non recuperabile la conferma importa le sessioni che il manico conserva e dichiara quelle perse |
| Timer guidato e record del manico | Da eseguire | Da eseguire | Una sessione col timer e poi lo stesso minuto col manico producono una sola sessione accreditata |
| Permesso Bluetooth iOS contestuale | Da eseguire | — | Il permesso viene chiesto solo premendo «Cerca e collega» |
| Blocco genitori e PIN | Da eseguire | Da eseguire | Moltiplicazione, PIN, PIN dimenticato e impronta/Face ID aprono solo l’area genitori |
| Profili e manico di un fratello | Da eseguire | Da eseguire | Il manico di un altro bambino viene ignorato e proposto con «Passa al suo profilo» |
| Passaggio del manico a un fratello | Da eseguire | Da eseguire | Il nuovo proprietario riceve solo le spazzolate fatte dopo il passaggio |
| Promemoria | Da eseguire | Da eseguire | I promemoria del giorno già fatto saltano; l’ultimo richiamo arriva solo se la sera manca |
| Pausa del timer | Da eseguire | Da eseguire | Mettere in pausa, chiudere e riaprire l’app: la sessione riprende dal punto giusto |
| Batteria e testina | Da eseguire | Da eseguire | Sotto il 20% compare l’avviso; il cambio testina segnato fa partire i 90 giorni |
| Tempo motore (sperimentale, 4040) | Da eseguire | Da eseguire | Il valore letto cresce di circa due minuti dopo una spazzolata; annotare il valore grezzo |
| Zone dal manico (sperimentale, 40a0) | Da eseguire | Da eseguire | Il cambio zona sullo schermo coincide con la pausa del manico ogni 30 secondi; annotare i valori ricevuti |
| «Zona dimenticata» (sperimentale) | Da eseguire | Da eseguire | Saltando apposta una zona, il giorno dopo la Home la ricorda |
| Collegamento automatico all’apertura | Da eseguire | Da eseguire | Con il manico acceso e l’app aperta, la connessione parte da sola e la sessione dal vivo compare |
| Widget Android | — | Da eseguire | Il widget mostra serie e prossima spazzolata; un tocco avvia il timer |
| Scorciatoia «Inizia a lavarti i denti» | Da eseguire (Siri «Apri URL») | Da eseguire | `sparklybrush://start` apre Oggi con il timer avviato |
| Backup di famiglia | Da eseguire | Da eseguire | Il file di famiglia ripristina tutti i bambini su un telefono nuovo |
| Messaggio vocale del genitore | Da eseguire | Da eseguire | Il microfono viene chiesto solo premendo «Registra un messaggio»; dopo 20 secondi la registrazione si ferma da sola; a fine spazzolata completa il bambino lo ascolta e il genitore vede «l’ha ascoltato» |
| Specchio con la fotocamera frontale | Da eseguire | Da eseguire | La fotocamera viene chiesta solo toccando «Specchio» durante la sessione; l’immagine è speculare; a fine sessione la fotocamera si spegne (spia di sistema spenta) |
| Collegamento caduto a metà | Da eseguire | Da eseguire | Allontanando il telefono durante la spazzolata e tornando dopo la fine, nello storico resta una sola spazzolata, con la durata del manico |
| Manico mai sincronizzato | Da eseguire | Da eseguire | Dopo una prima spazzolata dal vivo la sincronizzazione non la conta una seconda volta |
| Telefono bloccato per 2 minuti | Da eseguire | Da eseguire | Allo sblocco la spazzolata è una sola e completa |
| Lettere dei testi (Nunito) | Da eseguire | — | Nelle schermate si distinguono il grassetto e il nero |
| Tutti insieme | Da eseguire | Da eseguire | Da Famiglia → «Tutti insieme» un solo timer salva la spazzolata nel profilo di ogni bambino scelto e nella storia di ogni grande |
| Pulsanti della notifica | Da eseguire | Da eseguire | Tenendo premuta (iOS) o allargando (Android) la notifica compaiono «Tra 10 minuti» e «Già fatto»; il primo fa arrivare un nuovo avviso dopo 10 minuti anche ad app chiusa, il secondo toglie i promemoria rimasti per quella spazzolata; provare anche con l’app chiusa del tutto e con il blocco genitori attivo |
| Promemoria del fine settimana | Da eseguire | Da eseguire | Con orari diversi, venerdì sera arriva l’orario normale e sabato mattina quello del fine settimana |
| Passa al telefono nuovo | Da eseguire | Da eseguire | Seguendo la guida su due telefoni veri (anche da iPhone ad Android e viceversa) arrivano bambini, grandi, spazzolate e premi; l’app si riavvia da sola e il manico si riabbina |
| Unire due telefoni | Da eseguire | Da eseguire | Su due telefoni con lo stesso bambino e spazzolate diverse, «Unisci a questo telefono» aggiunge quelle mancanti; la stessa sessione del manico letta da entrambi conta una volta; creatura, premi e impostazioni non cambiano |
| Password sul file: tempo | Da eseguire | Da eseguire | Mettere e provare la password richiede pochi secondi anche su un telefono vecchio, con la percentuale che avanza e l’app che risponde; annotare modello e secondi |
| Password dimenticata | Da eseguire | Da eseguire | Il file si apre senza password sul telefono che l’ha creato, con il codice di recupero su un altro telefono, e con una password nuova messa dal primo; con password e codice sbagliati resta chiuso e i dati del telefono non cambiano |
| Foglio con il codice di recupero | Da eseguire | Da eseguire | «Stampa» apre la stampa del telefono e il codice si legge bene; «Condividi» manda solo il codice, non il file |
| Storie con la vostra voce | Da eseguire | Da eseguire | Il microfono viene chiesto solo premendo «registra»; ogni pezzo si ferma a 40 secondi, si riascolta e si rifà; il bambino sceglie la voce nella biblioteca; dopo il ripristino del file di famiglia su un altro telefono le voci ci sono |
| Calendario e orologio | Da eseguire | Da eseguire | Si scelgono data e ora toccando, anche con caratteri ingranditi e con VoiceOver o TalkBack |
| Spazzolino manuale | Da eseguire | Da eseguire | Con la data di 3 mesi prima l’avviso compare nelle impostazioni e sulla Home |
| Arabo da destra a sinistra | Da eseguire | Da eseguire | Con il telefono in arabo e con il telefono in italiano e l’app in arabo: righe, frecce, barra e finestre (calendario, orologio, premio) sono specchiate, la mappa dei denti no; tornando all’italiano tutto torna a sinistra senza riavviare; lettere unite e leggibili |
| Rumeno e ucraino | Da eseguire | Da eseguire | Nessuna lettera di carattere diverso nei titoli; la voce del telefono legge storie e nomi dei denti, oppure tace se non è installata |
| Pronto soccorso: chiamata | Da eseguire | Da eseguire | Con il telefono in modalità aereo la pagina si apre e si legge; «Chiama il dentista» apre il telefono con il numero giusto, anche scritto con spazi e +39; su un tablet senza telefono compare il numero. **Non provare il pulsante 112: fermarsi prima di chiamare** |
| Pronto soccorso: numero di emergenza | Da eseguire | Da eseguire | Con il fuso orario di Roma compare 112 anche se il telefono è in «English (United States)»; con un fuso senza numero certo (per esempio Il Cairo) resta solo la frase |
| Pronto soccorso in arabo | Da eseguire | Da eseguire | Con l’app in arabo il numero sul pulsante si legge nell’ordine giusto («116 117», non «117 116») |
| Backup: «è al sicuro?» | Da eseguire | Da eseguire | Chiudendo il foglio di condivisione senza scegliere niente e rispondendo «Non ancora», la scheda non dice che il file è uscito dal telefono; con «Sì, è al sicuro» riporta la data di oggi |
| Controllo dei backup | Da eseguire | Da eseguire | Dopo aver mandato il file su un cloud o per posta la data cambia; «Prova un file» apre quello scaricato, anche con la password, e i dati del telefono non cambiano; un file tagliato a metà viene segnalato |
| Spese: file | Da eseguire | Da eseguire | Il file esportato si apre in Fogli, Numbers o Excel con importi e accenti giusti |
| Storia scritta in casa | Da eseguire | Da eseguire | La voce del telefono la legge nella lingua in cui è stata scritta; registrata con la voce, il bambino la sente nella biblioteca; dopo il ripristino su un altro telefono ci sono testo e voce |
| Visita nel calendario | Da eseguire | Da eseguire | «Metti nel calendario» apre il modulo del telefono con nome, giorno, ora e studio, **senza chiedere permessi**; si salva e si annulla senza errori. Su iOS 16 e sui telefoni senza calendario si apre invece la condivisione del file. Una visita senza ora resta nel giorno giusto anche con un fuso lontano (Los Angeles e Auckland) |
| Visita: file per l’altro genitore | Da eseguire | Da eseguire | Il file .ics mandato per messaggio o per posta si apre in Calendario (iPhone) e in Google Calendar (Android) con ora e accenti giusti |
| Libretto da stampare | Da eseguire | Da eseguire | «Stampa il libretto» e «Manda in PDF» danno **una sola pagina** A4 con gli otto riquadri che arrivano ai bordi; **su iPhone controllare che il foglio non esca più piccolo, in un angolo**: la misura è calcolata dai sorgenti di WebKit, non provata; un titolo lungo e uno tutto in maiuscolo stanno sulla copertina con il nome dell’autore; seguendo i cinque passi il libretto si piega e le pagine sono in ordine, anche in arabo |
| Annullare la stampa | Da eseguire | Da eseguire | Chiudendo la finestra di stampa non compare nessun errore |
| Anno di sorrisi | Da eseguire | Da eseguire | «Manda a chi vuoi bene» condivide l’immagine intera, anche con caratteri ingranditi |
| La vostra canzone | Da eseguire | Da eseguire | Si sceglie un MP3 e un M4A dai file del telefono; durante la spazzolata suona, sta sotto la voce guida e si abbassa negli ultimi 6 secondi, con il timer e con il manico; dopo una pausa riprende da dove era, anche con la musica di sottofondo accesa; una telefonata o l’interruttore del silenzioso non bloccano la sessione. Un brano protetto viene rifiutato con un messaggio |
| Copia di Google (solo Android) | Non serve | Da eseguire | Con una canzone scelta e il backup settimanale acceso, avviare la copia da Impostazioni → Google → Backup; disinstallata e reinstallata l’app tornano spazzolate, impostazioni e voci, mentre la canzone va scelta di nuovo |
| Cura del dentista: notifiche | Da eseguire | Da eseguire | Con una cura di 3 orari le notifiche arrivano a quelle ore e si fermano dopo l’ultimo giorno; segnando una dose in Oggi quella notifica non arriva più; con due bambini il titolo dice di chi è la cura; i promemoria di mattina e sera continuano ad arrivare |
| La giornata all’altro genitore | Da eseguire | Da eseguire | Il messaggio mandato con WhatsApp, Messaggi e posta, copiato e incollato sull’altro telefono, si legge anche se la chat va a capo o aggiunge testo; incollato due volte non aggiunge niente. Provare iPhone → Android e viceversa |
| Telefono a faccia in giù | Da eseguire | Da eseguire | Toccato «Prepara la partenza» e posato il telefono, la spazzolata parte entro 2 secondi e **una volta sola**; lo schermo coperto non la mette in pausa; voce e vibrazioni si sentono sul lavandino a ogni zona e alla fine; nessun permesso di movimento o attività viene chiesto; con una custodia spessa e su un piano inclinato si capisce comunque |
| Telecronaca | Da eseguire | Da eseguire | Le quattro voci si distinguono (il pirata è grave, il robot acuto) e finiscono la frase prima della zona dopo; in arabo, ucraino e rumeno il telefono ha una voce installata, altrimenti resta il testo |
| Cielo in bagno | Da eseguire | Da eseguire | Dalle 18 lo schermo è scuro in tutta la sessione, con il timer e con il manico; le costellazioni si distinguono anche con la luminosità al minimo |
| Mostro disegnato | Da eseguire | Da eseguire | La fotocamera viene chiesta solo toccando «Apri la fotocamera»; la foto è dritta, quadrata e non finisce nella galleria; il mostro si vede e svanisce durante la spazzolata; dopo il ripristino di un backup c’è ancora |
| Capsula del tempo a voce | Da eseguire | Da eseguire | La registrazione si ferma a 15 secondi; chiusa non si può ascoltare; segnato un dente caduto, in Oggi compare l’avviso e la voce si sente |
| Lettera e scatolina del topolino | Da eseguire | Da eseguire | Stampa e PDF danno **una sola pagina** A4; ritagliata, piegata e incollata, la scatolina si chiude e un dente ci sta |
| Patente e referto da stampare | Da eseguire | Da eseguire | La patente si ritaglia e si piega a metà con le due facce dritte; il referto sta in una pagina |
| Marionette e copione da stampare | Da eseguire | Da eseguire | Marionette e copione danno **una sola pagina** A4 ciascuno; si vedono la creatura (figura WebP) e il mostro disegnato; ritagliate, le strisce fanno il giro di un dito e si incollano |
| Voci del teatrino | Da eseguire | Da eseguire | Le otto battute si sentono una dopo l’altra con tre voci diverse e si fermano uscendo dalla schermata |
| Creatura in visita | Da eseguire | Da eseguire | Il messaggio mandato con WhatsApp, Messaggi e posta si incolla sull’altro telefono, iPhone → Android e viceversa; la creatura si vede con il suo nome e il messaggio incollato di nuovo dice che è già arrivata |
| Caccia e indovinello con il manico | Da eseguire | Da eseguire | Anche una spazzolata sincronizzata dal manico apre l’indizio; dopo le 18 apre la risposta |
| Banda dello spazzolino | Da eseguire | Da eseguire | Con volume a metà si sentono **tutti e dieci** gli strumenti, anche il contrabbasso, dall’altoparlante del telefono e sopra il rumore del manico; nessuno gracchia, neanche tutti insieme alla fine |
| Banda: tempi | Da eseguire | Da eseguire | Su un telefono di qualche anno fa la musica parte entro 2 secondi dall’inizio, l’ingresso di uno strumento non lascia più di un attimo di silenzio, il giro ricomincia senza scatti e il finale arriva con il premio; il timer non rallenta. Dopo dieci spazzolate su iPhone lo spazio usato dall’app non è cresciuto di molti MB |
| Banda e voci | Da eseguire | Da eseguire | Con la telecronaca, la voce della creatura o la storia la banda si abbassa e le parole si capiscono; in modalità tranquilla tace |
| Saluti del giro del mondo | Da eseguire | Da eseguire | Il tasto «Ascolta» compare solo per le lingue che il telefono sa leggere e pronuncia il saluto in quella lingua, non con la voce italiana; le bandiere si vedono tutte |
| Passaporto e giornale da stampare | Da eseguire | Da eseguire | Stampa e PDF danno **una sola pagina** A4 ciascuno, anche con ottanta timbri e cinque notizie |
| Giornale del villaggio da mandare | Da eseguire | Da eseguire | «Manda a chi vuoi bene» crea un’immagine intera e leggibile, non tagliata, che arriva con WhatsApp e con la posta; con il blocco genitori attivo chiede il codice |
| Fino alla Luna insieme | Da eseguire | Da eseguire | Il messaggio mandato con WhatsApp e con la posta, copiato intero e incollato nell’altro telefono, si legge anche da Android a iPhone e viceversa; dopo il carico i chilometri sono uguali sui due telefoni |
| Luna: manico e più bambini | Da eseguire | Da eseguire | Le spazzolate arrivate dal manico e quelle degli altri bambini della famiglia spingono il razzo entro pochi secondi dalla sincronizzazione, una volta sola |
| Fumetto sullo schermo | Da eseguire | Da eseguire | Le facce nuove coprono bene quella originale su tutte le creature, senza bordi; il mostro fotografato non è rovesciato; il testo sta nella nuvoletta anche con i caratteri grandi del telefono |
| Fumetto da mandare e stampare | Da eseguire | Da eseguire | L’immagine contiene tutte e quattro le vignette, intere e leggibili; stampa e PDF danno **una sola pagina** A4 orizzontale; con il blocco genitori attivo chiede il codice prima di mandare |
| Tante voci e foto insieme (Android) | Non serve | Da eseguire | Con due bambini, tre capsule a voce, un messaggio, un mostro e molte storie l’app salva ancora tutto: lo spazio è stato portato a 20 MB (`plugins/with-storage-size.js`) |
| Compleanno | Da eseguire | Da eseguire | Mettendo la data di oggi la Home porta alla festa; una spazzolata completa, anche con il manico, dà la figurina, una sola |

## Procedura dettagliata

1. Installare una development build pulita e avviare l’app.
2. Aprire **Spazzolino**, verificare che la modalità demo sia disattivata e aprire **Prova guidata e report**.
3. Tornare a **Spazzolino**, premere **Cerca e collega**, quindi compilare nell’assistente nome annunciato, modello, firmware, livello batteria ed eventuali anomalie.
4. Avviare il manico e completare almeno 120 secondi. Verificare lo stato live e i quattro cambi zona.
5. Fermare il manico. Attendere la sincronizzazione automatica e annotare ID sessione, durata e obiettivo.
6. Premere la sincronizzazione manuale due volte. Verificare che storico, XP, monete e reward ledger non cambino dopo la prima contabilizzazione.
7. Avviare una nuova scansione e attivare subito la modalità demo; verificare che la scansione venga annullata e poi disattivare la demo.
8. Completare due sessioni ravvicinate, senza attendere la fine della prima sincronizzazione. Verificare due sole righe e due soli accrediti.
9. Annotare l’ora, chiudere l’app e completare due sessioni col manico. Riaprire e riconnettere: entrambe devono comparire una volta, in ordine, senza salto permanente dell’ID. Verificare che gli orari siano plausibili; se il clock non consente la ricostruzione, la dashboard deve indicarle come approssimate ed escluderle dal calendario. Completare poi una sessione con l’app aperta e verificare che il fallback live venga sostituito senza doppio accredito.
10. Disconnettere e riconnettere tre volte. Durante ogni ciclo avviare e fermare brevemente il manico; non devono apparire callback duplicate.
11. Creare un backup, eseguire il reset di fabbrica del manico, ricollegarlo e premere **Dimentica manico resettato**. Completare una sessione e verificare che i progressi precedenti restino intatti e la nuova sessione sia accreditata una sola volta.
12. Ripetere una sessione dopo aver mandato l’app in background e dopo averla riavviata.
13. Esportare un backup `.brushlings`, annotare dimensione e conteggio sessioni, quindi importarlo su un secondo dispositivo o dopo una reinstallazione controllata.
14. Condividere il report della piattaforma, scegliere **Nuovo**, quindi ripetere tutti i casi su iOS e Android.

## Raccolta evidenze

Per ogni piattaforma conservare il report generato e gli screenshot necessari a riprodurre le anomalie. Non pubblicare identificativi del dispositivo in issue pubbliche; il report applica una redazione automatica, ma le note inserite manualmente vanno comunque controllate prima della condivisione.

## Esito attuale

La copertura automatica usa un client BLE finto e verifica scansione/connessione simulata, annullamento scan/connect/sync, update batteria, rimozione subscription, reconnect, callback stale anche con errore, sync vincolata al manico originario, backfill contiguo, rollover `uint16`, record mancante, clock relativo, due stop ravvicinati, fallback e aggiornamento provider. Verifica inoltre normalizzazione della checklist, limiti delle note e redazione di UUID/MAC nel report. **La retention reale del HX6322/04 e l’intera matrice fisica restano da misurare sul manico, su iOS e su Android.** Nessun risultato hardware è dichiarato finché la tabella non viene compilata.
