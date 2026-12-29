# Profili e routine familiari

Arrivati con la PR #10 e portati su questo ramo (Expo 57) il 25 ottobre 2026; le differenze rispetto alla PR sono in [unificazione-pr10-2026-10-25.md](unificazione-pr10-2026-10-25.md).

## Comportamento

- Fino a otto bambini, con nome modificabile (massimo 24 caratteri) e archivi indipendenti. Il primo profilo usa le chiavi e il nome del database precedenti: nessuna copia o cancellazione dello storico esistente.
- Lingua e blocco genitori sono della famiglia: cambiare bambino non cambia lingua e non scavalca il blocco. Suoni, musica, vibrazione, tema e promemoria sono del bambino.
- Timer guidato con journal per profilo: il checkpoint viene scritto prima dell'avvio e a ogni secondo. L'app in background mette in pausa la sessione; alla riapertura, anche dopo un riavvio, si può riprenderla o scartarla, senza accreditare il tempo ad app chiusa. Una sessione in attesa di salvataggio mantiene lo stesso identificativo, quindi il retry non raddoppia i premi. Un journal illeggibile blocca il timer finché il genitore non lo scarta.
- Se il manico inizia a spazzolare durante il timer guidato, vale la sessione del manico (audit M4) e il checkpoint viene rimosso.
- Cambio bambino bloccato durante una sessione, un avvio, una connessione o un salvataggio incompleto; le connessioni Bluetooth vengono chiuse prima del cambio. Demo e modalità reale non si scambiano con una sessione aperta.
- Un manico appartiene al primo profilo che lo collega, anche dopo «Dimentica manico» o un cambio di manico: le scansioni degli altri profili lo ignorano e il collegamento lo assegna prima di connettersi. Così lo storico interno del dispositivo non viene importato da più bambini. Il manico abbinato prima dei profili resta del primo profilo.
- Due notifiche locali al giorno per bambino, orari distinti e canale silenzioso, nella lingua della famiglia. Il permesso si chiede solo con un salvataggio esplicito; il riallineamento all'avvio non apre richieste. Il tocco sulla notifica apre il bambino giusto, ma non interrompe una sessione in corso. Il web spiega che servono le app native. L'entitlement push di iOS viene rimosso: non esistono notifiche remote.
- Dal 26 dicembre 2026 il sabato e la domenica possono avere orari propri. La notifica ha due pulsanti, che aprono l'app: «Tra 10 minuti» programma un nuovo avviso, «Già fatto» segna la spazzolata fatta senza telefono e toglie gli avvisi rimasti; con il blocco genitori attivo chiede prima l'adulto.
- «I grandi di casa» sono al massimo quattro, della famiglia e non di un bambino (`brushlings.grown-ups.v1`): solo nome e spazzolate, nel backup di famiglia e in «Cancella tutto».
- «Il quiz di casa» (`brushlings.family-quiz.v1`) e le storie registrate (`brushlings.home-voices.v1`, audio in `documents/storie`) sono della famiglia: entrano nel file di famiglia e in «Cancella tutto».
- Le storie scritte in casa (`brushlings.family-stories.v1`) sono della famiglia, come il quiz: file di famiglia e «Cancella tutto». Spese, numeri utili, intervallo dei controlli, calendario del ciuccio e compleanno sono del bambino, negli extra; se a un bambino manca un numero, il pronto soccorso usa quello scritto per un fratello.
- La canzone di casa è del bambino: il titolo sta negli extra (e nel backup), l'audio in `documents/canzoni` solo su quel telefono. Cambiare brano toglie quello di prima; «Cancella tutto» toglie la cartella. Se l'audio manca, suona la canzone dell'app.
- Le medaglie del coraggio e «Il vostro anno di sorrisi» non salvano dati propri: si ricavano dal libretto, dai conti dei mesi e dalle date dei denti. Si ricorda solo quali medaglie sono già state festeggiate.
- «Tutti i bambini» legge i dati di ogni profilo senza cambiarlo; se un profilo non si legge, gli altri si vedono lo stesso.
- Cura, scheda salute, patente, prove delle pastiglie, diario delle merende, referti dei peluche, capsule e mostro sono di ogni bambino: stanno negli extra, quindi nel backup singolo e nel file di famiglia, e unendo due telefoni si sommano senza doppioni.
- Caccia al tesoro, indovinelli risolti e creature in visita sono di ogni bambino, negli extra: backup singolo, file di famiglia e unione di due telefoni. La stessa caccia su due telefoni riprende dal punto più avanti; di due cacce diverse resta quella ancora da finire, altrimenti quella di questo telefono.
- Una spazzolata apre un indizio per momento della giornata: due di fila la mattina valgono una. Delle spazzolate segnate con «già fatto» nei giorni passati si sa solo che ce n’è stata una.
- Il messaggio della visita porta creatura, forma, nome della creatura, regalo, saluto e data, con un codice di controllo. Regalo e saluto si scelgono da un elenco: nessuno può scriverci un testo suo, tranne il nome della creatura (16 caratteri). Vale 30 giorni e lo stesso messaggio entra una volta sola.
- «Stasera no», giro del mondo e banda sono di ogni bambino, negli extra: backup singolo, file di famiglia e unione di due telefoni. Lo stesso diario e lo stesso viaggio su due telefoni si uniscono; di due diversi resta il più recente. Gli strumenti contano le spazzolate di tutti e due i telefoni.
- Giro del mondo e banda avanzano una volta per momento della giornata, anche con le spazzolate arrivate dal manico. Il giro conta anche quelle segnate con «già fatto», la banda no.
- «Stasera no» chiama saltata una spazzolata solo a giornata chiusa: la sera dal giorno dopo, la mattina da mezzogiorno. Dieci giorni dopo la fine valgono solo i motivi scritti, perché l’app ricorda le ultime 120 spazzolate e non deve chiamare saltata una che ha dimenticato.
- Il giornale non ha dati suoi: si riscrive da quelli dell’app ogni volta che si apre.
- Il viaggio sulla Luna è della famiglia intera, in un dato a parte (`brushlings.moon-trip.v1`): sta nel file di famiglia, non nel backup di un solo bambino. Ogni equipaggio ha il suo numero di secondi, che può solo crescere: unendo due messaggi vale il più grande, quindi l’ordine e le ripetizioni non contano.
- I secondi della famiglia si ricalcolano ogni volta dalle spazzolate salvate di tutti i bambini, dal giorno in cui si è saliti. Demo, spazzolate interrotte e «già fatto» non contano. Durante un ripristino il conto si ferma.
- Due telefoni della stessa famiglia saliti sullo stesso razzo come due equipaggi conterebbero due volte le spazzolate unite: la pagina chiede di mandare i messaggi da uno solo.
- I fumetti sono di ogni bambino, negli extra: al massimo dodici, ventiquattro dopo l’unione di due telefoni. Una battuta pronta si vede nella lingua del momento; le parole del bambino restano come le ha scritte.
- Le notifiche della cura si programmano per tutti i bambini, le più vicine prima. iPhone tiene 64 notifiche in attesa per tutta l’app: i promemoria di mattina e sera ne lasciano libere 20 per cure, visite e riepiloghi.
- Il messaggio della giornata non è un backup: porta solo nome, orari e durate di un giorno, con un codice di controllo. Chi lo riceve aggiunge le spazzolate che mancano con le stesse regole della sincronizzazione, senza doppioni.
- Telecronaca, cielo, giorno al contrario e capricci non cambiano premi, tempi né obiettivi: cambia solo che cosa si vede e si sente. In modalità calma il giorno al contrario non viene proposto.
- `brushlings.backup-health.v1` ricorda solo quando un file di famiglia è uscito e quando è stato provato: è di questo telefono e non entra nel file.
- L’«Amico ospite» del timer di «Tutti insieme» non ha profilo: a fine timer non si scrive niente su di lui.
- Lo schermo resta acceso solo durante una sessione.

