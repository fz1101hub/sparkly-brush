# Contenuti da validare — funzioni richieste (27 ottobre 2026)

Questo documento raccoglie **tutti i testi educativi** introdotti con le quattro funzioni richieste
(Quiz del sorriso, nomi dei denti in altre lingue, modalità apparecchio, attività del villaggio) e con il loro
completamento del 27 ottobre (nuovi tipi di domanda, «ascolta e ripeti», orto, storie, piazza, casa del topolino)
perché siano rivisti **prima della pubblicazione**:

- da un **dentista pediatrico** o un ortodontista per i contenuti di salute (quiz, consigli per l’apparecchio, visita);
- da **madrelingua** per i nomi dei denti e le traduzioni in inglese, tedesco, francese, spagnolo, portoghese (brasiliano), olandese, polacco, rumeno, ucraino e arabo.

Il documento è generato dai file sorgente: se si corregge un testo, va corretto lì. Dal 26 dicembre quiz, storie,
episodi, nomi dei denti, cibi e bolle sono in `lib/learning/content/`, **un file per lingua** (`it.ts`, `en.ts`, `de.ts`,
`fr.ts`, `es.ts`, `pt.ts`, `nl.ts`, `pl.ts`, `ro.ts`, `uk.ts`, `ar.ts`): a ogni madrelingua basta il suo. Le fonti e la risposta giusta di ogni
domanda sono in `lib/learning/quiz-content.ts`. I testi delle schermate sono in `locales/it/` e
`locales/{en,de,fr,es,pt,nl,pl,ro,uk,ar}.ts` con le stesse chiavi indicate qui.

**25 dicembre 2026:** l’audit ha corretto 508 testi nelle otto lingue (grammatica, plurali, frasi che non corrispondevano all’app). Non è una validazione clinica né di madrelingua: portoghese, olandese e polacco vanno rivisti come le altre lingue.

**26 dicembre 2026:** aggiunti 12 domande del quiz, 3 storie, la seconda stagione della storia a puntate, le età di
eruzione dei denti e la traduzione in portoghese, olandese e polacco di tutti i contenuti educativi, prima in inglese.
Niente di questo è stato rivisto da un dentista o da un madrelingua: i dubbi già noti sono nella sezione 11.

**26 dicembre 2026, terza serie:** aggiunti rumeno, ucraino e arabo (interfaccia, storie, quiz, nomi dei denti e testi
nativi) e i testi su fastidi, domande per il dentista e spazzolino manuale: sezione 12. Controllati solo struttura,
plurali, alfabeto e nomi dei pulsanti; **da validare tutti**.

**27 dicembre 2026, quarta serie:** aggiunti il pronto soccorso dei denti, il calendario per ciuccio e pollice e i testi
su controlli e spese, in undici lingue: sezione 13. **Il pronto soccorso va approvato da un dentista prima di pubblicare
l’app**: qui un errore può fare danno.

**27 dicembre 2026, quinta serie:** aggiunti la guida per lavare i denti ai bambini, «Che cosa mi fa la dentista?», i
punti della bocca del diario dei fastidi e i testi su medaglie, anno, libretto e canzone, in undici lingue: sezione 14.
**Guida e cure vanno approvate da un dentista prima di pubblicare l’app.**

**27 dicembre 2026, rilettura delle due serie:** confrontati con l’italiano tutti i 332 testi nuovi nelle undici lingue.
Corretti 81 testi: «è uscito un dente» (in italiano, francese, rumeno e arabo sembrava un dente che spunta), «subito»
troppo debole in portoghese, «dopo i 3 anni» che poteva sembrare una durata, il genere di «dente» in arabo e il nome del
file spagnolo dell’anno. È una rilettura automatica: **non sostituisce quella di un madrelingua**.

Legenda della revisione: ☐ da rivedere · ☑ approvato · ✎ da correggere (annotare accanto).

## 1. Quiz del sorriso

51 domande in 6 categorie. Livello 1 = bambini di 4–6 anni, livello 2 = 7–9 anni.
Nei dati la risposta corretta delle domande a scelta è sempre la prima; l’app le mescola. Testo in italiano;
le versioni nelle altre lingue sono in `lib/learning/content/`, con lo stesso identificativo.

### Corpo

**☐ `body-enamel`** — livello 1

- Domanda: Lo smalto dei denti è la parte più dura del corpo umano.
- Vero o falso: **Vero**
- Curiosità mostrata dopo la risposta: Vero! Lo smalto è più duro delle ossa. Però non si ripara da solo: per questo va protetto ogni giorno.
- Fonte: Anatomia dentale: lo smalto è il tessuto più mineralizzato del corpo.

**☐ `body-baby-teeth`** — livello 1

- Domanda: Quanti denti da latte ha un bambino?
- Risposta corretta: **20**
- Risposte sbagliate: 32 · 10
- Curiosità mostrata dopo la risposta: I denti da latte sono 20. Poi, uno alla volta, lasciano il posto ai denti definitivi.
- Fonte: Dentatura decidua: 20 elementi.

**☐ `body-adult-teeth`** — livello 2

- Domanda: Quanti denti ha un adulto, contando quelli del giudizio?
- Risposta corretta: **32**
- Risposte sbagliate: 20 · 40
- Curiosità mostrata dopo la risposta: Un adulto ha 32 denti, compresi i 4 denti del giudizio, che a volte non spuntano mai.
- Fonte: Dentatura permanente: 32 elementi compresi i terzi molari.

**☐ `body-incisors`** — livello 1

- Domanda: Quali denti servono per tagliare il cibo, come quando mordi una mela?
- Risposta corretta: **Gli incisivi**
- Risposte sbagliate: I molari · I denti del giudizio
- Curiosità mostrata dopo la risposta: Gli incisivi, davanti, tagliano. I canini strappano e i molari, in fondo, macinano il cibo.
- Fonte: Funzione dei gruppi dentari: incisivi, canini, molari.

**☐ `body-six-year-molars`** — livello 2

- Domanda: Verso i 6 anni spuntano i primi molari definitivi, dietro i denti da latte, senza che ne cada nessuno.
- Vero o falso: **Vero**
- Curiosità mostrata dopo la risposta: Vero! Sono i «molari dei sei anni»: arrivano in fondo alla bocca e vanno spazzolati bene, perché sono difficili da raggiungere.
- Fonte: Eruzione dei primi molari permanenti verso i 6 anni, distalmente ai secondi molari decidui.

**☐ `order-growing-up`** — livello 1

- Domanda: Metti in ordine, dal primo all’ultimo: che cosa succede ai denti crescendo?
- Ordine giusto: 1. Spunta il primo dente da latte → 2. Cade il primo dente da latte → 3. Spunta un dente del giudizio
- Curiosità mostrata dopo la risposta: Il primo dente spunta verso i 6 mesi, il primo cade verso i 6 anni e i denti del giudizio arrivano da grandi, a volte mai.
- Fonte: Cronologia dell’eruzione: primo dente deciduo verso i 6 mesi, prima permuta verso i 6 anni, terzi molari tra 17 e 25 anni.

**☐ `body-saliva`** — livello 2

- Domanda: La saliva aiuta a proteggere i denti.
- Vero o falso: **Vero**
- Curiosità mostrata dopo la risposta: Vero! La saliva porta via i resti di cibo e rende meno forti gli acidi.
- Fonte: Saliva: detersione, effetto tampone sugli acidi e remineralizzazione dello smalto (American Dental Association, Saliva).

**☐ `body-root`** — livello 2

- Domanda: Quale parte del dente non si vede?
- Risposta corretta: **La radice**
- Risposte sbagliate: La corona · Lo smalto
- Curiosità mostrata dopo la risposta: La radice sta nascosta sotto la gengiva e tiene il dente ben fermo, come le radici di un albero.
- Fonte: Anatomia dentale: la radice è inserita nell’osso alveolare, sotto la gengiva.

### Igiene

**☐ `hygiene-twice`** — livello 1

- Domanda: Quante volte al giorno bisogna lavarsi i denti?
- Risposta corretta: **Almeno 2**
- Risposte sbagliate: Una alla settimana · Solo quando fanno male
- Curiosità mostrata dopo la risposta: Almeno 2 volte al giorno: al mattino e soprattutto la sera, prima di dormire.
- Fonte: Raccomandazioni di igiene orale: spazzolare almeno due volte al giorno.

**☐ `hygiene-two-minutes`** — livello 1

- Domanda: Quanto deve durare una spazzolata?
- Risposta corretta: **2 minuti**
- Risposte sbagliate: 10 secondi · Mezz’ora
- Curiosità mostrata dopo la risposta: 2 minuti: 30 secondi per ognuna delle quattro zone della bocca.
- Fonte: Raccomandazioni di igiene orale: spazzolata di 2 minuti.

**☐ `hygiene-replace-brush`** — livello 2

- Domanda: Ogni quanto si cambia lo spazzolino o la testina?
- Risposta corretta: **Ogni 3 mesi**
- Risposte sbagliate: Ogni giorno · Ogni 5 anni
- Curiosità mostrata dopo la risposta: Circa ogni 3 mesi, o prima se le setole sono rovinate: setole stanche puliscono peggio.
- Fonte: Indicazioni dei produttori e delle associazioni dentali: sostituzione ogni 3 mesi circa o prima se usurato.

**☐ `hygiene-tongue`** — livello 1

- Domanda: Anche la lingua si può spazzolare, con delicatezza.
- Vero o falso: **Vero**
- Curiosità mostrata dopo la risposta: Vero! Sulla lingua vivono tanti batteri: spazzolarla piano aiuta ad avere l’alito fresco.
- Fonte: Igiene orale: pulizia delicata della lingua contro l’alitosi.

**☐ `hygiene-floss`** — livello 2

- Domanda: Dove arriva il filo interdentale meglio dello spazzolino?
- Risposta corretta: **Tra un dente e l’altro**
- Risposte sbagliate: Sulla lingua · Sul palato
- Curiosità mostrata dopo la risposta: Tra un dente e l’altro, dove le setole fanno fatica a entrare. Ai più piccoli lo passa un adulto.
- Fonte: Igiene interprossimale: filo interdentale tra i denti, con aiuto dell’adulto per i bambini.

**☐ `order-evening`** — livello 1

- Domanda: Metti in ordine: che cosa fai la sera?
- Ordine giusto: 1. Mangio la cena → 2. Mi lavo i denti → 3. Vado a dormire
- Curiosità mostrata dopo la risposta: Prima la cena, poi lo spazzolino e poi a nanna: dopo aver lavato i denti, solo un po’ d’acqua.
- Fonte: Igiene orale pediatrica: spazzolare prima di dormire e poi bere solo acqua.

**☐ `hygiene-pea`** — livello 1

- Domanda: Quanto dentifricio serve a un bambino dai 3 ai 6 anni?
- Risposta corretta: **Quanto un pisello**
- Risposte sbagliate: Mezzo tubetto · Un cucchiaio pieno
- Curiosità mostrata dopo la risposta: Ne basta quanto un pisello. Alla fine si sputa, senza ingoiarlo.
- Fonte: American Dental Association e AAPD: dai 3 ai 6 anni dentifricio al fluoro in quantità pari a un pisello.

**☐ `hygiene-spit`** — livello 2

- Domanda: Dopo lo spazzolino si sputa il dentifricio, e non serve sciacquarsi con tanta acqua.
- Vero o falso: **Vero**
- Curiosità mostrata dopo la risposta: Vero! Così il fluoro del dentifricio resta più a lungo sui denti.
- Fonte: NHS, How to keep your teeth clean: sputare il dentifricio e non risciacquare subito, per non portare via il fluoro.

**☐ `hygiene-gentle`** — livello 1

- Domanda: Come si passa lo spazzolino sui denti?
- Risposta corretta: **Con dolcezza, su tutti i denti**
- Risposte sbagliate: Fortissimo, su un dente solo · Solo sui denti davanti
- Curiosità mostrata dopo la risposta: Con dolcezza: premere troppo può dare fastidio alle gengive. E senza dimenticare i denti in fondo.
- Fonte: American Dental Association: spazzolare con movimenti delicati tutte le superfici dei denti.

**☐ `order-brushing`** — livello 1

- Domanda: Metti in ordine: come ci si lava i denti?
- Ordine giusto: 1. Metto il dentifricio sullo spazzolino → 2. Spazzolo per 2 minuti → 3. Sputo il dentifricio
- Curiosità mostrata dopo la risposta: Prima il dentifricio, poi 2 minuti di spazzolino, e alla fine si sputa. Fatto!
- Fonte: Sequenza della spazzolata: dentifricio, due minuti, sputare.

### Cibo

**☐ `food-cheese`** — livello 1

- Domanda: Quale spuntino è più amico dei denti?
- Risposta corretta: **🧀 Un pezzetto di formaggio**
- Risposte sbagliate: 🍬 Le caramelle · 🥤 Una bibita gassata
- Curiosità mostrata dopo la risposta: Il formaggio! Caramelle e bibite zuccherate restano sui denti e nutrono i batteri.
- Fonte: Alimentazione e carie: spuntini senza zuccheri aggiunti.

**☐ `food-plaque-acids`** — livello 2

- Domanda: I batteri della placca trasformano lo zucchero in acidi che rovinano lo smalto.
- Vero o falso: **Vero**
- Curiosità mostrata dopo la risposta: Vero! Per questo la placca va tolta ogni giorno con lo spazzolino.
- Fonte: Eziologia della carie: i batteri della placca fermentano gli zuccheri producendo acidi.

**☐ `food-water`** — livello 1

- Domanda: Bere un po’ d’acqua dopo uno spuntino aiuta a portare via lo zucchero.
- Vero o falso: **Vero**
- Curiosità mostrata dopo la risposta: Vero! L’acqua è la bevanda migliore per i denti.
- Fonte: Indicazioni alimentari: l’acqua come bevanda preferita per i denti.

**☐ `food-frequency`** — livello 2

- Domanda: Cosa fa più male ai denti?
- Risposta corretta: **Mangiare dolcetti tante volte durante il giorno**
- Risposte sbagliate: Mangiare un dolce dopo pranzo · Mangiare frutta a colazione
- Curiosità mostrata dopo la risposta: Piluccare dolci tante volte al giorno: i denti non hanno mai il tempo di riposare dagli attacchi degli acidi.
- Fonte: Eziologia della carie: la frequenza di assunzione degli zuccheri conta più della quantità.

**☐ `food-acidic-drinks`** — livello 2

- Domanda: Le bibite acide, anche senza zucchero, possono indebolire lo smalto.
- Vero o falso: **Vero**
- Curiosità mostrata dopo la risposta: Vero! Gli acidi di alcune bibite consumano piano piano lo smalto. Meglio l’acqua.
- Fonte: Erosione dentale da bevande acide.

**☐ `food-after-brushing`** — livello 1

- Domanda: Dopo lo spazzolino della sera, prima di dormire, è meglio bere solo acqua.
- Vero o falso: **Vero**
- Curiosità mostrata dopo la risposta: Vero! Di notte in bocca c’è meno saliva: l’acqua non lascia zuccheri sui denti.
- Fonte: NHS e società di odontoiatria pediatrica: dopo lo spazzolino della sera solo acqua; di notte il flusso di saliva diminuisce.

### Animali

**☐ `animals-sharks`** — livello 1

- Domanda: Gli squali perdono e sostituiscono tantissimi denti durante la vita.
- Vero o falso: **Vero**
- Curiosità mostrata dopo la risposta: Vero! Hanno file di denti di ricambio pronte a prendere il posto di quelli persi.
- Fonte: Zoologia: polifiodontia degli squali, denti sostituiti di continuo.

**☐ `animals-beaver`** — livello 2

- Domanda: Perché i denti del castoro sono arancioni?
- Risposta corretta: **Contengono ferro**
- Risposte sbagliate: Mangia carote · Sono sporchi
- Curiosità mostrata dopo la risposta: Lo smalto del castoro contiene ferro, che lo rende arancione e molto resistente per rosicchiare il legno.
- Fonte: Zoologia: lo smalto degli incisivi del castoro contiene ferro (colore arancione).

**☐ `animals-elephant`** — livello 1

- Domanda: Le zanne dell’elefante sono denti.
- Vero o falso: **Vero**
- Curiosità mostrata dopo la risposta: Vero! Sono incisivi lunghissimi che continuano a crescere per tutta la vita.
- Fonte: Zoologia: le zanne dell’elefante sono incisivi a crescita continua.

**☐ `animals-chickens`** — livello 1

- Domanda: Le galline hanno i denti.
- Vero o falso: **Falso**
- Curiosità mostrata dopo la risposta: Falso! Gli uccelli non hanno denti: le galline ingoiano piccoli sassolini che le aiutano a sminuzzare il cibo.
- Fonte: Zoologia: gli uccelli moderni non hanno denti; ventriglio e gastroliti.

**☐ `animals-rabbits`** — livello 2

- Domanda: I denti dei conigli non smettono mai di crescere.
- Vero o falso: **Vero**
- Curiosità mostrata dopo la risposta: Vero! Si consumano masticando fieno ed erba, per questo i conigli rosicchiano sempre.
- Fonte: Zoologia: denti a crescita continua dei lagomorfi.

**☐ `whose-shark`** — livello 1

- Domanda: Di chi è questo dente? È a punta come un triangolo, e dietro ce ne sono file intere di ricambio.
- Risposta corretta: **🦈 Dello squalo**
- Risposte sbagliate: 🐄 Della mucca · 🐇 Del coniglio
- Curiosità mostrata dopo la risposta: Dello squalo! Quando perde un dente, quello della fila dietro si sposta in avanti e prende il suo posto.
- Fonte: Zoologia: i denti degli squali sono disposti in file di ricambio che avanzano (polifiodontia).

**☐ `whose-child`** — livello 1

- Domanda: Di chi sono questi denti? Sono 20, piccoli e bianchi, e verso i 6 anni cominciano a cadere uno alla volta.
- Risposta corretta: **🧒 Di un bambino**
- Risposte sbagliate: 🦈 Dello squalo · 🐄 Della mucca
- Curiosità mostrata dopo la risposta: Di un bambino! Sono i denti da latte: sotto, i denti definitivi aspettano il loro turno.
- Fonte: Dentatura decidua: 20 elementi; la permuta inizia verso i 6 anni.

**☐ `whose-cow`** — livello 2

- Domanda: Di chi sono questi denti? In fondo alla bocca sono larghi e piatti per macinare l’erba, e davanti, in alto, non ci sono incisivi.
- Risposta corretta: **🐄 Della mucca**
- Risposte sbagliate: 🦈 Dello squalo · 🐍 Del serpente
- Curiosità mostrata dopo la risposta: Della mucca! Al posto degli incisivi di sopra ha un cuscinetto duro di gengiva: strappa l’erba e poi la mastica a lungo.
- Fonte: Zoologia: i bovini non hanno incisivi superiori (cuscinetto dentale) e hanno molari piatti per ruminare.

**☐ `whose-snake`** — livello 2

- Domanda: Di chi sono questi denti? Sono due, lunghi e sottili, e alcuni hanno dentro un canale, come una cannuccia.
- Risposta corretta: **🐍 Del serpente velenoso**
- Risposte sbagliate: 🐇 Del coniglio · 🐄 Della mucca
- Curiosità mostrata dopo la risposta: Del serpente velenoso! Da quei denti, chiamati zanne, esce il veleno. Gli animali selvatici si guardano da lontano.
- Fonte: Zoologia: le zanne dei serpenti velenosi sono scanalate o cave (per esempio nelle vipere).

**☐ `whose-crocodile`** — livello 2

- Domanda: Di chi sono questi denti? Sono tanti, a forma di cono, quasi tutti uguali, e quando uno cade ne cresce uno nuovo, moltissime volte.
- Risposta corretta: **🐊 Del coccodrillo**
- Risposte sbagliate: 🐘 Dell’elefante · 🐴 Del cavallo
- Curiosità mostrata dopo la risposta: Del coccodrillo! Ogni dente può essere sostituito decine di volte nella vita. Noi invece abbiamo solo due serie: da latte e definitivi.
- Fonte: Zoologia: negli alligatori ogni dente può essere sostituito fino a circa 50 volte (Wu et al., PNAS 2013).

**☐ `animals-snail`** — livello 2

- Domanda: Le chiocciole hanno migliaia di dentini piccolissimi.
- Vero o falso: **Vero**
- Curiosità mostrata dopo la risposta: Vero! Stanno su una specie di lingua ruvida, che si chiama radula, e servono a grattare le foglie.
- Fonte: Zoologia: radula dei gasteropodi, con migliaia di denticoli.

**☐ `animals-narwhal`** — livello 2

- Domanda: Che cos’è la lunga punta che spunta dalla testa del narvalo?
- Risposta corretta: **Un dente**
- Risposte sbagliate: Un corno · Un ramo
- Curiosità mostrata dopo la risposta: È un dente! Cresce a spirale e può superare i 2 metri.
- Fonte: Zoologia: la zanna del narvalo è un canino che cresce a spirale, lungo fino a circa 2,5–3 metri.

**☐ `animals-blue-whale`** — livello 1

- Domanda: La balenottera azzurra mastica con denti enormi.
- Vero o falso: **Falso**
- Curiosità mostrata dopo la risposta: Falso! Non ha denti: ha i fanoni, che filtrano l’acqua e trattengono gamberetti piccolissimi.
- Fonte: Zoologia: i misticeti (come la balenottera azzurra) hanno fanoni e si nutrono soprattutto di krill.

### Storia

**☐ `history-egyptians`** — livello 1

- Domanda: Già gli antichi Egizi usavano polveri speciali per pulirsi i denti.
- Vero o falso: **Vero**
- Curiosità mostrata dopo la risposta: Vero! Mescolavano ingredienti come gusci d’uovo e cenere per strofinare i denti.
- Fonte: Storia dell’igiene orale: polveri dentifricie nell’antico Egitto (ricette con gusci d’uovo, cenere, mirra).

**☐ `history-china-toothbrush`** — livello 2

- Domanda: Dove è nato lo spazzolino con le setole simile a quello di oggi?
- Risposta corretta: **In Cina**
- Risposte sbagliate: In Australia · Sulla Luna
- Curiosità mostrata dopo la risposta: In Cina, alla fine del Quattrocento: le setole erano di maiale e il manico di osso o di bambù.
- Fonte: Storia dello spazzolino: spazzolino a setole di maiale in Cina, fine XV secolo (1498).

**☐ `history-fauchard`** — livello 2

- Domanda: Chi è considerato il padre del dentista moderno?
- Risposta corretta: **Pierre Fauchard**
- Risposte sbagliate: Leonardo da Vinci · Cristoforo Colombo
- Curiosità mostrata dopo la risposta: Il francese Pierre Fauchard: nel 1728 scrisse il primo grande libro su come curare i denti.
- Fonte: Storia dell’odontoiatria: Pierre Fauchard, «Le Chirurgien Dentiste» (1728).

**☐ `history-washington`** — livello 2

- Domanda: La dentiera di George Washington era di legno.
- Vero o falso: **Falso**
- Curiosità mostrata dopo la risposta: Falso! È una leggenda: era fatta di avorio, metallo e denti veri.
- Fonte: Storia: le protesi di George Washington (avorio, metallo, denti umani e animali), non legno.

**☐ `history-addis`** — livello 2

- Domanda: In Inghilterra, alla fine del Settecento, William Addis iniziò a produrre tanti spazzolini. Dove si racconta che gli venne l’idea?
- Risposta corretta: **In prigione**
- Risposte sbagliate: In spiaggia · Al circo
- Curiosità mostrata dopo la risposta: In prigione, così si racconta: con un osso e delle setole costruì uno spazzolino e, uscito, aprì una fabbrica.
- Fonte: Storia dello spazzolino: William Addis, Inghilterra, circa 1780 (aneddoto della prigione).

**☐ `order-toothbrush`** — livello 2

- Domanda: Metti in ordine, dal più antico al più recente.
- Ordine giusto: 1. Gli antichi Egizi puliscono i denti con una polvere → 2. In Cina nasce lo spazzolino con le setole → 3. Arriva lo spazzolino elettrico
- Curiosità mostrata dopo la risposta: Le polveri egizie hanno migliaia di anni, lo spazzolino con le setole nasce in Cina nel 1498 e quello elettrico negli anni Cinquanta del Novecento.
- Fonte: Storia dell’igiene orale: polveri dentifricie egizie; spazzolino a setole in Cina (1498); primi spazzolini elettrici in commercio negli anni Cinquanta (Svizzera, 1954).

**☐ `order-dentistry`** — livello 2

- Domanda: Metti in ordine, dal più antico al più recente.
- Ordine giusto: 1. Pierre Fauchard scrive il primo grande libro sui denti → 2. William Addis produce tanti spazzolini in Inghilterra → 3. Nasce la Giornata mondiale della salute orale
- Curiosità mostrata dopo la risposta: Fauchard scrisse il suo libro nel 1728, Addis iniziò verso il 1780 e la Giornata mondiale della salute orale esiste dal 2007.
- Fonte: Pierre Fauchard, «Le Chirurgien Dentiste» (1728); William Addis, circa 1780; FDI World Oral Health Day dal 2007 (il 20 marzo dal 2013).

**☐ `history-nylon`** — livello 2

- Domanda: Nel 1938 arrivarono gli spazzolini con setole di un materiale nuovo. Quale?
- Risposta corretta: **Il nylon**
- Risposte sbagliate: Il ferro · La carta
- Curiosità mostrata dopo la risposta: Il nylon! Prima le setole erano spesso peli di animali, per esempio di cinghiale.
- Fonte: Library of Congress, Who invented the toothbrush: setole di nylon dal 1938 (DuPont).

### Tradizioni nel mondo

**☐ `world-ratoncito-perez`** — livello 1

- Domanda: In Spagna, chi porta un regalino in cambio del dente caduto?
- Risposta corretta: **Il topolino Ratoncito Pérez**
- Risposte sbagliate: Un drago · Il gatto
- Curiosità mostrata dopo la risposta: Il Ratoncito Pérez, un topolino! In Italia arrivano il topolino o la fatina dei denti.
- Fonte: Tradizioni: Ratoncito Pérez (Spagna e America Latina).

**☐ `world-petite-souris`** — livello 1

- Domanda: In Francia, chi passa a prendere il dente sotto il cuscino?
- Risposta corretta: **La petite souris, una topolina**
- Risposte sbagliate: Un pirata · Un orso
- Curiosità mostrata dopo la risposta: La petite souris, la piccola topolina: lascia una monetina in cambio del dente.
- Fonte: Tradizioni: la petite souris (Francia, Belgio).

**☐ `world-tooth-fairy`** — livello 1

- Domanda: Nei paesi di lingua inglese, chi porta un dono per il dente caduto?
- Risposta corretta: **La fatina dei denti**
- Risposte sbagliate: Il lupo · Un robot
- Curiosità mostrata dopo la risposta: La Tooth Fairy, la fatina dei denti: prende il dente e lascia una sorpresa.
- Fonte: Tradizioni: Tooth Fairy (paesi anglofoni).

**☐ `world-roof`** — livello 2

- Domanda: In alcuni paesi dell’Asia i bambini lanciano il dente da latte sul tetto, sperando che il nuovo cresca forte.
- Vero o falso: **Vero**
- Curiosità mostrata dopo la risposta: Vero! È una tradizione di vari paesi asiatici: i denti di sotto vanno sul tetto, quelli di sopra verso terra.
- Fonte: Tradizioni: lancio dei denti da latte sul tetto o verso terra (Giappone, Corea, Cina, Vietnam).

**☐ `world-oral-health-day`** — livello 2

- Domanda: In che giorno si celebra la Giornata mondiale della salute orale?
- Risposta corretta: **20 marzo**
- Risposte sbagliate: 25 dicembre · 1 gennaio
- Curiosità mostrata dopo la risposta: Il 20 marzo: in tutto il mondo si ricorda quanto sono importanti denti e bocca sani.
- Fonte: FDI World Dental Federation: World Oral Health Day, 20 marzo.

**☐ `world-astronauts`** — livello 1

- Domanda: Anche gli astronauti si lavano i denti nello spazio.
- Vero o falso: **Vero**
- Curiosità mostrata dopo la risposta: Vero! Usano pochissima acqua, perché lassù le gocce galleggiano.
- Fonte: NASA ed ESA: igiene orale degli astronauti sulla Stazione spaziale internazionale.

## 2. Nomi dei denti in undici lingue

Usati nella mappa della bocca (Esplora, Trova il dente, Memory) e letti ad alta voce con la sintesi vocale
del telefono. I denti da latte sono 20 (senza premolari né denti del giudizio), i permanenti 32.

| Tipo | Italiano | English | Deutsch | Français | Español |
| --- | --- | --- | --- | --- | --- |
| ☐ centralIncisor | incisivo centrale | central incisor | mittlerer Schneidezahn | incisive centrale | incisivo central |
| ☐ lateralIncisor | incisivo laterale | lateral incisor | seitlicher Schneidezahn | incisive latérale | incisivo lateral |
| ☐ canine | canino | canine | Eckzahn | canine | colmillo |
| ☐ premolar | premolare | premolar | kleiner Backenzahn | prémolaire | premolar |
| ☐ molar | molare | molar | großer Backenzahn | molaire | muela |
| ☐ wisdom | dente del giudizio | wisdom tooth | Weisheitszahn | dent de sagesse | muela del juicio |

| Tipo | Português | Nederlands | Polski |
| --- | --- | --- | --- |
| ☐ centralIncisor | incisivo central | middelste snijtand | siekacz przyśrodkowy |
| ☐ lateralIncisor | incisivo lateral | zijdelingse snijtand | siekacz boczny |
| ☐ canine | canino | hoektand | kieł |
| ☐ premolar | pré-molar | kleine kies | przedtrzonowiec |
| ☐ molar | molar | grote kies | trzonowiec |
| ☐ wisdom | dente do siso | verstandskies | ząb mądrości |

| Tipo | Română | Українська | العربية |
| --- | --- | --- | --- |
| ☐ centralIncisor | incisiv central | центральний різець | القاطع المركزي |
| ☐ lateralIncisor | incisiv lateral | бічний різець | القاطع الجانبي |
| ☐ canine | canin | ікло | الناب |
| ☐ premolar | premolar | премоляр | الضاحك |
| ☐ molar | molar | моляр | الضرس |
| ☐ wisdom | măsea de minte | зуб мудрості | ضرس العقل |

Domande per i madrelingua: il termine è quello che un bambino sente dal dentista? (per esempio «muela» o
«molar» in spagnolo, «Backenzahn» o «Molar» in tedesco). La mappa mostra la bocca vista di fronte: il lato destro
del bambino è a sinistra dello schermo.

### Molari dei 6 anni e numerazione FDI

- ☐ `toothNames.sixYearLegend`: ★ Denti dei 6 anni: nuovi da proteggere
- ☐ `toothNames.sixYear`: Dente dei 6 anni! Spunta verso i 6 anni dietro l’ultimo dente da latte, senza che ne cada uno. È un dente definitivo: spazzolalo bene, fino in fondo.

La numerazione FDI segue lo schema a due cifre: quadrante 1–4 per i denti permanenti e 5–8 per quelli da latte,
a partire dall’arcata superiore destra del bambino; seconda cifra dal centro verso il fondo. I primi molari
permanenti (16, 26, 36, 46) hanno la stella.

## 3. Modalità apparecchio

### Passaggi della routine di cura

Ogni tipo di apparecchio ha la sua routine dopo lo spazzolino; il passaggio principale ha un timer regolabile dal genitore (30, 60, 90 o 120 secondi).

- ☐ `braces.step.interdental`: Passa lo scovolino tra gli attacchi, come ti ha mostrato l’ortodontista.
- ☐ `braces.step.mirror`: Controlla allo specchio che attacchi e filo siano puliti.
- ☐ `braces.step.takeOut`: Togli l’apparecchio prima di lavarti i denti.
- ☐ `braces.step.cleanAppliance`: Pulisci l’apparecchio con lo spazzolino e acqua tiepida.
- ☐ `braces.step.putBack`: Rimetti l’apparecchio o tienilo nella sua custodia.
- ☐ `braces.step.cleanAligners`: Pulisci le mascherine con lo spazzolino e acqua fresca.
- ☐ `braces.step.refitAligners`: Rimetti le mascherine, a denti puliti.
- ☐ `braces.step.gentleBrush`: Spazzola con delicatezza i denti vicino all’espansore.
- ☐ `braces.step.checkFood`: Controlla allo specchio che non sia rimasto cibo sotto l’espansore.

### Consigli per tipo di apparecchio

- ☐ `braces.tip.fixed.1`: Spazzola sopra e sotto gli attacchi, con lo spazzolino un po’ inclinato.
- ☐ `braces.tip.fixed.2`: Usa lo scovolino tra gli attacchi, come ti ha mostrato l’ortodontista.
- ☐ `braces.tip.fixed.3`: Evita cibi molto duri o appiccicosi, come caramelle gommose e torroni.
- ☐ `braces.tip.fixed.4`: Se un attacco si stacca o un filo punge, avvisa un adulto: chiamerà l’ortodontista.
- ☐ `braces.tip.fixed.5`: Se qualcosa irrita la guancia, l’ortodontista può consigliarti la cera apposita.
- ☐ `braces.tip.removable.1`: Togli l’apparecchio prima di lavarti i denti e lavalo a parte.
- ☐ `braces.tip.removable.2`: Lavalo con lo spazzolino e acqua tiepida, mai bollente.
- ☐ `braces.tip.removable.3`: Quando non lo indossi, tienilo sempre nella sua custodia.
- ☐ `braces.tip.removable.4`: Indossalo per il tempo che ti ha indicato l’ortodontista.
- ☐ `braces.tip.aligners.1`: Togli le mascherine per mangiare e per bere qualcosa che non sia acqua.
- ☐ `braces.tip.aligners.2`: Lavati i denti prima di rimetterle.
- ☐ `braces.tip.aligners.3`: Puliscile con lo spazzolino e acqua fresca: l’acqua calda le può deformare.
- ☐ `braces.tip.aligners.4`: Indossale per le ore al giorno indicate dall’ortodontista.
- ☐ `braces.tip.aligners.5`: Quando non le indossi, tienile nella custodia.
- ☐ `braces.tip.expander.1`: Spazzola con delicatezza i denti vicino all’espansore.
- ☐ `braces.tip.expander.2`: Dopo i pasti controlla che non sia rimasto cibo sotto l’espansore.
- ☐ `braces.tip.expander.3`: Le attivazioni con la chiavetta le fa un adulto, seguendo il calendario dell’ortodontista.
- ☐ `braces.tip.expander.4`: Se senti un dolore forte o qualcosa si muove, avvisa subito un adulto.

### Avvertenza mostrata nella schermata

- ☐ `braces.disclaimer`: Questi consigli non sostituiscono le indicazioni del tuo ortodontista: segui sempre quello che ti ha detto.

### Parole della creatura

- ☐ `braces.creatureSays`: Anche io ho l’apparecchio! Puliamolo insieme.

### Sorriso nuovo (dopo aver tolto l’apparecchio)

- ☐ `braces.newSmileSuffix`: , con il sorriso nuovo
- ☐ `braces.newSmileTitle`: Sorriso nuovo!
- ☐ `braces.newSmileText`: Per due settimane la tua creatura brilla insieme al tuo sorriso nuovo.

### Missioni dell’apparecchio

- ☐ `braces.missions.title`: Missioni dell’apparecchio
- ☐ `braces.missions.today`: Cura dell’apparecchio di oggi
- ☐ `braces.missions.week`: Settimana con l’apparecchio pulito
- ☐ `braces.missions.note`: Si completano con la cura dell’apparecchio, dopo lo spazzolino. Non danno monete: il premio è un sorriso pulito.
- ☐ `braces.missions.open`: Vai alla cura dell’apparecchio

## 4. Visita dal dentista (Studio della dottoressa Dentina)

### Passaggi della visita guidata