## Password del file e telefono in più

- La password protegge solo il file di famiglia. Una chiave casuale cifra il file; password e codice di recupero aprono quella chiave, e il telefono che crea o apre un file la ricorda (`brushlings.backup-lock.v1`). Cambiare password non rende inutili i file vecchi sul telefono che li conosce.
- La password vale solo dopo che il genitore ha confermato di aver messo al sicuro il codice. Ogni 60 giorni l'app chiede di provarla; se non la ricorda, la cambia lì.
- Se la password salvata nel telefono si rovina, nessun file esce aperto per sbaglio: la scheda lo dice e ne fa mettere una nuova o toglierla.
- Il file resta chiuso solo se mancano password, codice e ogni telefono che lo conosce. «Cancella tutto» avvisa, perché cancella anche la chiave ricordata.
- «Unisci a questo telefono» abbina i bambini per nome (si può correggere), aggiunge quello che manca e non toglie nulla; la stessa sessione del manico si riconosce anche con orari un po' diversi.

## Persistenza e concorrenza

`createProfileStorage` e le factory dei repository fissano l'identità del profilo alla creazione e ogni provider tiene la propria istanza: una scrittura ritardata non può finire nel profilo appena selezionato. Database SQLite, journal di ripristino e journal del timer sono separati per bambino; la selezione cambia solo dopo il salvataggio del registro famiglia, e la Home torna visibile quando i provider del nuovo bambino sono pronti.

Se una preferenza non si salva, l'interfaccia torna al valore precedente. I backup singoli sono per bambino; per trasferire una famiglia c'è un solo file con tutti i bambini e i grandi, e la guida «Passa al telefono nuovo». Dal 27 ottobre 2026 il backup su file include anche tema, promemoria, villaggio e modalità apparecchio del bambino. Dopo il ripristino i promemoria vengono riprogrammati sul telefono, che può chiedere il permesso per le notifiche; se lo si nega, le impostazioni lo segnalano. I file precedenti lasciano questi dati come sono. Non esistono account, servizi remoti o raccolta di dati dei bambini.

## Verifica

Test unitari e di integrazione: registro famiglia corrotto, cambio profilo fallito, guardie, isolamento con SQLite reale (`tests/native-sqlite/family-profiles.test.ts`), journal del timer (pausa, riavvio, ripresa, migrazione del vecchio record, journal illeggibile), manici dei fratelli esclusi e assegnati, promemoria (orari, canali, rifiuto definitivo, autorizzazione provvisoria iOS, tocchi duplicati) e plugin che toglie l'entitlement push.

Restano da provare sui dispositivi: notifiche a schermo bloccato con impostazioni reali, lettori di schermo, font di sistema ingranditi e il manico HX6322/04.