- ☐ `visit.title`: Prepara la visita dal dentista
- ☐ `visit.progress`: Passo {current} di {total}
- ☐ `visit.step1.title`: In sala d’attesa
- ☐ `visit.step1.text`: Si aspetta un po’, magari leggendo un libro. Va bene sentirsi curiosi o un po’ agitati.
- ☐ `visit.step2.title`: La poltrona che si muove
- ☐ `visit.step2.text`: Ti siedi su una poltrona che si alza e si abbassa piano piano. Se vuoi una pausa, alza la mano.
- ☐ `visit.step3.title`: La luce
- ☐ `visit.step3.text`: Una lampada illumina la bocca, così la dentista vede bene. Se ti dà fastidio, puoi chiudere gli occhi.
- ☐ `visit.step4.title`: Lo specchietto
- ☐ `visit.step4.text`: La dentista guarda i denti con uno specchietto e li conta, uno per uno. Non fa male.
- ☐ `visit.step5.title`: Denti brillanti
- ☐ `visit.step5.text`: A volte i denti vengono lucidati con uno spazzolino speciale che fa un po’ il solletico.
- ☐ `visit.step6.title`: Bravissimo!
- ☐ `visit.step6.text`: Finito! Puoi fare tutte le domande che vuoi: la dentista è lì per aiutarti.
- ☐ `visit.done`: Sono pronto!
- ☐ `visit.previous`: Indietro

## 5. Orto dei cibi

Il bambino mette ogni cibo in uno dei due cesti. Dopo ogni risposta compare la spiegazione del gruppo.

| Gruppo | Cibi |
| --- | --- |
| ☐ Amici dei denti | 🧀 Formaggio, 🥕 Carota, 🍎 Mela, 💧 Acqua, 🥛 Latte, 🥦 Broccoli, 🥚 Uovo, 🥒 Cetriolo |
| ☐ Ogni tanto | 🍬 Caramelle, 🍭 Lecca-lecca, 🥤 Bibita gassata, 🍫 Cioccolato, 🍪 Biscotti, 🍩 Ciambella, 🍰 Torta, 🍯 Miele |

### Spiegazioni e consigli

- ☐ `garden.intro`: Per ogni cibo scegli il cesto: «amico dei denti» oppure «ogni tanto». Una partita costa 1 energia.
- ☐ `garden.best`: Il tuo record: {score} su 6
- ☐ `garden.question`: In quale cesto lo metti?
- ☐ `garden.friend`: Amico dei denti
- ☐ `garden.sometimes`: Ogni tanto
- ☐ `garden.wrong`: Quasi!
- ☐ `garden.whyFriend`: È un amico dei denti: non lascia zuccheri appiccicosi.
- ☐ `garden.whySometimes`: Ha tanti zuccheri: meglio ogni tanto, durante un pasto, e poi un sorso d’acqua.
- ☐ `garden.result`: Hai messo {score} cibi su {total} nel cesto giusto!
- ☐ `garden.tip`: Ricorda: per la sete, l’acqua è la migliore amica dei denti.

## 6. Storie della biblioteca

### ☐ Bloopi e la placca dispettosa

1. Una mattina Bloopi si svegliò con una sensazione strana: i denti sembravano coperti da un maglioncino appiccicoso.
2. «È la placca!» disse Moonbit. «Si forma ogni giorno, ma lo spazzolino la porta via.»
3. Bloopi spazzolò in alto, in basso, a destra e a sinistra, piano piano, per due minuti interi.
4. Alla fine sorrise allo specchio: i denti erano lisci e brillanti. «Ci vediamo stasera, placca: ti mando via di nuovo!»

### ☐ Il dente di Spriggo

1. A Spriggo dondolava un dente da giorni. Una sera, mordendo una mela, il dente cadde.
2. Spriggo lo mise in una scatolina sotto il cuscino. «Chissà se stanotte passerà il topolino…»
3. Nella notte il topolino arrivò in punta di piedi e prese il dente con cura: «Che dente pulito! Lo porterò nella mia casetta.»
4. Al mattino Spriggo trovò un biglietto: «Grazie! Lava bene il dente nuovo che spunterà.»

### ☐ Flarello e l’apparecchio

1. Un giorno l’ortodontista disse a Flarello: «Con un apparecchio i tuoi denti si metteranno in fila, come in una parata.»
2. All’inizio Flarello si sentiva un po’ strano. Poi scelse elastici arancioni, come le sue fiamme.
3. Ogni sera, dopo lo spazzolino, Flarello passava lo scovolino tra gli attacchi, con calma.
4. Il giorno in cui l’apparecchio fu tolto, Flarello fece il sorriso più grande di tutto il villaggio.

### ☐ Voltuff ha sete

1. Dopo una lunga corsa, Voltuff aveva tanta sete e vide una bibita frizzante e zuccherata.
2. «Aspetta!» disse Bloopi. «I batteri della bocca adorano lo zucchero e lo trasformano in acidi che rovinano i denti.»
3. Voltuff bevve un bel bicchiere d’acqua fresca. «È buonissima, e i miei denti sono contenti!»
4. Da quel giorno, quando ha sete, Voltuff sceglie l’acqua. Le bibite dolci? Solo ogni tanto.

### ☐ Moonbit e la notte

1. Moonbit si era già lavato i denti, quando sentì un profumino arrivare dalla cucina.
2. «Un biscottino solo…» pensò. Poi si toccò i denti con la lingua: erano lisci lisci.
3. «Se mangio adesso, i batteri faranno festa tutta la notte!» Così bevve un sorso d’acqua e tornò a letto.
4. Il biscotto lo mangiò il giorno dopo, a merenda. Ed era ancora più buono.

### ☐ Voltuff conta fino a venti

1. Voltuff andava dalla dottoressa Dentina per la prima volta, e la coda gli faceva le scintille.
2. «Oggi contiamo e basta», disse lei. «Uno specchietto, una luce, e i tuoi denti in fila.»
3. Contarono insieme, piano piano: uno, due, tre… fino a venti! Il diciottesimo faceva il solletico.
4. «Torno presto!» disse Voltuff uscendo. «Magari la prossima volta conto io.»

### ☐ Il nuovo vicino

1. In fondo alla bocca di Spriggo spuntò un dente nuovo, grande e un po’ timido.
2. «Nessuno mi vede, quaggiù», sospirava il dente. «E lo spazzolino non passa mai.»
3. Quella sera Spriggo aprì bene la bocca e arrivò fino in fondo. «Ciao! Non sapevo che ci fossi!»
4. Da allora, ogni mattina e ogni sera, Spriggo comincia proprio da lui: il suo nuovo vicino.

## 7. Piazza, casa del topolino e sera

### Feste in piazza

- ☐ `square.event.oralHealthDay.title`: Giornata mondiale della salute orale
- ☐ `square.event.oralHealthDay.tip`: Oggi tutto il mondo festeggia i sorrisi sani: fai vedere a qualcuno come spazzoli per due minuti!
- ☐ `square.event.halloween.title`: Halloween
- ☐ `square.event.halloween.tip`: Tanti dolcetti? Meglio mangiarne qualcuno insieme, dopo un pasto, che piluccarli tutto il giorno. E la sera, spazzolino!
- ☐ `square.event.holidays.title`: Feste di fine anno
- ☐ `square.event.holidays.tip`: Tra un dolce e l’altro, acqua da bere e spazzolino mattina e sera: anche in vacanza!

### Mostro della placca

- ☐ `square.bossTitle`: Il mostro della placca
- ☐ `square.bossText`: Ogni settimana torna con {hp} punti di forza: ogni spazzolata completa, da lunedì a domenica, gliene toglie uno.
- ☐ `square.bossHp`: Forza del mostro della placca
- ☐ `square.bossLeft`: Ancora {count} {count|colpo|colpi} di spazzolino per sconfiggerlo!
- ☐ `square.bossDefeated`: Sconfitto! Questa settimana la placca non ha scampo.

### Casa del topolino

- ☐ `mouse.intro`: Ti è caduto un dente da latte, o ne è spuntato uno nuovo? Toccalo sulla mappa e segnalo: il topolino porta i denti da latte nella sua casetta e dà il benvenuto a quelli nuovi.
- ☐ `mouse.count`: {count} {count|dente caduto|denti caduti}
- ☐ `mouse.hint`: Tocca un dente sulla mappa.
- ☐ `mouse.record`: È caduto oggi!
- ☐ `mouse.lostOn`: Caduto il {date}.
- ☐ `mouse.undo`: Non è ancora caduto
- ☐ `mouse.thanks`: Il topolino ringrazia: «Che dente pulito! Lava bene anche quello nuovo quando spunta».
- ☐ `mouse.listTitle`: I denti nella casetta
- ☐ `mouse.listItem`: {date}: {name}, {arch}, {side}

### Il villaggio dorme

- ☐ `village.asleep.short`: Il villaggio dorme fino alle {time}
- ☐ `village.asleep.text`: Shh, il villaggio dorme! I giochi riaprono domattina alle {time}. Intanto puoi leggere una storia in biblioteca.
- ☐ `village.asleep.banner`: Buonanotte: il villaggio dorme fino alle {time}. Biblioteca, museo e cura dell’apparecchio restano aperti.

## 8. Regole del villaggio da confermare con la famiglia

- ☐ Energia: 2 punti per ogni sessione di spazzolino completata oggi, al massimo 4 al giorno; si azzera a mezzanotte.
- ☐ Un giro di quiz, una partita a «Trova il dente» o a Memory costano 1 punto; esplorare, il museo, la visita e la cura dell’apparecchio sono gratuiti.
- ☐ Il genitore può togliere il limite di energia in Impostazioni.
- ☐ Le sessioni importate dallo spazzolino con orario approssimativo non danno energia (non si sa se sono di oggi).
- ☐ La sera il villaggio dorme dalle 20:30 (orario scelto dal genitore tra 19:30 e 21:00) alle 6:30: quiz, giochi dei denti, orto e laboratorio chiudono; biblioteca, museo, casa del topolino e cura dell’apparecchio restano aperti.
- ☐ Orto e laboratorio costano 1 energia; «ascolta e ripeti», biblioteca, piazza e casa del topolino sono gratuiti.
- ☐ Il mostro della placca ha 10 punti: una spazzolata completa toglie un punto, da lunedì a domenica.
- ☐ Le missioni dell’apparecchio e il laboratorio non danno né consumano monete o tesori.

## 9. Testi aggiunti sviluppando l’elenco delle idee (dal 27 ottobre)

Consigli di salute mostrati dopo la spazzolata, nella guida per la babysitter e nella schermata del manico.
Le curiosità «Lo sapevi?» dopo ogni sessione sono quelle del quiz (sezione 1), una diversa a ogni spazzolata.

### Quantità di dentifricio per età

Mostrata dopo la spazzolata e nella guida per la babysitter, secondo l’età scelta dal genitore (sotto i 3 anni, 3–6, dai 7).

- ☐ `dental.dose.rice`: una striscia piccola come un chicco di riso
- ☐ `dental.dose.pea`: una quantità grande come un pisello
- ☐ `dental.dose.unknown`: un chicco di riso sotto i 3 anni, un pisello dai 3 anni

### Dopo la spazzolata

- ☐ `afterBrush.title`: Dopo la spazzolata
- ☐ `afterBrush.spit`: Sputa il dentifricio, ma non sciacquare con l’acqua: il fluoro resta sui denti più a lungo.
- ☐ `afterBrush.dose`: Quanto dentifricio: {dose}.

### Passo extra a sorpresa (uno al giorno)

- ☐ `extraStep.step.tongue`: Spazzola piano anche la lingua.
- ☐ `extraStep.step.backTeeth`: Arriva bene ai denti in fondo, anche dietro.
- ☐ `extraStep.step.gumLine`: Spazzola con delicatezza dove il dente incontra la gengiva.
- ☐ `extraStep.step.innerFront`: Non dimenticare il retro dei denti davanti.
- ☐ `extraStep.step.slowCircles`: Fai piccoli cerchi lenti, senza premere forte.
- ☐ `extraStep.step.spit`: Alla fine sputa e non sciacquare.

### Superfici durante la sessione

Ogni zona della bocca è divisa in tre parti uguali: fuori, dentro, sopra (la superficie che mastica).

- ☐ `surface.outer`: Fuori
- ☐ `surface.inner`: Dentro
- ☐ `surface.chewing`: Sopra
- ☐ `surface.now`: Ora: {surface}

### Buonanotte della creatura

- ☐ `goodnight.line1`: Denti puliti, sogni d’oro. Domattina ci rivediamo!
- ☐ `goodnight.line2`: Ora niente più cibo: solo un po’ d’acqua e poi a nanna.
- ☐ `goodnight.line3`: Mentre dormi, i tuoi denti puliti riposano tranquilli.
- ☐ `goodnight.line4`: Che bella giornata! Chiudi gli occhi e sogna il villaggio.

### Guida per la babysitter

- ☐ `babysitter.step.open`: Apri l’app su Oggi: {name} sceglie la sua creatura e preme il pulsante grande per iniziare.
- ☐ `babysitter.step.timer`: Il timer dura {minutes} minuti e guida le quattro zone della bocca: basta seguirlo.
- ☐ `babysitter.step.paste`: Dentifricio: {dose}.
- ☐ `babysitter.step.spit`: Alla fine si sputa il dentifricio senza sciacquare con l’acqua.
- ☐ `babysitter.step.braces`: Ha l’apparecchio: dopo lo spazzolino segui la cura nello studio della dottoressa Dentina, nella scheda Mondo.
- ☐ `babysitter.step.after`: Dopo lo spazzolino solo acqua, poi a nanna. Se l’app propone la buonanotte, lasciala finire.

### Visita dal dentista

Promemoria il giorno scelto (1, 3 o 7 giorni prima) alle 18:00 e conto alla rovescia sulla Home nelle due settimane prima.

- ☐ `dentist.title`: Prossima visita dal dentista
- ☐ `dentist.text`: Scrivi la data della visita: sul telefono arriva un promemoria qualche giorno prima e in Oggi compare il conto alla rovescia.
- ☐ `dentist.dateLabel`: Data della visita (anno-mese-giorno, per esempio 2026-11-15)
- ☐ `dentist.noticeLabel`: Promemoria
- ☐ `dentist.noticeDays`: {count} {count|giorno|giorni} prima
- ☐ `dentist.save`: Salva la visita
- ☐ `dentist.clear`: Togli la visita
- ☐ `dentist.invalid`: Scrivi una data di oggi o futura, per esempio 2026-11-15.
- ☐ `dentist.saved`: Visita salvata
- ☐ `dentist.homeCard`: Visita dal dentista tra {count} {count|giorno|giorni}
- ☐ `dentist.homeToday`: Oggi visita dal dentista!
- ☐ `dentist.prepare`: Prepariamoci
- ☐ `dentist.notification.title`: Visita dal dentista per {name}
- ☐ `dentist.notification.body`: Tra {count} {count|giorno|giorni}: preparate insieme la visita nello studio della dottoressa Dentina.

### Cura del manico: testina e batteria

La testina va cambiata ogni 3 mesi (90 giorni dal cambio segnato dal genitore); l’avviso compare 14 giorni prima. Batteria: avviso sotto il 20%.

- ☐ `device.head.unknown`: Quando hai cambiato la testina? Philips consiglia di cambiarla ogni 3 mesi.
- ☐ `device.head.overdue`: È ora di cambiare la testina: sono passati 3 mesi.
- ☐ `device.head.soon`: Testina da cambiare tra {count} {count|giorno|giorni}.
- ☐ `device.head.next`: Testina cambiata il {date}: la prossima tra {count} {count|giorno|giorni}.
- ☐ `device.head.confirmTitle`: Testina nuova?
- ☐ `device.head.confirmMessage`: Segno oggi come giorno del cambio: ti ricorderò il prossimo tra 3 mesi.
- ☐ `device.head.changedToday`: Testina cambiata oggi
- ☐ `device.head.hint`: Per il genitore: segna il cambio della testina.

### Intensità consigliata per età

Regola usata: sotto i 7 anni intensità bassa, dai 7 anni alta. Da confermare con il dentista e con le istruzioni del Sonicare for Kids.

- ☐ `device.intensityTip.unknownAge`: Scegli l’età del bambino nelle impostazioni per un consiglio sull’intensità.
- ☐ `device.intensityTip.low`: Intensità consigliata per la sua età: bassa, più delicata.
- ☐ `device.intensityTip.high`: Intensità consigliata per la sua età: alta.
- ☐ `device.intensityTip.mismatch`: Il manico ora usa un’altra intensità.

### Routine della buonanotte: consigli per età

Missioni facoltative della sera attivate dal genitore; il collutorio si può attivare solo con l’età «dai 7 anni».

- ☐ `bedtime.age.floss`: Quando i denti si toccano, di solito dai 2–3 anni, con l’aiuto di un adulto.
- ☐ `bedtime.age.mouthwash`: Solo dai 6 anni e se lo consiglia il dentista: va sputato, non ingoiato.
- ☐ `bedtime.age.mouthwashTooYoung`: Il collutorio è sconsigliato sotto i 6 anni: si attiva quando l’età scelta è «dai 7 anni».
- ☐ `bedtime.age.pajamas`: Per tutti: il pigiama dice al corpo che è ora di dormire.

### Voce della creatura durante la sessione

- ☐ `voice.start`: Ciao! Laviamoci i denti insieme. Io sono {name}, pronti?
- ☐ `voice.zone1`: Bravissimo! Ora passiamo alla zona successiva.
- ☐ `voice.half`: Siamo a metà! I denti brillano già.
- ☐ `voice.last`: Ancora {seconds} secondi, ce la fai!

### Rapporto per il dentista: nota a piè di pagina

- ☐ `report.footer`: Creato con Sparkly Brush sul telefono della famiglia. Le durate del timer sono quelle dichiarate; quelle del manico Sonicare sono registrate dal manico.

## 10. Storia a puntate: «La mappa del Sorriso d’Oro»

Un episodio per spazzolata, una parte per zona della bocca, letta con la voce del telefono. Testo in italiano;
le versioni nelle altre lingue sono in `lib/learning/content/`. Da rivedere anche per il tono (età 3–9 anni).

**☐ Episodio 1 — La mappa nella bottiglia**

1. Sulla spiaggia del villaggio, Bloopi trovò una bottiglia che luccicava.
2. Dentro c’era una mappa: «Chi segue la strada troverà il Sorriso d’Oro».
3. Spriggo, Flarello, Voltuff e Moonbit corsero a vedere.
4. In fondo alla mappa c’era una piccola impronta di zampa. Di chi sarà?

**☐ Episodio 2 — Il ponte delle bolle**

1. La prima tappa era un fiume largo, senza ponte.
2. Bloopi soffiò, e dalle sue pinne uscirono bolle grandi come palloni.
3. Saltando di bolla in bolla, gli amici arrivarono dall’altra parte.
4. Sulla riva li aspettava un biglietto: «Bravi. Ma la prossima prova è al buio».

**☐ Episodio 3 — La grotta senza luce**

1. La grotta era così buia che nessuno vedeva la propria coda.
2. Moonbit chiuse gli occhi, si concentrò e cominciò a brillare come la luna.
3. Alla sua luce apparvero, sulle pareti, disegni di denti felici.
4. In fondo alla grotta qualcosa si mosse, e fece: «Squit!».

**☐ Episodio 4 — Il topolino Pip**

1. Era un topolino con un sacchetto pieno di dentini da latte.
2. «Mi chiamo Pip», disse. «Custodisco i denti che i bambini perdono.»
3. «Anch’io cerco il Sorriso d’Oro: viene con voi chi ha un sacchetto?»
4. Pip guardò la mappa e diventò pallido: «Oh no. Il passo del Vento Zuccherino!».

**☐ Episodio 5 — Il Vento Zuccherino**

1. Sul passo soffiava un vento dolce dolce, che sapeva di caramelle.
2. Dove passava, sui denti di tutti restava un velo appiccicoso.
3. «Niente paura», disse Spriggo. «Due minuti di spazzolino e il velo sparisce.»
4. Il vento si fermò di colpo. Dietro le nuvole, qualcuno rideva.

**☐ Episodio 6 — Il gigante Caramello**

1. Dalle nuvole scese un gigante gentile fatto di zucchero filato.
2. «Sono Caramello. Soffio il vento perché mi sento solo.»
3. Flarello gli offrì una mela croccante: «Prova questa, è dolce e fa bene».
4. Il gigante sorrise, e un suo dente d’oro brillò. Era quello il Sorriso d’Oro?

**☐ Episodio 7 — Non è ancora finita**

1. «Il mio dente d’oro è solo una corona», rise Caramello.
2. «Il vero Sorriso d’Oro è oltre la Foresta dei Fili.»
3. Il gigante li salutò e promise di soffiare solo aria fresca.
4. Ma quando entrarono nella foresta, la mappa cominciò a sparire!

**☐ Episodio 8 — La Foresta dei Fili**

1. Tra gli alberi pendevano fili sottili e lucenti, come filo interdentale.
2. «Passano dove lo spazzolino non arriva», spiegò Pip.
3. Voltuff fece una scintilla, e sulla mappa riapparve la strada.
4. La strada portava dritta a un lago. E nel lago c’era un’ombra enorme.

**☐ Episodio 9 — Nonna Balena**

1. L’ombra era una balena anziana, con i fanoni bianchi come la neve.
2. «Sono Nonna Balena. Mangio piccoli pesci e bevo solo acqua.»
3. «Per questo ho ancora il sorriso di quando ero giovane», disse fiera.
4. Poi sussurrò: «Il Sorriso d’Oro ha un guardiano. E non ama i dolci».

**☐ Episodio 10 — Il guardiano Smalto**

1. Sulla cima della collina stava un drago tutto bianco e lucido.
2. «Sono Smalto. Proteggo i denti come una corazza.»
3. «Passerà solo chi sa dirmi quanto dura una buona spazzolata.»
4. Tutti guardarono Pip. Pip guardò te. Tu lo sai?

**☐ Episodio 11 — Due minuti**

1. «Due minuti!» gridarono tutti insieme, e Pip più forte di tutti.
2. Smalto annuì: «E mattina e sera, senza dimenticare quelli in fondo».
3. Il drago si fece da parte e mostrò un sentiero di stelle.
4. Il sentiero finiva davanti a una porta chiusa con un lucchetto a forma di dente.

**☐ Episodio 12 — La chiave**

1. «Ci vuole una chiave», disse Spriggo, «ma noi non ce l’abbiamo.»
2. Pip aprì il suo sacchetto: dentro, tra i dentini, brillava un dente d’oro.
3. «Me l’ha dato un bambino che si lavava sempre i denti», disse commosso.
4. Il dente entrò nel lucchetto. Clic. La porta cominciò ad aprirsi…

**☐ Episodio 13 — Lo specchio**

1. Dietro la porta non c’era un tesoro, ma un grande specchio.
2. Nello specchio, ognuno vide il proprio sorriso, pulito e luminoso.
3. «Il Sorriso d’Oro è quello che vi portate dietro», disse una voce.
4. La voce veniva dall’alto. Era qualcuno che conoscevano bene…

**☐ Episodio 14 — La festa del sorriso**

1. Era la dottoressa Dentina, arrivata in volo su una mongolfiera.
2. «La mappa l’ho scritta io, per vedere quanto siete coraggiosi.»
3. Al villaggio fecero una festa: Caramello portò la frutta, Nonna Balena cantò.
4. E la sera, prima di dormire, tutti si lavarono i denti. La prossima avventura? Presto!

### Seconda stagione: «Il faro che aveva perso la luce»

**☐ Episodio 1 — Il faro spento**

1. Una sera il faro del villaggio si spense, tutto d’un colpo.
2. Senza la sua luce, le barche non trovano più il porto.
3. Pip salì fino in cima: la lampada era intera, ma la luce non c’era più.
4. Sul vetro restavano delle piccole impronte appiccicose. Chi era salito fin lassù?

**☐ Episodio 2 — Capitan Setola**

1. Al porto li aspettava un riccio con il berretto da marinaio.
2. Aveva gli aculei dritti e ordinati, come le setole di uno spazzolino.
3. «Sono Capitan Setola. Ho visto cinque scintille volare via dal faro!»
4. La barca partì subito. Ma nella stiva qualcosa faceva: tic, tic, tic…

**☐ Episodio 3 — Il passeggero nascosto**

1. Dentro un barile c’era una lucciola, abbracciata a una sveglia.
2. «Sono Lumi. Abito nel faro e ogni sera conto i due minuti.»
3. «Quando la luce si è rotta ho avuto paura, e mi sono nascosta.»
4. Poi il capitano gridò: «Isola in vista! Ma… perché si muove?».

**☐ Episodio 4 — L’isola che si muove**

1. Non era un’isola: era Nonna Balena, che faceva un pisolino!
2. «Buongiorno, piccoli. C’è qualcosa che mi fa il solletico sulla schiena.»
3. In una pozza d’acqua limpida brillava la prima scintilla: le piaceva solo l’acqua.
4. «La seconda», sussurrò Nonna Balena, «è dove non smette mai di piovere.»

**☐ Episodio 5 — La valle della pioggia**

1. Nella valle pioveva sempre, e tutti correvano di qua e di là.
2. Anche la scintilla scappava, appena qualcuno le correva incontro.
3. «Piano», disse Moonbit. «Con dolcezza, come quando ci laviamo i denti.»
4. La scintilla si lasciò prendere e smise di piovere. A terra, di nuovo quelle impronte!

**☐ Episodio 6 — Il segreto di Grumo**

1. Le impronte finivano in una grotta, dietro una cascata.
2. Lì viveva Grumo, un mostriciattolo tondo e tutto appiccicoso.
3. «Non volevo rubare la luce! L’ho solo toccata, perché era bella, e si è rotta.»
4. «So dov’è la terza scintilla», disse piano. «È in fondo. In fondo in fondo.»

**☐ Episodio 7 — In fondo in fondo**

1. La grotta finiva in una galleria stretta, dove non andava mai nessuno.
2. «È come con gli ultimi denti», disse Spriggo, «quelli che tutti dimenticano.»
3. Flarello fece luce con una fiammella: la scintilla era proprio lì, dietro l’angolo.
4. Ne mancavano due! Ma quando uscirono, la barca non c’era più.

**☐ Episodio 8 — La barca sparita**

1. La marea aveva portato la barca al largo, lontano lontano.
2. Bloopi soffiò la bolla più grande della sua vita, e tutti ci saltarono dentro.
3. La bolla salì, salì, fino a una nuvola a forma di gelato.
4. «Chi bussa?» disse una voce gentile. Dalla nuvola spuntò… Caramello!

**☐ Episodio 9 — Il cestino di mele**

1. «Nel mio vento è finita una cosa strana», disse il gigante.
2. In un cestino di mele saltellava la quarta scintilla, e non voleva più uscire.
3. Grumo assaggiò una mela per la prima volta. «Fa crunch!» rise.
4. «L’ultima scintilla», disse Caramello, «è da qualcuno che non dorme più.»

**☐ Episodio 10 — Il drago che non dorme**

1. Sulla collina il drago Smalto aveva gli occhi spalancati.
2. «Da quando il faro è spento faccio la guardia tutta la notte. Sono così stanco!»
3. La scintilla gli brillava sul naso, ma lui era troppo stanco per accorgersene.
4. «Mi servirebbe una ninna nanna», sospirò. «Ne sapete una?»

**☐ Episodio 11 — La ninna nanna**

1. Moonbit cantò piano piano, e Lumi teneva il tempo con la sveglia.
2. Tutti canticchiavano. Prova anche tu, con lo spazzolino in bocca!
3. Smalto sbadigliò, chiuse gli occhi, e la scintilla volò nel sacchetto di Pip.
4. Cinque scintille! Ma il faro era lontano, e stava scendendo la notte.

**☐ Episodio 12 — La corsa contro il buio**

1. Nonna Balena riportò la barca, spingendola con la fronte.
2. Nel mare scuro tante lucine aspettavano: erano le barche che cercavano casa.
3. Grumo si guardò le mani. «Se tocco il vetro lo sporco di nuovo», disse triste.
4. «Allora prima lo laviamo», rispose Pip. «Qui c’è uno spazzolino per tutti!»

**☐ Episodio 13 — Due minuti per il faro**

1. Sopra, sotto, dentro, fuori: due minuti interi, contati da Lumi.
2. Il vetro tornò trasparente come una goccia d’acqua.
3. Le cinque scintille entrarono nella lampada, una alla volta. Ma restò tutto buio.
4. «Ne manca una», disse Lumi piano piano. «La più piccola. Sono io.»

**☐ Episodio 14 — La luce torna a casa**

1. Lumi volò nella lampada, e il faro illuminò tutto il mare.
2. Una dopo l’altra le barche tornarono in porto, suonando la sirena.
3. Grumo diventò il guardiano del faro: pulisce il vetro ogni mattina e ogni sera.
4. E il tuo sorriso, stasera? Splende come il faro. Buonanotte, marinai!

## 11. Funzioni del 26 dicembre 2026

### Denti che crescono: età di eruzione

Età (anni) dalla tabella dei denti permanenti della American Dental Association, in `lib/learning/tooth-ages.ts`.
L’app le mostra come «di solito», mai come controllo. **Per il dentista:** vanno bene anche per i bambini italiani, o è
meglio una tabella italiana o europea?

| Dente | Arcata superiore | Arcata inferiore |
| --- | --- | --- |
| ☐ incisivo centrale | 7–8 | 6–7 |
| ☐ incisivo laterale | 8–9 | 7–8 |
| ☐ canino | 11–12 | 9–10 |
| ☐ primo premolare | 10–11 | 10–12 |
| ☐ secondo premolare | 10–12 | 11–12 |
| ☐ primo molare | 6–7 | 6–7 |
| ☐ secondo molare | 12–13 | 11–13 |
| ☐ dente del giudizio | 17–21 | 17–21 |

- ☐ `teeth.next`: Al suo posto crescerà: {name}, di solito tra i {from} e i {to} anni.
- ☐ `teeth.usualAge`: Di solito spunta tra i {from} e i {to} anni.
- ☐ `teeth.welcome`: Benvenuto, dente nuovo! Resterà con te per tutta la vita: lavalo bene mattina e sera.
- ☐ `teeth.note`: Per i grandi: le età sono quelle medie della American Dental Association. Ogni bambino ha i suoi tempi; se avete un dubbio, chiedete al dentista. Le due mappe entrano nel rapporto da stampare.
- ☐ `report.lostTeeth`: Denti da latte caduti (segnati dalla famiglia)
- ☐ `report.grownTeeth`: Denti permanenti spuntati (segnati dalla famiglia)

### Durata che cresce

L’app propone il passo successivo (1 minuto → 1 e mezzo → 2) dopo 14 giorni con almeno 10 giorni lavati; decide il genitore. **Per il
dentista:** partire da 1 minuto con i più piccoli è accettabile, e due settimane sono un tempo ragionevole?

- ☐ `growth.text`: Negli ultimi {total} giorni i denti sono stati lavati in {days} giorni. Se con {from} va tutto bene, potete passare a {to}.
- ☐ `growth.settingHint`: Dopo due settimane regolari l’app ti propone il passo successivo, qui e nell’area genitori. Decidi sempre tu.

### Grandi di casa

- ☐ `grownUps.intro`: I bambini imparano guardando. Qui i grandi hanno il loro timer e la loro storia: niente creature né monete, solo l’esempio.
- ☐ `grownUps.timerText`: Due minuti, una zona alla volta. Alla fine la spazzolata va nella tua storia.
- ☐ `grownUps.companionText`: Con «Spazzoliamo insieme» acceso, quando il bambino finisce la sua spazzolata ne riceve una anche il grande accanto a lui.

### Dubbi di traduzione già noti

Nomi inventati e parole scelte da chi ha tradotto: un madrelingua dica se suonano bene a un bambino.

| Lingua | Da controllare |
| --- | --- |
| Português | È portoghese del Brasile. «o Lumi» al maschile (in italiano è una lucciola), «Capitão Cerdinha», «Grude»; «dente do siso» |
| Nederlands | «Kapitein Borstel», «Klodder», il drago «Glazuur»; «spuug» o «speeksel»; «kleine kies» e «grote kies»; il nome della Giornata mondiale della salute orale |
| Polski | «Kapitan Szczecinka», «Lepek», «Szkliwek», «Babcia Wielorybica», «Karmelek»; «Zębowa Wróżka» o «Wróżka Zębuszka»; i termini anatomici (przyśrodkowy, przedtrzonowiec) sono da dentista, forse difficili per un bambino |
| Deutsch | «Kapitän Borste», «Klecks», il drago «Schmelz»; «Spucke» o «Speichel»; «Raspelzunge» |
| Français | «capitaine Poil-de-Brosse», «Grumeau», il drago «Émail» |
| Español | «capitán Cepillo», «Grumo», «¡Hace crunch!» |

## 12. Terza serie di funzioni (26 dicembre 2026)

### Diario dei fastidi (dentista o pediatra)

L’elenco delle cose da segnare e, soprattutto, l’avviso su quando chiamare subito.

- ☐ `discomfort.text`: Mal di denti, afte, gengive che sanguinano: segna il giorno e ritrovi tutto nel rapporto per il dentista.
- ☐ `discomfort.note`: È un promemoria, non una diagnosi. Se il dolore è forte o dura, se c’è gonfiore o febbre, o dopo un colpo ai denti, chiama subito il dentista o il pediatra.
- ☐ `discomfort.kind.toothache`: Mal di denti
- ☐ `discomfort.kind.ulcer`: Afta in bocca
- ☐ `discomfort.kind.gums`: Gengive che sanguinano
- ☐ `discomfort.kind.sensitive`: Fastidio con caldo o freddo
- ☐ `discomfort.kind.knock`: Colpo ai denti
- ☐ `discomfort.kind.other`: Altro

### Domande per il dentista

- ☐ `questions.text`: Scrivile quando ti vengono in mente: il giorno della visita le ritrovi qui e nel rapporto.
- ☐ `questions.placeholder`: Per esempio: servono le sigillature?

### Spazzolino manuale: ogni quanto cambiarlo

- ☐ `manualBrush.text`: Anche lo spazzolino senza motore si cambia circa ogni 3 mesi, o prima se le setole si aprono. Segna il giorno e l’app te lo ricorda.
- ☐ `manualBrush.overdue`: Sono passati 3 mesi: è ora di uno spazzolino nuovo.
- ☐ `manualBrush.home`: È ora di uno spazzolino nuovo: dillo a un grande

### Rumeno, ucraino e arabo: dubbi già noti

| Lingua | Da controllare |
| --- | --- |
| Română | «Căpitanul Periuț», «Cocoloș», «Bunica Balenă», il drago «Smalț»; «Microbul-șef» per il boss; i termini dell’apparecchio («bracketuri», «gutiere», «expandor»); «Zâna Dinților» per la Tooth Fairy; «mâner» per il manico |
| Українська | «капітан Щетинка», «Липчик», «Бабуся Китиха», «Емалик», «докторка Дентіна»; «апарат» e «брекети» per l’apparecchio; «насадка» per la testina; frasi senza genere al posto del passato («ти зробив/зробила») |
| العربية | «القبطان شعيرة», «كتلول», «الجدة حوتة», «مينا», «كراميلو», «الدكتورة دنتينا»; al bambino si parla al maschile singolare, come uso comune: va bene anche per le bambine?; «العرين» per la tana; «سن» al femminile; poche vocali brevi: la voce del telefono legge bene? |

In arabo va anche guardata l’app intera su un telefono: righe, frecce e fogli stampati sono specchiati, mentre la mappa
dei denti, gli orari, i codici e i disegni restano da sinistra a destra. Le cifre sono 0-9 e il calendario è gregoriano.
Il fine settimana dei promemoria resta sabato e domenica.

## 13. Quarta serie di funzioni (27 dicembre 2026)

### Pronto soccorso dei denti (dentista pediatrico, obbligatorio prima della pubblicazione)

Fonti lette: linee guida IADT 2020 sui [denti definitivi usciti](https://doi.org/10.1111/edt.12573) e sui
[denti da latte](https://eprints.whiterose.ac.uk/161686/1/IADT%20guidelines%20-%20Injuries%20in%20the%20primary%20dentition.pdf);
[NHS](https://www.nhs.uk/conditions/knocked-out-tooth/);
[Sydney Children’s Hospitals](https://www.schn.health.nsw.gov.au/factsheets/tooth-injuries-older-children);
American Academy of Pediatrics su [dente uscito](https://www.healthychildren.org/English/health-issues/injuries-emergencies/Pages/First-Aid-for-a-Knocked-Out-Permanent-Tooth.aspx)
e su [labbro e lingua](https://www.healthychildren.org/English/health-issues/injuries-emergencies/Pages/First-Aid-for-Bites-or-Cuts-to-a-Childs-Tongue-or-Lip.aspx);
[Seattle Children’s](https://www.seattlechildrens.org/conditions/a-z/mouth-injury).

**Senza una fonte diretta, scelte per prudenza:** «Non forzarlo» per il dente spostato (`firstAid.moved.1`); «Nel dubbio
non rimetterlo: tienilo nel latte» (`firstAid.unsure`). Sono le prime da guardare.

- ☐ `firstAid.emergencyTitle`: Prima il bambino, poi il dente
- ☐ `firstAid.emergencyText`: Chiama subito il numero di emergenza se il bambino:
- ☐ `firstAid.sign.asleep`: non si sveglia o si comporta in modo strano
- ☐ `firstAid.sign.breath`: respira o inghiotte a fatica
- ☐ `firstAid.sign.blood`: perde molto sangue
- ☐ `firstAid.sign.jaw`: fa fatica ad aprire o chiudere la bocca
- ☐ `firstAid.sign.neck`: ha un forte dolore al collo

**È saltato via un dente definitivo**

- ☐ `firstAid.permanentOut.1`: Trova il dente e prendilo dalla parte bianca, senza toccare la radice.
- ☐ `firstAid.permanentOut.2`: Se è sporco, sciacqualo piano con latte, soluzione fisiologica o la saliva del bambino. Non strofinarlo.
- ☐ `firstAid.permanentOut.3`: Se riesci, rimettilo subito al suo posto e fai mordere piano un fazzoletto pulito per tenerlo fermo.
- ☐ `firstAid.permanentOut.4`: Se non riesci, mettilo nel latte, o nella saliva in un bicchierino. Non lasciarlo asciugare.
- ☐ `firstAid.permanentOut.5`: Vai subito dal dentista o al pronto soccorso, con il dente: contano i minuti.

**È saltato via un dente da latte**

- ☐ `firstAid.babyOut.1`: Non rimettere il dente da latte: potresti rovinare quello che cresce sotto.
- ☐ `firstAid.babyOut.2`: Fai mordere piano un fazzoletto pulito per 10 minuti: di solito il sangue si ferma.
- ☐ `firstAid.babyOut.3`: Chiama il dentista in giornata: deve controllare il dente che sta sotto. Se sanguina ancora, vai subito.

**Un dente si è rotto**

- ☐ `firstAid.broken.1`: Cerca il pezzo e mettilo nel latte: a volte il dentista può riattaccarlo.
- ☐ `firstAid.broken.2`: Se il bordo taglia, fai mordere un fazzoletto umido per proteggere la lingua.
- ☐ `firstAid.broken.3`: Chiama il dentista in giornata; subito se fa molto male o al centro del dente c’è un punto rosso.
- ☐ `firstAid.broken.4`: Se non trovi il pezzo, dillo al dentista: potrebbe essere stato inghiottito.

**Un dente si muove o si è spostato**

- ☐ `firstAid.moved.1`: Non forzarlo: lascia che sia il dentista a rimetterlo a posto.
- ☐ `firstAid.moved.2`: Dai solo cibi morbidi.
- ☐ `firstAid.moved.3`: Chiama il dentista in giornata; subito se il dente è molto spostato o impedisce di chiudere la bocca.

**Sanguina il labbro o la lingua**

- ☐ `firstAid.lip.1`: Premi un panno pulito sul taglio per 10 minuti, senza alzarlo per guardare.
- ☐ `firstAid.lip.2`: Da fuori, appoggia del ghiaccio avvolto in un panno.
- ☐ `firstAid.lip.3`: Vai dal medico se dopo 15 minuti sanguina ancora, se il taglio è profondo o più lungo di 2 cm, o se attraversa il bordo del labbro o della lingua.

- ☐ `firstAid.unsure`: Non sai se è da latte? I denti davanti di solito cambiano dai 6 anni. Nel dubbio non rimetterlo: tienilo nel latte e vai subito dal dentista.
- ☐ `firstAid.note`: Sono indicazioni di primo soccorso: non sostituiscono il dentista e il medico.

Il pulsante di emergenza segue il fuso orario del telefono: mostra 112 nei Paesi dell’Unione europea, Regno Unito, Svizzera, Norvegia, Islanda e
Liechtenstein, 911 negli Stati Uniti e in Canada; altrove c’è solo la frase, senza numero.

### Addio al ciuccio o al pollice (dentista o pediatra)

Fonti: [AAPD, politica sui ciucci](https://www.aapd.org/media/Policies_Guidelines/P_Pacifiers.pdf) (smettere entro i 36 mesi,
rinforzo positivo) e [AAP](https://www.healthychildren.org/English/ages-stages/baby/crying-colic/Pages/Pacifiers-and-Thumb-Sucking.aspx).
I passi e il numero di stelle (7, 7 e 14) sono una scelta dell’app, non di una linea guida.

- ☐ `habit.intro`: Un passo alla volta, senza fretta e senza rimproveri: le stelle guadagnate restano sempre.
- ☐ `habit.advice`: Per i grandi: lodi e piccoli premi aiutano più dei rimproveri. Se dopo i 3 anni non riesce a smettere, parlane con il dentista o il pediatra.
- ☐ `habit.stage.sleep`: Solo per dormire
- ☐ `habit.stage.night`: Solo di notte
- ☐ `habit.stage.goodbye`: Addio del tutto
- ☐ `habit.hardReply`: Capita a tutti. Domani si riprova, e le tue stelle restano tutte qui.
- ☐ `habit.nextStep`: Sta andando bene! Se siete pronti, il prossimo passo è: {stage}.
- ☐ `habit.party`: Tante stelle: il saluto è riuscito! Volete festeggiare?

### Controlli, spese, ospite

L’intervallo dei controlli lo dà il dentista: l’app non ne consiglia uno.

- ☐ `checkup.every`: Ogni quanto tornare, come vi ha detto il dentista
- ☐ `checkup.needVisit`: Scrivi l’ultima visita nel libretto dentale: i mesi si contano da lì.
- ☐ `checkup.next`: Prossimo controllo: verso il {date}.
- ☐ `checkup.overdue`: Il controllo era previsto verso il {date}: è ora di prenotarlo.
- ☐ `expenses.text`: Quanto avete pagato e quando, con il totale per anno di pagamento. Conserva fatture e ricevute: le regole per le tasse cambiano da Paese a Paese.
- ☐ `guest.text`: Un amico dorme da voi? Scegli «Amico ospite»: il timer guida anche lui, e di lui non si salva niente. Ognuno usa il suo spazzolino o la sua testina.

`guest.text` dice che ognuno usa il suo spazzolino o la sua testina: è una regola d’igiene comune, senza una fonte citata.

### Dubbi di traduzione già noti

| Lingua | Da controllare |
| --- | --- |
| Tutte | «Pollice»: in portoghese e rumeno è tradotto con «dito» («dedo», «deget»), come si dice di solito a un bambino |
| English | «pacifier» in un testo per il resto britannico: nel Regno Unito si dice «dummy», che negli Stati Uniti non si capisce |
| Français | «tétine» per ciuccio (in Belgio e Québec «suce», «tutute»); «Copain invité» |
| Nederlands | «huisartsenpost» vale per i Paesi Bassi, in Belgio si dice «huisarts van wacht» |
| Polski | «nocna pomoc» per la guardia medica; «pogotowie» per il pronto soccorso |
| Română | «medic de gardă»; «sigilări»; «ceafă» per il collo che fa male («gât» è anche la gola) |
| Українська | «черговий лікар»; «відділення невідкладної допомоги» |
| العربية | «اللهاية» per il ciuccio (in alcuni Paesi «المصاصة», che vuol dire anche lecca-lecca); «سن» sempre al femminile |

## 14. Quinta serie di funzioni (27 dicembre 2026)

### Come aiutarli a lavarsi i denti (dentista pediatrico, obbligatorio prima della pubblicazione)

Fonti lette: NHS su [denti dei bambini](https://www.nhs.uk/live-well/healthy-teeth-and-gums/taking-care-of-childrens-teeth/)
(età, quantità, ppm di fluoro, due minuti, specchio, guidare la mano, sputare senza risciacquare),
[denti dei più piccoli](https://www.nhs.uk/best-start-in-life/how-to-take-care-of-your-baby-or-toddlers-teeth/)
e [posizione in braccio](https://www.nhs.uk/baby/babys-development/teething/looking-after-your-babys-teeth);
[Leeds Community Healthcare](https://leedscommunityhealthcare.nhs.uk/our-services-a-z/0-to-19-public-health-integrated-nursing-service-0-to-19-phins/oral-health/oral-health-for-children-3-to-11-years/)
(stare dietro, reggere il mento). Per il filo: AAPD, [Healthy Smiles](https://www.aapd.org/assets/1/7/HealthySmilesGuidebook.pdf)
e [Fast Facts](https://www.aapd.org/assets/1/7/fastfacts.pdf); [Iowa HHS](https://hhs.iowa.gov/media/10562/download).

**Da guardare per prime:** le dosi e i ppm sono quelli britannici, in Italia e negli altri Paesi il dentista può darne di
diversi; «di solito ci si riesce senza aiuto solo verso gli 8–10 anni» (`brushGuide.floss.2`) mette insieme fonti che
dicono età un po’ diverse; «Se una volta va male, fai quello che riesci» (`brushGuide.refusal.3`) è una scelta
dell’app, senza una fonte diretta.

- ☐ `brushGuide.text`: Per genitori, nonni e babysitter: chi tiene lo spazzolino, quanto dentifricio e come mettersi, età per età.

**Meno di 3 anni**

- ☐ `brushGuide.under3.1`: Si comincia con il primo dentino, verso i 6 mesi. A questa età i denti li lavi tu.
- ☐ `brushGuide.under3.2`: Dentifricio con il fluoro, almeno 1000 ppm: basta uno strato sottile, come un chicco di riso.
- ☐ `brushGuide.under3.3`: Tienilo in braccio, con la testa appoggiata al tuo petto: così vedi bene tutti i denti.
- ☐ `brushGuide.under3.4`: Due volte al giorno: la sera prima di dormire e un’altra volta. All’inizio va bene anche poco: conta farlo sempre.

**Da 3 a 6 anni**

- ☐ `brushGuide.3to6.1`: Due volte al giorno per circa due minuti: la sera prima di dormire e un’altra volta.
- ☐ `brushGuide.3to6.2`: Dentifricio con il fluoro, almeno 1000 ppm: una quantità grande come un pisello.
- ☐ `brushGuide.3to6.3`: Mettiti dietro, in piedi o a sedere, e reggi piano il mento. Uno specchio aiuta a vedere dove passa lo spazzolino.
- ☐ `brushGuide.3to6.4`: Lascia che provi, guida la sua mano, poi ripassa tu tutti i denti.
- ☐ `brushGuide.3to6.5`: Alla fine si sputa e non si risciacqua: così il fluoro resta sui denti.

**Più di 6 anni**

- ☐ `brushGuide.over6.1`: Fino ad almeno 7 anni aiuta ancora tu: guarda, correggi e ripassa dove serve.
- ☐ `brushGuide.over6.2`: Dopo può fare da sé, ma resta nei paraggi: controlla che duri due minuti e che arrivi fino in fondo.
- ☐ `brushGuide.over6.3`: Dentifricio con il fluoro, da 1350 a 1500 ppm: una quantità grande come un pisello.
- ☐ `brushGuide.over6.4`: Verso i 6 anni spuntano in fondo i primi molari definitivi, dietro ai denti da latte: sono facili da saltare.
- ☐ `brushGuide.over6.5`: La sera i denti si lavano per ultimi. Poi si sputa e non si risciacqua.

**Il filo e chi non ne vuole sapere**

- ☐ `brushGuide.floss.1`: Serve quando due denti si toccano: lì lo spazzolino non arriva.
- ☐ `brushGuide.floss.2`: Passalo tu una volta al giorno: di solito ci si riesce senza aiuto solo verso gli 8–10 anni.
- ☐ `brushGuide.floss.3`: Fallo scorrere piano avanti e indietro, senza farlo scattare sulla gengiva. Il dentista o l’igienista può mostrarti come si fa.
- ☐ `brushGuide.refusal.1`: Fanne un gioco: una canzone, una storia o il timer di due minuti.
- ☐ `brushGuide.refusal.2`: Lavatevi i denti insieme: vedere te aiuta più di tante parole.
- ☐ `brushGuide.refusal.3`: Se una volta va male, fai quello che riesci e riprova la volta dopo. Se succede spesso, parlane con il dentista.
- ☐ `brushGuide.note`: Sono indicazioni generali: il vostro dentista può darne di diverse per il tuo bambino.

### «Che cosa mi fa la dentista?» (dentista pediatrico, obbligatorio prima della pubblicazione)

Fonti lette: [KidsHealth](https://kidshealth.org/RadyChildrens/en/kids/go-dentist.html) per la pulizia;
[Children’s Wisconsin](https://childrenswi.org/teaching-sheet/dental/dental-sealants) per la sigillatura;
King’s College Hospital per la radiografia ([1](https://www.kch.nhs.uk/wp-content/uploads/2023/01/3165_Dental-Radiology-Paediatric-Patient-Leaflet-v3_FINAL.pdf),
[2](https://www.kch.nhs.uk/wp-content/uploads/2023/01/pl-1050.1-dental-radiology-child-patients.pdf));
[Cork University Dental School](https://www.ucc.ie/en/media/academic/dentalschool/newwebsite202026/patientinformationleafletsnewwebsite20/paediatricdentistry/DentalFillingsinChildrensTeeth.pdf)
per l’otturazione e [Health New Zealand](https://healthed.govt.nz/cdn/shop/files/Local_Anaesthetic.pdf) per l’anestesia;
[AAPD, linee guida sul comportamento](https://www.aapd.org/globalassets/media/policies_guidelines/bp_behavguide.pdf)
per il segnale della mano alzata, il «prima racconta, poi mostra» e il ricordo positivo dopo la visita (la medaglia).

**Da guardare per prime:** ogni studio lavora a modo suo (l’app lo dice ai grandi); la parola «pizzico» per l’iniezione:
c’è chi preferisce non nominarla.

- ☐ `treatment.text`: Scegli che cosa farete e scopri prima come va.

**Pulizia**

- ☐ `treatment.cleaning.1`: La dentista guarda i tuoi denti a uno a uno, con uno specchietto e una luce forte.
- ☐ `treatment.cleaning.2`: Li lucida con uno spazzolino che gira e una pasta un po’ ruvida, come sabbia. Fa rumore e può fare il solletico.
- ☐ `treatment.cleaning.3`: Uno spruzzo d’acqua sciacqua tutto e un tubicino la aspira.

**Sigillatura**

- ☐ `treatment.sealant.1`: Sui denti in fondo ci sono dei solchi. La sigillatura li chiude, così lo sporco non ci entra.
- ☐ `treatment.sealant.2`: Il dente viene pulito e asciugato. Per qualche secondo ci sta sopra un gel, poi si sciacqua.
- ☐ `treatment.sealant.3`: La dentista ci stende sopra una vernice e la fa indurire con una luce speciale.
- ☐ `treatment.sealant.4`: Dura poco e di solito non fa male. Dopo puoi mangiare e bere.

**Radiografia**

- ☐ `treatment.xray.1`: È una fotografia speciale: fa vedere dentro i denti, dove gli occhi non arrivano.
- ☐ `treatment.xray.2`: Tieni in bocca una piccola lastra e non ti muovi, come una statua. La lastra può dare un po’ fastidio, ma ci sta poco.
- ☐ `treatment.xray.3`: Si sente un bip e la foto è fatta.
- ☐ `treatment.xrayParents`: Una radiografia ai denti usa pochissima radiazione, quanto quella naturale di pochi giorni. Si fa quando il beneficio supera il rischio: chiedi pure perché serve.

**Otturazione**

- ☐ `treatment.filling.1`: In un dente c’è un buchino. La dentista toglie la parte rovinata e lo chiude.
- ☐ `treatment.filling.2`: Prima può addormentare il dente: mette un gel, poi senti un pizzico, e dopo un po’ la bocca formicola.
- ☐ `treatment.filling.3`: Un attrezzo che gira pulisce il buchino. Fa rumore, vibra e spruzza acqua.
- ☐ `treatment.filling.4`: Poi la dentista riempie il buchino, spesso con una pasta del colore del dente che diventa dura.
- ☐ `treatment.filling.5`: La bocca può restare addormentata per qualche ora. Intanto non morderti le labbra, le guance o la lingua.

**Per tutte**

- ☐ `treatment.pause`: Vuoi una pausa? Alza la mano. Mettetevi d’accordo prima con la dentista.
- ☐ `treatment.parents`: Racconta quello che succede con parole semplici e vere. Non promettere che non si sentirà niente: ricorda che si può alzare la mano e che tu resti vicino. Ogni studio fa a modo suo: chiedi prima che cosa è previsto.

### Dove ti fa male, medaglie, anno, libretto, canzone

I denti si toccano sulla mappa e nel rapporto per il dentista compaiono con il numero FDI. La mappa è vista da davanti: la
destra del bambino è a sinistra dello schermo, come nelle tabelle dei dentisti.

- ☐ `where.title`: Dove ti fa male?
- ☐ `where.none`: Non lo so dire
- ☐ `where.hint`: Fai toccare al bambino il dente che fa male, o quello più vicino. La bocca è vista da davanti: la sua destra è a sinistra dello schermo.
- ☐ `where.soft.tongue`: Lingua
- ☐ `where.soft.cheek`: Guancia
- ☐ `where.soft.lip`: Labbro
- ☐ `where.soft.palate`: Palato
- ☐ `courage.why`: Per andare dal dentista ci vuole coraggio, e tu ce l’hai.
- ☐ `courage.tell`: Che cosa ti è riuscito meglio? Raccontalo a chi vuoi tu.
- ☐ `courage.empty`: La prima medaglia arriva dopo la prossima visita, quando un grande la scrive nel libretto dentale.
- ☐ `courage.home`: C’è una medaglia del coraggio per te!
- ☐ `certificate.courage`: Coraggio dal dentista
- ☐ `year.run`: {count} {count|giorno|giorni} di fila senza saltarne uno
- ☐ `year.perfect`: {count} {count|mese perfetto|mesi perfetti}: mattina e sera ogni giorno
- ☐ `year.visits`: {count} {count|visita|visite} dal dentista, con coraggio
- ☐ `year.thanks`: Bravissimi: ogni spazzolata conta!
- ☐ `year.note`: Si vede solo quello che è stato fatto. L’app tiene i conti dei mesi per tre anni.
- ☐ `storyBook.step.1`: Stampa su un foglio A4, da un solo lato. Se puoi scegliere, prendi «dimensioni reali».
- ☐ `storyBook.step.2`: Piega il foglio lungo tutte le righe sottili e riaprilo: restano otto riquadri.
- ☐ `storyBook.step.3`: Piega a metà, lato corto contro lato corto, e taglia dalla piega lungo il tratteggio. Le forbici le usa un grande.
- ☐ `storyBook.step.4`: Riapri, piega per il lungo con la stampa in fuori e avvicina i due lati corti: al centro il taglio si apre.
- ☐ `storyBook.step.5`: Gira le pagine una sull’altra, con la copertina davanti. Negli spazi vuoti si disegna.
- ☐ `ownSong.text`: Scegli un brano salvato sul telefono: accompagna la spazzolata e si abbassa piano negli ultimi secondi.
- ☐ `ownSong.missing`: L’audio non è su questo telefono: scegli di nuovo il brano. Intanto suona la canzone dell’app.
- ☐ `ownSong.note`: Serve un file audio, per esempio un MP3: i brani di Spotify, Apple Music e simili non si possono usare. Il file resta su questo telefono e non entra nel backup.
- ☐ `visitCalendar.text`: Nel calendario vanno il nome, il giorno, l’ora, lo studio e il suo telefono. Se poi cambi la visita qui, correggi anche il calendario.
- ☐ `visitCalendar.event`: Dentista: {name}
- ☐ `visitCalendar.eventAlone`: Visita dal dentista

### Dubbi di traduzione già noti

| Lingua | Da controllare |
| --- | --- |
| Tutte | «Pizzico» per l’iniezione dell’anestesia; «addormentare il dente» |
| Français | «Scellement» per la sigillatura (si dice anche «sealant»); «Radio» per la radiografia |
| Español | «Sellado» (anche «sellador»); «empaste» in Spagna, «relleno» o «calza» in America |
| Nederlands | «Sealen» |
| Polski | «Lakowanie» |
| Română | «Sigilare»; «furnică» per il formicolio |
| Українська | «Герметизація»; «хоробрість» per il coraggio |
| العربية | «سد الشقوق» per la sigillatura; istruzioni per piegare il libretto, che in arabo si apre dall’altra parte |

## 15. Sesta serie di funzioni (28 dicembre 2026)

### Da far approvare a un dentista (o a un pediatra)

**La cura del dentista.** L’app ripete quello che scrive il genitore: non propone rimedi, quantità né che cosa fare se si
salta un orario.

- ☐ `cure.text`: Un collutorio, un gel o un altro rimedio dato dal dentista per qualche giorno: scrivi che cosa e a che ora, e l’app lo ricorda finché la cura non finisce.
- ☐ `cure.what`: Che cosa ha dato il dentista
- ☐ `cure.over`: La cura è finita. Se qualcosa non va, sentite il dentista.
- ☐ `cure.dose`: {what}, ore {time}: fatto
- ☐ `cure.note`: Scrivi solo quello che ha detto il dentista: l’app non sa quale rimedio serve né quanto darne. Se saltate un orario, chiedete al dentista o al farmacista che cosa fare.

**Scheda salute.** Le quattro voci bastano per una prima visita o per un’urgenza?

- ☐ `health.title`: Scheda salute
- ☐ `health.text`: Quello che un dentista deve sapere subito. Scrivilo una volta: finisce in cima al rapporto per il dentista.
- ☐ `health.allergies`: Allergie
- ☐ `health.allergiesHint`: Per esempio: lattice, antibiotici, frutta secca
- ☐ `health.medicines`: Medicine
- ☐ `health.medicinesHint`: Quali prende e quando, anche per pochi giorni
- ☐ `health.conditions`: Malattie e operazioni
- ☐ `health.conditionsHint`: Per esempio: asma, cuore, interventi passati
- ☐ `health.tell`: Da dire prima dell’anestesia
- ☐ `health.tellHint`: Per esempio: paura degli aghi, reazioni passate
- ☐ `health.inFirstAid`: Mostrala anche nel pronto soccorso dei denti
- ☐ `health.note`: Il pronto soccorso si apre senza blocco genitori: chi è con i bambini vede la scheda. Resta su questo telefono, nei backup e nei rapporti che stampi; al medico ditelo sempre anche a voce.
- ☐ `health.sayAtOnce`: Da dire subito a chi cura

**Prova delle pastiglie colorate.** Da confermare: età, frequenza (l’app propone di rifarla dopo 30 giorni), allergie ai
coloranti, chi non sa ancora sputare.

- ☐ `plaque.title`: Prova delle pastiglie colorate
- ☐ `plaque.text`: Una pastiglia della farmacia colora la placca rimasta sui denti: così si vede dove lo spazzolino non arriva. Chiedi prima al dentista se va bene per il tuo bambino.
- ☐ `plaque.how`: Come si fa
- ☐ `plaque.step.1`: Leggi il foglietto: età, ingredienti, allergie. Se hai un dubbio, chiedi al dentista o al farmacista.
- ☐ `plaque.step.2`: Proteggi vestiti e lavandino: il colore macchia.
- ☐ `plaque.step.3`: Dopo aver lavato i denti, usa la pastiglia come dice il foglietto, con un grande vicino.
- ☐ `plaque.step.4`: Si sputa, non si ingoia.
- ☐ `plaque.step.5`: Guardate i denti allo specchio: dove il colore è rimasto c’è ancora placca. Segnateli sulla mappa.
- ☐ `plaque.step.6`: Lavate di nuovo i denti finché il colore se ne va. Su labbra e lingua può restare qualche ora.
- ☐ `plaque.mark`: Segna i denti colorati
- ☐ `plaque.markHint`: Tocca i denti colorati; tocca di nuovo per togliere il segno.
- ☐ `plaque.count`: {count} {count|dente colorato|denti colorati}
- ☐ `plaque.compare`: Denti colorati: prima {before}, adesso {now}.
- ☐ `plaque.again`: Colorati tutte e due le volte: {teeth}. Lì serve un po’ più di attenzione.
- ☐ `plaque.next`: Prossima prova: dal {date}
- ☐ `plaque.note`: È un aiuto per imparare, non un esame. Non usarla con chi non sa ancora sputare.

**Patente dello spazzolino.** Le cinque cose da saper fare e la frase sui 7 anni, uguale a quella della guida.

- ☐ `licence.title`: Patente dello spazzolino
- ☐ `licence.text`: Cinque cose da saper fare. Per ognuna, un grande guarda e poi conferma.
- ☐ `licence.count`: Imparate: {count} su {total}
- ☐ `licence.skill.paste`: Metto la giusta quantità di dentifricio
- ☐ `licence.skill.surfaces`: Spazzolo fuori, dentro e sopra
- ☐ `licence.skill.back`: Arrivo fino ai denti in fondo
- ☐ `licence.skill.time`: Resisto fino alla fine dei 2 minuti
- ☐ `licence.skill.spit`: Sputo e non risciacquo
- ☐ `licence.confirm`: Tocca una voce per confermarla o per toglierla.
- ☐ `licence.withYou`: Con questa patente si guida in due: un grande continua ad aiutare e a controllare.
- ☐ `licence.note`: Almeno fino a 7 anni i denti li ripassa un grande: la patente è una festa, non un permesso per fare da soli.
- ☐ `licence.canDo`: Chi ha questa patente sa dire:

**Diario delle merende.** Quattro giorni, i momenti e gli alimenti proposti.

- ☐ `snacks.text`: Per 4 giorni segnate che cosa si mangia e si beve, e quando. Al dentista interessa quante volte, più che quanto.
- ☐ `snacks.note`: Niente voti e niente calorie: è solo un promemoria da guardare insieme al dentista.
- ☐ `snacks.kind.sweets`: Caramelle, cioccolato
- ☐ `snacks.kind.biscuits`: Biscotti, merendine
- ☐ `snacks.kind.fruit`: Frutta
- ☐ `snacks.kind.savoury`: Pane, salato
- ☐ `snacks.kind.dairy`: Formaggio, yogurt
- ☐ `snacks.kind.milk`: Latte
- ☐ `snacks.kind.juice`: Succo di frutta
- ☐ `snacks.kind.fizzy`: Bibita
- ☐ `snacks.kind.water`: Acqua

**Altre frasi con un consiglio.**

- ☐ `mousePost.body`: Ho saputo del tuo dente: che bella notizia! Mettilo nella scatolina qui sotto e lasciala vicino al cuscino: io passo di notte, in punta di zampe. Al suo posto ne cresce uno nuovo, che deve durare tanti, tanti anni: spazzolalo bene mattina e sera, anche quando è ancora piccolino. A presto!
- ☐ `backwards.text`: Una volta al mese si comincia dall’ultima zona e si tiene lo spazzolino con l’altra mano. Alla fine un grande ripassa tutto.
- ☐ `sky.light`: Lasciate accesa una luce piccola: al buio si scivola.
- ☐ `plush.advice.water`: Acqua dopo la merenda
- ☐ `tantrum.note`: Nessuna risposta è sbagliata: alcune convincono di più.

### Da far rileggere a un madrelingua

La telecronaca (`commentary`) e i capricci (`tantrum`) sono in `lib/learning/content/<lingua>.ts`. Le battute sono state
**riscritte** lingua per lingua, non tradotte: a chi rilegge va chiesto se fanno ridere un bambino di 4–8 anni e se
suonano naturali lette ad alta voce, non se corrispondono all’italiano.

| Lingua | Da controllare |
| --- | --- |
| Tutte | Le frasi con {zone} finiscono con due punti e il nome della zona: suonano bene dette dalla voce del telefono? |
| Tutte | «Patente»: fa pensare alla patente di guida, come in italiano? |
| Tutte | «Capricci»: la parola non deve sembrare un rimprovero |
| Tutte | «Pastiglie colorate» (rivelatori di placca): il nome che si usa in farmacia |
| Română, Українська, العربية | Il verso del pirata e quello del robot |
| العربية | Verso di piegatura della patente e della scatolina |

## 16. Settima serie di funzioni (28 dicembre 2026)

### Da far approvare a un dentista

Le parti che danno un consiglio di salute sono poche.

- ☐ Scenetta «Il dente che balla»: «Ma lo posso lavare lo stesso?» «Certo, piano piano.» «Piano non vuol dire mai.»
- ☐ `hunt.safety`: Nascondi tutto in basso, dove si arriva senza arrampicarsi, e niente pezzi piccoli se in casa c’è chi mette tutto in bocca. Meglio una sorpresa che non si mangia: l’ultimo indizio può aprirsi dopo la spazzolata della sera.

### Da far rileggere a un madrelingua

Indovinelli e battute sono stati riscritti in ogni lingua, non tradotti parola per parola, e controllati solo in
automatico. In `lib/learning/content/<lingua>.ts`, alle voci `riddles`, `hunt` e `scenes`.

| Lingua | Da guardare per prime |
|---|---|
| Tutte | Ogni indovinello ha una risposta sola? Un bambino di 5 anni la può trovare? |
| Tutte | Il genere delle parole negli indovinelli («chi è», «che cos’è», il pronome): non deve tradire la risposta né sbagliarla |
| Tutte | Il verso dello spazzolino nelle scenette (zum, zoom, summ, bzz, дз-з-з, زوم) |
| Deutsch | «Das Wesen geht zu Besuch»: «Wesen» o «Kreatur»? Nel resto dell’app ci sono tutti e due |
| Polski, Українська | «To była moja odpowiedź!», «Це була моя відповідь!» per «L’avevo indovinato!», scelti per non dire se parla un bambino o una bambina |
| العربية | «دليل» per «indizio» e «مخلوق» per la creatura |

**Indovinelli (italiano).**

- ☐ Ha tanti denti ma non morde mai. Che cos’è? → Il pettine.
- ☐ Ti segue dappertutto quando c’è il sole, ma al buio sparisce. Che cos’è? → La tua ombra.
- ☐ Ha il naso arancione, sta sempre fuori al freddo e al sole si scioglie. Chi è? → Il pupazzo di neve.
- ☐ Più asciuga e più si bagna. Che cos’è? → L’asciugamano.
- ☐ Non ha la bocca, ma in montagna ripete tutto quello che dici. Che cos’è? → L’eco.
- ☐ Sembra un cavallo con il pigiama a righe. Chi è? → La zebra.
- ☐ Sale e scende tutto il giorno, ma non si muove mai. Che cos’è? → La scala.
- ☐ Ha le setole ma non è una scopa, e balla nella tua bocca mattina e sera. Che cos’è? → Lo spazzolino.
- ☐ Arriva quando pioggia e sole giocano insieme, ha tanti colori e non si può toccare. Che cos’è? → L’arcobaleno.
- ☐ Più ne togli e più diventa grande. Che cos’è? → Un buco.
- ☐ Si apre quando piove e si chiude quando smette. Che cos’è? → L’ombrello.
- ☐ Non parla, ma racconta tante storie a chi lo apre. Che cos’è? → Un libro.
- ☐ All’inizio è alta, poi diventa sempre più bassa, e una volta all’anno sta sulla tua torta. Che cos’è? → La candelina.
- ☐ Va piano piano e porta sempre la sua casa sulla schiena. Chi è? → La chiocciola.
- ☐ È tuo, ma gli altri lo usano più di te. Che cos’è? → Il tuo nome.
- ☐ È piena di buchi, eppure trattiene l’acqua. Che cos’è? → La spugna.
- ☐ A volte è tonda, a volte è sottile come un’unghia, e brilla nel cielo di notte. Che cos’è? → La luna.
- ☐ Più ne fai camminando e più ne lasci dietro di te. Che cosa sono? → Le impronte dei piedi.
- ☐ Vive in un tubetto, esce quando lo schiacci e fa la schiuma in bocca. Che cos’è? → Il dentifricio.
- ☐ Se gli sorridi ti sorride, se gli fai una smorfia te la fa anche lui. Che cos’è? → Lo specchio.
- ☐ È una casetta senza porte né finestre, e dentro può crescere un pulcino. Che cos’è? → L’uovo.

**Posti per la caccia (italiano): dove si nasconde → che cosa legge il bambino.** Sono tutti raggiungibili da terra; non
ci sono forno, lavatrice, finestre né mensole.

- ☐ Sotto il cuscino del letto → Di notte ci appoggi la testa e fai i sogni. Guarda lì sotto!
- ☐ Dentro una scarpa → Sono due, escono sempre insieme e portano a spasso i tuoi piedi. Guarda dentro!
- ☐ Nel frigorifero, in basso → È la stanzina più fredda della casa e quando la apri si accende la luce. Guarda in basso!
- ☐ Tra i cuscini del divano → È lungo e morbido, e ci si siede tutti insieme. Cerca tra i suoi cuscini!
- ☐ Tra i libri, in basso → Qui le storie stanno in fila una accanto all’altra. Cerca tra le copertine!
- ☐ Sotto il tavolo → Ha le gambe ma non cammina, e all’ora di pranzo si riempie di piatti. Guarda sotto!
- ☐ Nella tasca del cappotto o della giacca → Ti tiene al caldo quando esci e ha le tasche. Infila dentro la mano!
- ☐ Nella cesta dei giochi → Qui dormono i tuoi giocattoli quando hai finito di giocare. Cerca bene!
- ☐ Nello zaino → Viaggia sulle tue spalle e porta quaderni e merende. Aprilo!
- ☐ In bagno, dietro l’asciugamano → Ti abbraccia quando esci dall’acqua. Guarda lì dietro!
- ☐ Accanto a una pianta → È verde, beve l’acqua e sta ferma al suo posto. Guarda lì vicino!
- ☐ Sotto la sedia dove si siede a tavola → Ha lo schienale ma non ha mal di schiena, ed è il tuo posto a tavola. Guarda sotto!

**Scenette (italiano).**

- ☐ Dietro l’ultimo dente: Eh eh eh! Mi nascondo dietro l’ultimo dente. Laggiù non guarda mai nessuno! / Sento un rumorino. Chi sta sgranocchiando le briciole? / Nessuno! Qui non c’è nessuno! / Se non c’è nessuno, chi ha parlato? / Uffa. Però fin qui lo spazzolino non arriva! / Arriva, arriva! Bocca grande e… zum zum zum! / Aiuto, che solletico! Scappo via! / Grazie! A me piacciono i denti puliti, anche quelli in fondo.
- ☐ Il dente che balla: Il mio dente balla! Va di qua e va di là. / Che bella notizia! Sotto ce n’è uno nuovo che vuole uscire. / Ma lo posso lavare lo stesso? / Certo, piano piano. A un dente che balla piacciono le carezze. / Allora oggi niente spazzolino? Evviva, faccio festa! / Festa finita! Piano non vuol dire mai. / Uffa, qui non si riposa un momento! / Quando il dente cade, mettilo sotto il cuscino. Poi passo io!
- ☐ La festa delle briciole: Amici germi, stasera grande festa! Briciole per tutti, tra un dente e l’altro! / Posso venire anch’io? Porto la musica! / La musica? E che musica è? / Fa così: zum zum zum! / Ma questo è lo spazzolino! Mi hai rovinato la festa! / E io porto le bollicine del dentifricio! / Basta, me ne vado. Torno domattina! / Domattina ti aspetto. Con la stessa musica!

**Testi delle schermate (italiano).**

- ☐ `hunt.title`: Caccia al tesoro
- ☐ `hunt.text`: Un grande nasconde una sorpresa in casa. Ogni spazzolata apre un indizio, e l’ultimo porta al tesoro.
- ☐ `hunt.prepare`: Prepara una caccia
- ☐ `hunt.new`: Prepara una nuova caccia
- ☐ `hunt.clue`: Indizio {number} di {total}
- ☐ `hunt.open`: Apri l’indizio
- ☐ `hunt.ready`: C’è un indizio da aprire!
- ☐ `hunt.waiting`: Il prossimo indizio si apre dopo la prossima spazzolata.
- ☐ `hunt.found`: Ho trovato il tesoro!
- ☐ `hunt.foundText`: Tesoro trovato! Che fiuto!
- ☐ `hunt.places`: I nascondigli
- ☐ `hunt.placesShow`: Rivedi i nascondigli (per i grandi)
- ☐ `hunt.placesHide`: Copri i nascondigli
- ☐ `hunt.remove`: Togli questa caccia
- ☐ `hunt.removeTitle`: Togliere questa caccia?
- ☐ `hunt.removeText`: Gli indizi spariscono. Ricordati di riprendere quello che hai nascosto.
- ☐ `hunt.steps`: Quanti indizi?
- ☐ `hunt.days`: Con due spazzolate al giorno dura {count} {count|giorno|giorni}.
- ☐ `hunt.tip`: In ogni tappa lascia un bigliettino o un pezzo di un disegno; nell’ultima, la sorpresa.
- ☐ `hunt.treasure`: Il tesoro
- ☐ `hunt.stop`: Tappa {number}
- ☐ `hunt.ownClue`: Scrivi il tuo indizio
- ☐ `hunt.another`: Un altro posto
- ☐ `hunt.readyPlace`: Un posto già pronto
- ☐ `hunt.write`: Lo scrivo io
- ☐ `hunt.start`: È tutto nascosto: si parte!
- ☐ `riddle.title`: L’indovinello del giorno
- ☐ `riddle.text`: La domanda arriva al mattino, la risposta si apre dopo la spazzolata della sera. Intanto puoi chiedere ai nonni, a scuola, a chi vuoi.
- ☐ `riddle.today`: La domanda di oggi
- ☐ `riddle.yesterday`: La domanda di ieri
- ☐ `riddle.waits`: La risposta si apre dopo la spazzolata della sera.
- ☐ `riddle.waitsYesterday`: La risposta si apre con la prima spazzolata di oggi.
- ☐ `riddle.send`: Manda la domanda a chi vuoi bene
- ☐ `riddle.message`: L’indovinello di oggi: {question} La risposta si apre stasera, dopo i denti!
- ☐ `riddle.wins`: Indovinelli risolti: {total}
- ☐ `riddle.won`: L’avevi indovinato!
- ☐ `riddle.guessed`: L’avevo indovinato!
- ☐ `riddle.thought`: E tu, che cosa hai pensato?
- ☐ `riddle.open`: Apri la risposta
- ☐ `riddle.ready`: La risposta dell’indovinello è pronta!
- ☐ `visits.title`: La creatura va in visita
- ☐ `visits.text`: Manda la tua creatura da un cugino, da un’amica o dai nonni: resta lì tre giorni e lascia un regalino.
- ☐ `visits.guests`: In visita da te
- ☐ `visits.arrived`: {name} è nel tuo villaggio!
- ☐ `visits.until`: Fino a {date}
- ☐ `visits.nobody`: Adesso non c’è nessuno in visita.
- ☐ `visits.send`: Manda {name} in visita
- ☐ `visits.whichGift`: Che cosa porta in regalo?
- ☐ `visits.whichGreeting`: Che cosa dice quando arriva?
- ☐ `visits.sendButton`: Manda con un messaggio
- ☐ `visits.messageTitle`: {name} viene a trovarti!
- ☐ `visits.messageHow`: Per aprire la porta: copia tutto il messaggio e incollalo in Sparkly Brush, nella parte Mondo, «La creatura va in visita».
- ☐ `visits.receive`: È arrivato un messaggio?
- ☐ `visits.problem.missing`: Qui manca il codice della visita: copia il messaggio intero.
- ☐ `visits.problem.old`: Questo messaggio ha più di {days} giorni: chiedi di mandarne uno nuovo.
- ☐ `visits.problem.known`: Questa visita è già arrivata.
- ☐ `visits.problem.mine`: Questo messaggio è partito da qui: va mandato a qualcun altro!
- ☐ `visits.welcome`: Fai entrare
- ☐ `visits.shelf`: I regali ricevuti
- ☐ `visits.note`: Nel messaggio ci sono la creatura con il suo nome, il regalo, il saluto e la data; il nome del bambino no. Non è cifrato: chi lo riceve può farlo vedere ad altri.
- ☐ `visits.removeTitle`: Salutare {name}?
- ☐ `visits.removeText`: La creatura torna a casa e il suo regalo sparisce dalla mensola.
- ☐ `visits.home`: {name} è in visita da te!
- ☐ `visits.gift.balloon`: un palloncino
- ☐ `visits.gift.kite`: un aquilone
- ☐ `visits.gift.shell`: una conchiglia
- ☐ `visits.gift.strawberry`: una fragola
- ☐ `visits.gift.socks`: un paio di calzini
- ☐ `visits.gift.star`: una stella
- ☐ `visits.gift.puzzle`: un pezzo di puzzle
- ☐ `visits.gift.crayon`: un pastello
- ☐ `visits.gift.flower`: un fiore
- ☐ `visits.gift.bell`: una campanella
- ☐ `visits.gift.ball`: un pallone
- ☐ `visits.gift.book`: un libro
- ☐ `visits.say.play`: Giochiamo insieme?
- ☐ `visits.say.gift`: Ti ho portato una cosa!
- ☐ `visits.say.brush`: Stasera ci laviamo i denti insieme?
- ☐ `visits.say.story`: Mi racconti una storia?
- ☐ `theatre.title`: Il teatrino
- ☐ `theatre.text`: Ritaglia le marionette, infilale sulle dita e recita una scenetta. Come palco basta il bordo del tavolo.
- ☐ `theatre.cast`: I personaggi
- ☐ `theatre.how`: Ritaglia lungo le linee, gira la striscia intorno al dito e chiudila con la colla. Le forbici si usano insieme a un grande.
- ☐ `theatre.draw`: Questo lo disegni tu
- ☐ `theatre.print`: Stampa le marionette
- ☐ `theatre.fileName`: marionette
- ☐ `theatre.which`: Quale scenetta?
- ☐ `theatre.listen`: Ascolta le voci
- ☐ `theatre.printScene`: Stampa il copione

## 17. Ottava serie di funzioni (28 dicembre 2026)

### Da far approvare a un dentista

I rimedi di «Stasera no»: ognuno compare solo se lo stesso motivo torna almeno tre volte in due settimane.

- ☐ Troppo sonno (`skip.remedy.tired`): Anticipate: la sera subito dopo cena, prima che arrivi il sonno; la mattina appena finita la colazione. Anche il promemoria può suonare prima.
- ☐ Il gusto del dentifricio (`skip.remedy.taste`): Provate un altro gusto, magari più delicato o senza menta, e fatelo scegliere a chi lo usa. Cambiate il gusto, non il fluoro: quale dentifricio va bene alla sua età ve lo dice il dentista.
- ☐ Di fretta (`skip.remedy.rush`): Mettete lo spazzolino prima delle scarpe e dello zaino, non per ultimo. Un promemoria un po’ prima lascia il tempo ai due minuti.
- ☐ Voleva giocare (`skip.remedy.play`): Portate il gioco in bagno: la banda, il telecronista o il cielo della sera fanno passare in fretta i due minuti.
- ☐ Dava fastidio (`skip.remedy.hurts`): Guardate insieme dove dà fastidio e segnatelo nel diario dei fastidi. Se continua, o se le gengive sanguinano, sentite il dentista.
- ☐ Fuori casa (`skip.remedy.away`): Tenete sempre in borsa uno spazzolino e un dentifricio piccolo. Se siete in viaggio, la modalità vacanza mette al sicuro la serie.

Domande per chi valida: va bene dire «cambiate il gusto, non il fluoro» senza indicare quantità? Tre volte in due
settimane sono abbastanza per parlare di abitudine?

### Usanze sui denti caduti

I testi dicono solo quello che dicono le fonti, e «c’è chi» dove la fonte parla di alcune famiglie. Le fonti sono due
raccolte divulgative, non studi: prima della pubblicazione conviene farle rileggere a qualcuno di ogni paese.

- Quasi tutte: [Ask the Dentist](https://askthedentist.com/tooth-fairy/), che riprende il libro *Throw Your Tooth on the Roof* di Selby Beeler.
- Spagna, Mongolia e Giordania: [Mental Floss](https://www.mentalfloss.com/culture/7-tooth-fairy-traditions-around-world); la casa-museo di Madrid: [ufficio del turismo di Madrid](https://www.esmadrid.com/en/tourist-information/raton-perez-house-musuem).

- ☐ Copenaghen: In Danimarca il dente va sotto il cuscino: di notte passa Tandfeen, la fata dei denti, e lascia una moneta.
- ☐ Stoccolma: In Svezia il dente si mette in un bicchiere d’acqua. Al mattino non c’è più, e sul fondo brilla una moneta.
- ☐ Vilnius: In Lituania c’è chi il dente non lo dà a nessuno: lo tiene per ricordo.
- ☐ Parigi: In Francia il dente aspetta sotto il cuscino la Petite Souris, la topolina che lo porta via e lascia un regalo.
- ☐ Madrid (Mental Floss): In Spagna passa il Ratoncito Pérez, un topolino che scambia il dente con un regalo. A Madrid c’è perfino la sua casa-museo.
- ☐ Bamako: In Mali c’è chi lancia il dente nel pollaio. E il giorno dopo, chissà, potrebbe trovarci una gallina.
- ☐ Lagos: In Nigeria c’è chi stringe in pugno il dente con otto sassolini, dice il proprio nome, conta e grida: «Rivoglio il mio dente!». Poi lancia tutto e scappa via.
- ☐ Yaoundé: In Camerun c’è chi lancia il dente sopra il tetto e dice: «Prendi questo dente brutto e portamene uno nuovo». Poi saltella su un piede solo.
- ☐ Città del Capo: In Sudafrica il dente si lascia in una pantofola: un topolino lo prende e al suo posto mette un regalo.
- ☐ Il Cairo: In Egitto c’è chi avvolge il dente nel cotone e lo lancia in alto, verso il sole.
- ☐ Amman (Mental Floss): In Giordania c’è chi lancia il dente verso il cielo, più in alto che può.
- ☐ Istanbul: In Turchia i grandi sotterrano il dente in un posto scelto con cura: nel giardino di un’università, di un ospedale o vicino a un campo di calcio, secondo quello che sperano per il bambino.
- ☐ Bishkek: In Kirghizistan c’è chi avvolge il dente nella mollica di pane e lo dà a un animale: meglio di tutti, un topo.
- ☐ Almaty: In Kazakistan c’è chi fa cadere il dente sotto la vasca da bagno e dice: «Topo, topo, portami un dente nuovo, per favore».
- ☐ Ulan Bator (Mental Floss): In Mongolia il dente si nasconde in un boccone di grasso e si dà a un cane. Se il cane non c’è, si sotterra vicino a un albero, così il dente nuovo avrà radici forti.
- ☐ Pechino: In Cina un dente di sotto si lancia sul tetto e uno di sopra si mette ai piedi del letto: così quello nuovo cresce più in fretta.
- ☐ Seul: In Corea c’è chi lancia il dente sul tetto se è di sotto, e lo mette sotto terra se è di sopra: il dente nuovo deve sapere da che parte crescere.
- ☐ Tokyo: In Giappone un dente di sotto si lancia sul tetto, uno di sopra si butta in basso: così quello nuovo cresce nella direzione giusta.
- ☐ Manila: Nelle Filippine il dente si nasconde in un posto speciale e si esprime un desiderio. Se dopo un anno è ancora lì, se ne può esprimere un altro.
- ☐ Delhi: In India c’è chi lancia il dente sul tetto e chiede a un passerotto di portarne uno nuovo.
- ☐ Colombo: In Sri Lanka si dice: «Scoiattolo, scoiattolo, prendi questo dente e dammene uno nuovo». Poi si lancia sul tetto e si corre in casa senza guardare.
- ☐ Sydney: In Australia il dente va sotto il cuscino: la fata dei denti lo prende e lascia una moneta.
- ☐ Santiago: In Cile c’è chi dà il dente alla mamma, che lo fa montare in oro o in argento come un ciondolo.
- ☐ Buenos Aires: In Argentina il dente si mette in un bicchiere d’acqua: di notte un topolino beve l’acqua, prende il dente e lascia monete o dolcetti.
- ☐ Rio de Janeiro: In Brasile c’è chi lancia il dente fuori di casa e recita una rima agli uccellini. Ma loro prendono solo i denti puliti!
- ☐ Città del Messico: In Messico il dente si mette in una scatolina sul comodino: passa El Ratón, il topo, e lascia qualche moneta. Per un dente davanti, di più.
- ☐ Londra: In Inghilterra il dente va sotto il cuscino e si aspetta la fata dei denti. Il viaggio finisce qui: bravissimi!

### Saluti: da far rileggere a chi parla la lingua

I saluti delle lingue più comuni sono quelli dei manuali; quelli di irlandese, maltese, wolof, bambara, twi, yoruba, amarico, xhosa, malgascio, kinyarwanda,
dzongkha, samoano, tongano, figiano, māori, hawaiano, guaraní, aymara, quechua e groenlandese **non sono stati controllati su una fonte**
e vanno guardati per primi. La lettura tra parentesi è semplificata e uguale per tutte le lingue dell’app.

| Città | Lingua | Saluto | Lettura | Voce |
|---|---|---|---|---|
| ☐ Dublino | ga | Dia duit | — | — |
| ☐ Reykjavík | is | Halló | — | is-IS |
| ☐ Copenaghen | da | Hej | — | da-DK |
| ☐ Oslo | no | Hei | — | nb-NO |
| ☐ Stoccolma | sv | Hej | — | sv-SE |
| ☐ Helsinki | fi | Moi | — | fi-FI |
| ☐ Tallinn | et | Tere | — | et-EE |
| ☐ Riga | lv | Sveiki | — | lv-LV |
| ☐ Vilnius | lt | Labas | — | lt-LT |
| ☐ Varsavia | pl | Cześć | — | pl-PL |
| ☐ Berlino | de | Hallo | — | de-DE |
| ☐ Amsterdam | nl | Hoi | — | nl-NL |
| ☐ Lussemburgo | lb | Moien | — | — |
| ☐ Parigi | fr | Salut | — | fr-FR |
| ☐ Zurigo | gsw | Grüezi | — | — |
| ☐ Vienna | de | Servus | — | de-DE |
| ☐ Praga | cs | Ahoj | — | cs-CZ |
| ☐ Budapest | hu | Szia | — | hu-HU |
| ☐ Lubiana | sl | Živjo | — | sl-SI |
| ☐ Zagabria | hr | Bok | — | hr-HR |
| ☐ Roma | it | Ciao | — | it-IT |
| ☐ La Valletta | mt | Merħba | — | — |
| ☐ Madrid | es | ¡Hola! | — | es-ES |
| ☐ Lisbona | pt | Olá | — | pt-PT |
| ☐ Rabat | ar | سلام | Salam | ar-SA |
| ☐ Dakar | wo | Na nga def | — | — |
| ☐ Bamako | bm | I ni ce | — | — |
| ☐ Accra | ak | Akwaaba | — | — |
| ☐ Lagos | yo | Báwo ni | — | — |
| ☐ Yaoundé | fr | Bonjour | — | fr-FR |
| ☐ Città del Capo | xh | Molo | — | — |
| ☐ Antananarivo | mg | Manao ahoana | — | — |
| ☐ Nairobi | sw | Jambo | — | sw-KE |
| ☐ Kigali | rw | Muraho | — | — |
| ☐ Addis Abeba | am | ሰላም | Selam | — |
| ☐ Il Cairo | ar | أهلًا | Ahlan | ar-SA |
| ☐ Amman | ar | مرحبًا | Marhaban | ar-SA |
| ☐ Atene | el | Γεια σου | Yia sou | el-GR |
| ☐ Tirana | sq | Përshëndetje | — | — |
| ☐ Sofia | bg | Здравей | Zdravey | bg-BG |
| ☐ Belgrado | sr | Здраво | Zdravo | sr-RS |
| ☐ Bucarest | ro | Bună | — | ro-RO |
| ☐ Kyiv | uk | Привіт | Pryvit | uk-UA |
| ☐ Istanbul | tr | Merhaba | — | tr-TR |
| ☐ Tbilisi | ka | გამარჯობა | Gamarjoba | — |
| ☐ Yerevan | hy | Բարև | Barev | — |
| ☐ Baku | az | Salam | — | — |
| ☐ Tashkent | uz | Salom | — | — |
| ☐ Bishkek | ky | Салам | Salam | — |
| ☐ Almaty | kk | Сәлем | Salem | — |
| ☐ Ulan Bator | mn | Сайн уу | Sain uu | — |
| ☐ Pechino | zh | 你好 | Nǐ hǎo | zh-CN |
| ☐ Seul | ko | 안녕 | Annyeong | ko-KR |
| ☐ Tokyo | ja | こんにちは | Konnichiwa | ja-JP |
| ☐ Manila | fil | Kumusta | — | fil-PH |
| ☐ Hanoi | vi | Xin chào | — | vi-VN |
| ☐ Phnom Penh | km | សួស្តី | Suosdey | — |
| ☐ Bangkok | th | สวัสดี | Sawatdi | th-TH |
| ☐ Thimphu | dz | Kuzuzangpo la | — | — |
| ☐ Delhi | hi | नमस्ते | Namaste | hi-IN |
| ☐ Colombo | si | ආයුබෝවන් | Ayubowan | — |
| ☐ Kuala Lumpur | ms | Hai | — | ms-MY |
| ☐ Giacarta | id | Halo | — | id-ID |
| ☐ Sydney | en | G’day | — | en-AU |
| ☐ Auckland | mi | Kia ora | — | — |
| ☐ Suva | fj | Bula | — | — |
| ☐ Nukuʻalofa | to | Mālō e lelei | — | — |
| ☐ Apia | sm | Talofa | — | — |
| ☐ Honolulu | haw | Aloha | — | — |
| ☐ Santiago | arn | Mari mari | — | — |
| ☐ Buenos Aires | es | ¡Hola! | — | es-ES |
| ☐ Asunción | gn | Mba’éichapa | — | — |
| ☐ Rio de Janeiro | pt | Oi! | — | pt-BR |
| ☐ La Paz | ay | Kamisaraki | — | — |
| ☐ Cusco | qu | Allillanchu | — | — |
| ☐ Città del Messico | es | ¡Hola! | — | es-MX |
| ☐ New York | en | Hi! | — | en-US |
| ☐ Montréal | fr | Bonjour | — | fr-CA |
| ☐ Nuuk | kl | Aluu | — | — |
| ☐ Londra | en | Hello | — | en-GB |

### Nomi delle città, giornale e strumenti: da far rileggere a un madrelingua

In `lib/learning/content/<lingua>.ts`, alle voci `cities`, `customs`, `paperWeather` e `paperAds`. I nomi dei paesi e
delle lingue vengono dai dati Unicode (CLDR) e non sono scritti a mano (`lib/world-tour-names.ts`).

| Lingua | Da guardare per prime |
|---|---|
| Tutte | I titoli del giornale: suonano come titoli veri? Gli annunci fanno sorridere? |
| Tutte | «Stasera no» come titolo di un diario per genitori: gentile, non un rimprovero |
| Română | «Kiev» o «Kîiv»; «Beijing» accanto a «Seul» e «Tokyo» |
| Polski | «szczotkowań» nel titolo del viaggio, «mycie» nel resto dell’app |
| Українська | «Окленд» per Auckland, «мишеня» per il topolino di Spagna e Argentina |
| العربية | «سن» al femminile in tutte le usanze; il numero davanti al duale («2 لغزان محلولان») come nel resto dell’app |

**Titoli del giornale (italiano).**

- ☐ Auguri, {child}! — Torta, palloncini e denti puliti: tutto il villaggio ha fatto festa.
- ☐ Grande festa di compleanno! — Torta, palloncini e denti puliti: c’era tutto il villaggio.
- ☐ {count|Caduto un dente|Caduti dei denti}! — {collector} indaga: qualcuno ha sentito dei passettini vicino al cuscino.
- ☐ {count|È spuntato un dente nuovo|Sono spuntati dei denti nuovi}! — Le gengive lo sapevano da un pezzo. Adesso si pulisce anche lì.
- ☐ Visita dal dentista: che coraggio! — Bocca aperta, una poltrona che va su e giù e una medaglia guadagnata.
- ☐ {creature} ha finito il giro del mondo! — Ottanta città e un passaporto pieno di timbri. In piazza c’era tutto il villaggio ad aspettare.
- ☐ Trovato il tesoro! — Un indizio dopo l’altro, la caccia in casa è finita nel migliore dei modi.
- ☐ Il mostro è stato battuto! — {monster} ha fatto le valigie davanti a tanti spazzolini.
- ☐ {name} in visita al villaggio — Un giro in piazza, due risate e un regalo: {gift}.
- ☐ {creature} in giro per il mondo — Questa settimana {count} {count|città nuova|città nuove}. L’ultima cartolina arriva da qui: {city}.
- ☐ Sette sere su sette! — Nessuna sera senza spazzolino: anche la luna ha applaudito.
- ☐ {count} {count|giorno perfetto|giorni perfetti}! — Mattina e sera, tutte e due le volte: i denti brillavano fin dalla piazza.
- ☐ Vinta la sfida della settimana! — Applausi in piazza e una stella in più da raccontare.
- ☐ {count} {count|indovinello risolto|indovinelli risolti} — Al villaggio c’è chi trova sempre la risposta.
- ☐ {count} {count|spazzolata|spazzolate} in una settimana — Il bollettino dei denti dice: puliti, lucidi e pronti a ridere.
- ☐ Settimana tranquilla al villaggio — Nessuna notizia da prima pagina. {creature} ha fatto un lungo pisolino e vi aspetta.

**Il tempo al villaggio e i piccoli annunci (italiano).**

- ☐ Sole splendente, con qualche nuvoletta di schiuma alla menta.
- ☐ Pioggia di bollicine nel pomeriggio: portate l’accappatoio.
- ☐ Vento leggero dal bagno, profumo di dentifricio su tutta la piazza.
- ☐ Arcobaleno doppio sopra la fontana, visibile a bocca aperta.
- ☐ Nebbia sullo specchio la sera: basta un disegno col dito e passa.
- ☐ Notte serena, stelle lucide come denti appena lavati.
- ☐ Cercasi calzino spaiato, a righe blu. Chi lo trova lo tenga: ormai si è abituato.
- ☐ Vendesi nuvola quasi nuova, usata una volta sola per un sonnellino.
- ☐ Il bruco del giardino offre lezioni di pazienza. Prima lezione gratis, dura tre settimane.
- ☐ Regalo barzelletta sui dinosauri. È vecchia, ma fa ancora ridere.
- ☐ Scambio due bolle piccole con una grande. Trattare con delicatezza.
- ☐ Smarrito sbadiglio in biblioteca: chi lo vede stia attento, è contagioso.
- ☐ La lumaca avvisa che la posta di ieri arriva domani.

## 18. Nona serie di funzioni (28 dicembre 2026)

Nessun testo nuovo di salute, tranne una frase: alla tappa della stazione spaziale si ricorda che il **nostro** dentifricio
si sputa. ☐ Da confermare con il dentista insieme al resto.

### Curiosità sullo spazio

Le pagine di GPS.gov, ESA ed EASA non si aprono in automatico: i numeri sono stati confermati dai risultati di ricerca, non
rileggendo la pagina intera.

| Km dalla Terra | Titolo | Testo | Da dove viene |
|---:|---|---|---|
| 0 | ☐ Si parte! | Tre, due, uno… via! Ogni spazzolata spinge il razzo un po’ più su. | — |
| 100 | ☐ Comincia lo spazio | Quassù il cielo è nero anche quando c’è il Sole. | [EASA](https://www.easa.europa.eu/en/faq/142994): la linea di Kármán, 100 km, è una convenzione |
| 400 | ☐ La stazione spaziale | Qui vivono gli astronauti. Anche loro si lavano i denti, ma senza lavandino: quasi tutti usano un dentifricio speciale che si può inghiottire. Il nostro, invece, si sputa! | [Agenzia spaziale canadese](https://www.asc-csa.gc.ca/eng/astronauts/living-hygiene.asp) e [Sky at Night](https://skyatnightmagazine.com/space-missions/how-astronauts-shower-wash-keep-clean-in-space) per il dentifricio; la quota (circa 400 km) viene da una fonte secondaria |
| 20.200 | ☐ I satelliti delle strade | Sono loro a dire alle auto e ai telefoni dove si trovano. | [GPS.gov](https://www.gps.gov/node/198) |
| 35.786 | ☐ Il satellite che sta fermo | Gira di pari passo con la Terra: visto da casa, sembra sempre nello stesso punto del cielo. | [ESA](https://www.esa.int/Our_Activities/Launchers/Types_of_orbits) |
| 100.000 | ☐ Una Terra piccola così | Da qui la Terra sembra grande come un’arancia tenuta a braccio teso. | calcolo nostro: un’arancia di 8 cm a 65 cm dagli occhi |
| 192.200 | ☐ Metà strada! | Tanta strada avete fatto, tanta ne resta. Forza, la Luna si avvicina! | metà di 384.400 |
| 300.000 | ☐ Un secondo di luce | La luce è velocissima: dalla Terra fin qui ci mette un secondo solo. | calcolo nostro: la luce fa 299.792 km al secondo |
| 346.000 | ☐ La Luna vi chiama | Da qui in poi la Luna tira più della Terra: il razzo comincia a cadere verso di lei. | calcolo nostro: punto in cui le due attrazioni sono uguali |
| 384.400 | ☐ Sulla Luna! | Nel 1969 i primi astronauti ad atterrare ci misero quattro giorni. Voi siete arrivati fin qui a colpi di spazzolino. | [Royal Museums Greenwich](https://www.rmg.co.uk/stories/space-astronomy/how-far-away-moon) per la distanza media; [NASA](https://www.nasa.gov/mission/apollo-11/) per Apollo 11: partenza il 16 luglio 1969, atterraggio il 20 |

### Le sei storielle del fumetto

Scritte da noi. Da far rileggere a chi parla la lingua: contano il ritmo e la battuta finale, non la traduzione alla lettera.

- ☐ **Il razzo spazzolino**: «Pronti al decollo! Allacciate le cinture!» / «Da quassù le stelle sembrano tutti denti puliti.» / «Giù le mani! Questo biscotto l’ho visto prima io!» / «Missione compiuta: biscotto salvo e denti puliti.»
- ☐ **Il biscotto scomparso**: «Qui c’era un biscotto. Adesso ci sono solo tre briciole.» / «Apri la bocca, per favore. È un’indagine.» / «Non l’ho mangiato! L’ho solo assaggiato fino alla fine.» / «Caso risolto. E adesso tutti a lavarsi i denti!»
- ☐ **Il singhiozzo**: «Hic! Aiuto! Hic! Non riesco a smettere!» / «Trattieni il respiro e conta fino a dieci.» / «BUH!» / «È passato! Grazie! … Hic.»
- ☐ **Il dente ballerino**: «Il mio dente balla. Secondo me ha sentito una canzone.» / «Ballò a colazione, ballò a merenda, ballò tutto il giorno.» / «Plop! È saltato giù dal palco!» / «Che ballerino! Stanotte lo porto in tournée.»
- ☐ **Il re senza corona**: «Sono il re del castello, ma ho perso la corona!» / «Com’è fatta? È d’oro? Ha i diamanti?» / «È di cioccolato. Ed era buonissima.» / «Allora, maestà, adesso serve lo spazzolino reale.»
- ☐ **La gita al mare**: «Ho preso tutto: secchiello, paletta e spazzolino.» / «Poi arrivò un’onda grande così.» / «Si è portata via lo spazzolino! Torna qui!» / «Niente paura: lo sta usando un pesce. Ha un sorriso splendido!»

### Testi in italiano (le altre dieci lingue sono da far rileggere a chi le parla)

- ☐ `moon.title`: Fino alla Luna insieme
- ☐ `moon.short`: Fino alla Luna
- ☐ `moon.text`: Cugini, amici, compagni di classe: tutti sullo stesso razzo. Ogni spazzolata è carburante e, quando i minuti di tutti insieme bastano, si atterra sulla Luna. Si può partire anche da soli.
- ☐ `moon.crewName`: Come si chiama il vostro equipaggio?
- ☐ `moon.crewExample`: Per esempio: I pirati felici
- ☐ `moon.crewHint`: Lo vedono tutte le famiglie a bordo: meglio un nome di fantasia, senza cognome.
- ☐ `moon.prepare`: Preparate un razzo
- ☐ `moon.minutes`: {count} minuti
- ☐ `moon.days`: Con {children} bambini che si lavano i denti mattina e sera ci vogliono circa {days} {days|giorno|giorni}; con {many}, circa {fewer} {fewer|giorno|giorni}.
- ☐ `moon.start`: Si parte!
- ☐ `moon.km`: {km} km su {total}
- ☐ `moon.waiting`: Il razzo è sulla rampa: parte con la prossima spazzolata.
- ☐ `moon.next`: Prossima tappa a {km} km dalla Terra.
- ☐ `moon.landed`: Siamo sulla Luna!
- ☐ `moon.landedText`: Ce l’avete fatta tutti insieme. Una pietra di Luna è vostra.
- ☐ `moon.again`: Un altro viaggio
- ☐ `moon.log`: Diario di bordo
- ☐ `moon.at`: {km} km
- ☐ `moon.crews`: Chi c’è a bordo
- ☐ `moon.you`: Siete voi
- ☐ `moon.latest`: Ultime notizie: {date}
- ☐ `moon.alone`: Per ora ci siete solo voi, e il razzo vola lo stesso. Se volete compagnia, mandate il messaggio a cugini, amici o compagni di classe.
- ☐ `moon.rename`: Cambia nome
- ☐ `moon.together`: Qui non ci sono classifiche: si vede solo quanta strada avete fatto insieme.
- ☐ `moon.send`: Il messaggio per gli altri
- ☐ `moon.sendText`: La prima volta è un invito a salire. Poi mandatelo una volta alla settimana: porta agli altri i vostri minuti. A bordo c’è posto per {max} famiglie: ci sta anche una classe intera.
- ☐ `moon.sendLanded`: Date la notizia: con questo messaggio il razzo atterra anche da loro.
- ☐ `moon.sendButton`: Manda il messaggio
- ☐ `moon.messageTitle`: 🚀 {name}: il nostro razzo è a {km} km dalla Terra. La Luna è a {total} km!
- ☐ `moon.messageLanded`: 🌕 {name}: il nostro razzo è arrivato sulla Luna!
- ☐ `moon.messageHow`: Per salire a bordo o caricare i nostri minuti: copiate tutto il messaggio e incollatelo in Sparkly Brush, nella parte Mondo, «Fino alla Luna insieme».
- ☐ `moon.receive`: Avete ricevuto un messaggio?
- ☐ `moon.joined`: Nuovi a bordo: {names}.
- ☐ `moon.gain`: Il razzo sale di {km} km.
- ☐ `moon.load`: Carica il carburante
- ☐ `moon.loaded`: Fatto! È tutto nel razzo.
- ☐ `moon.invite`: Vi aspettano a bordo: {names}.
- ☐ `moon.nameFirst`: Prima scrivete qui sopra il nome del vostro equipaggio.
- ☐ `moon.board`: Saliamo a bordo!
- ☐ `moon.change`: Cambia razzo
- ☐ `moon.changeText`: Lasciate il razzo di adesso e salite su quello del messaggio. Da oggi i vostri minuti vanno lì.
- ☐ `moon.leave`: Scendi dal razzo
- ☐ `moon.leaveText`: I minuti già dati restano agli altri. Per risalire basta un loro messaggio.
- ☐ `moon.stones`: Pietre di Luna: {count}
- ☐ `moon.reward`: Il razzo è a {km} km dalla Terra
- ☐ `moon.note`: Nel messaggio ci sono i nomi degli equipaggi, le creature, i minuti e le date; i nomi dei bambini no. Non passa da un nostro server e non è cifrato: chi lo riceve può farlo vedere ad altri. Contano le spazzolate finite, fino a due minuti la mattina e due la sera per ogni bambino. Se in famiglia usate due telefoni, mandate i messaggi da uno solo.
- ☐ `moon.problem.missing`: Qui manca il codice del razzo: copiate tutto il messaggio.
- ☐ `moon.problem.over`: Questo viaggio è già arrivato sulla Luna.
- ☐ `moon.problem.full`: A bordo non c’è più posto: ci sono già {max} famiglie.
- ☐ `moon.problem.same`: Niente di nuovo: questi minuti sono già nel razzo.
- ☐ `moon.inBackup`: Viaggi sulla Luna: {count}
- ☐ `find.words.moon`: razzo, spazio, cugini, amici, compagni, classe, scuola, famiglie, messaggio, insieme, villaggio
- ☐ `comic.title`: Il fumetto della creatura
- ☐ `comic.text`: Quattro vignette da comporre: il posto, i personaggi con la faccia che fanno e le battute. Poi il fumetto si legge, si stampa o si manda.
- ☐ `comic.new`: Un fumetto nuovo
- ☐ `comic.newText`: Parti da una storiella già pronta e cambia quello che vuoi, oppure comincia da zero.
- ☐ `comic.empty`: Comincia da zero
- ☐ `comic.full`: Hai già {max} fumetti: per farne un altro, cancellane uno.
- ☐ `comic.yours`: I tuoi fumetti
- ☐ `comic.untitled`: Senza titolo
- ☐ `comic.note`: I fumetti restano su questo telefono e nei tuoi backup.
- ☐ `comic.all`: Tutti i fumetti
- ☐ `comic.draw`: Componi
- ☐ `comic.read`: Leggi
- ☐ `comic.which`: Quale vignetta?
- ☐ `comic.panel`: Vignetta {number}
- ☐ `comic.words`: Le parole
- ☐ `comic.who`: Chi parla?
- ☐ `comic.story`: Chi racconta
- ☐ `comic.write`: Scrivi una battuta
- ☐ `comic.readyLines`: Oppure scegline una pronta:
- ☐ `comic.where`: Dove siamo?
- ☐ `comic.left`: A sinistra
- ☐ `comic.right`: A destra
- ☐ `comic.nobody`: Nessuno
- ☐ `comic.faceOf`: La faccia di {name}
- ☐ `comic.prop`: Un oggetto
- ☐ `comic.nothing`: Niente
- ☐ `comic.name`: Il titolo
- ☐ `comic.mouse`: Topolino
- ☐ `comic.fairy`: Fatina
- ☐ `comic.by`: di {name}
- ☐ `comic.print`: Stampa il fumetto
- ☐ `comic.fileName`: fumetto
- ☐ `comic.removeTitle`: Cancellare il fumetto?
- ☐ `comic.removeText`: «{title}» si cancella per sempre.
- ☐ `comic.place.bathroom`: Bagno
- ☐ `comic.place.bedroom`: Cameretta
- ☐ `comic.place.kitchen`: Cucina
- ☐ `comic.place.park`: Parco
- ☐ `comic.place.beach`: Spiaggia
- ☐ `comic.place.forest`: Bosco
- ☐ `comic.place.space`: Spazio
- ☐ `comic.place.castle`: Castello
- ☐ `comic.face.happy`: Sorride
- ☐ `comic.face.laugh`: Ride
- ☐ `comic.face.wow`: Si stupisce
- ☐ `comic.face.sad`: Piange
- ☐ `comic.face.angry`: Si arrabbia
- ☐ `comic.face.sleepy`: Dorme
- ☐ `comic.face.scared`: Ha paura
- ☐ `comic.face.wink`: Fa l’occhiolino
- ☐ `find.words.comic`: vignette, disegno, storia, battute, ridere, stampa, nonni, villaggio
- ☐ `comic.share`: Manda il fumetto

Domande per chi rilegge: titolo e testi devono andare bene anche a chi non ha cugini, fratelli o compagni vicini. «Cugini, amici,
compagni di classe» suona naturale e comprende tutti in ogni lingua? In tedesco, olandese, polacco e ucraino ci sono forme
maschili e femminili: quelle scelte escludono qualcuno? In arabo si dice «أقارب» (parenti), perché «cugini» cambia parola secondo il
lato della famiglia.

### Pulsanti per mandare qualcosa (29 dicembre)

Dicevano «ai nonni»: ora vanno bene anche a chi non li ha.

- ☐ `paper.share` e `year.share`: Manda a chi vuoi bene
- ☐ `riddle.send`: Manda la domanda a chi vuoi bene
- ☐ `postcard.title`: Cartolina per una persona cara

Domanda per chi rilegge: la frase suona affettuosa e adatta a un bambino, senza far pensare a un fidanzato o a un lutto?
