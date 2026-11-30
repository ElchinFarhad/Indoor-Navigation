# Locoo per i negozi

*English version: [BUSINESS.md](BUSINESS.md).*

Locoo guida i clienti dentro il negozio fino al reparto, allo scaffale o al prodotto che
cercano, sul loro telefono, direttamente nel browser. Nessuna app da installare e nessun
dispositivo in negozio, solo piccoli adesivi QR.

Questo documento è per i responsabili del negozio e per chi decide. Spiega cosa fa Locoo,
cosa serve dal negozio, come funziona una prova e cosa non è ancora dimostrato.

---

## 1. Il problema

In un negozio grande:

- **I clienti non trovano i prodotti.** Girano tra le corsie, chiedono o rinunciano. Un
  prodotto che non si trova non si vende.
- **Il personale viene interrotto.** Le domande "dove trovo…?" tolgono tempo al
  rifornimento degli scaffali e al servizio.
- **Le offerte passano inosservate.** Una promozione funziona solo se i clienti la trovano.

## 2. Cosa fa Locoo

1. Il cliente inquadra un **codice QR** all'ingresso (o in fondo a una corsia). Il telefono
   apre Locoo nel browser.
2. **Cerca** un prodotto o un reparto, oppure scrive la **lista della spesa**.
3. Locoo calcola il **percorso più breve** tra tutte le tappe, con la cassa alla fine.
4. Il telefono lo **guida**: frecce sull'immagine della fotocamera, una mappa in tempo
   reale e indicazioni vocali, in italiano o in inglese.

## 3. Come funziona, in parole semplici

- **Dove sono?** Il codice QR dice al telefono esattamente dove si trova e in che
  direzione guarda.
- **Mentre il cliente cammina**, i sensori di movimento del telefono contano i passi e
  riconoscono le svolte, come un'app di fitness. La posizione si sposta lungo le corsie
  sulla mappa del negozio.
- **I piccoli errori si correggono** da soli quando la fotocamera vede un altro codice QR,
  e il cliente può inquadrarne uno in qualsiasi momento.
- **Tutto viene calcolato sul telefono.** Nessuna immagine e nessuna posizione viene
  inviata.

La mappa e l'elenco dei prodotti vengono preparati dai dati del negozio e pubblicati come
pochi file. Se un prodotto cambia posto, cambia una riga in un foglio di calcolo; la mappa
non si tocca.

## 4. Perché è diversa

| | Locoo | Alternative tipiche |
|---|---|---|
| App da installare | No, funziona nel browser | Di solito sì |
| Dispositivi in negozio | Solo adesivi QR | Beacon Bluetooth, telecamere, apparati Wi-Fi |
| Registrazione | Nessuna | Spesso un account |
| Dati dei clienti | Restano sul telefono | Spesso raccolti |
| Costo per iniziare | Prova gratuita | Progetto di installazione |

## 5. Cosa serve dal negozio

**Necessario per iniziare**
- La **piantina** con i reparti di ogni corsia (basta un PDF o una foto), oppure il
  permesso di rilevarla.
- Il **permesso di applicare adesivi QR** in punti concordati, di solito in fondo alle
  corsie.
- **Un referente** in negozio.

**Facoltativo, migliora il risultato**
- Elenco prodotti: codice EAN, nome, categoria (va bene un file Excel).
- Posizione dei prodotti (planogrammi).
- Le offerte del volantino in corso.
- Logo e colori per una versione personalizzata.

I dati del negozio vengono usati solo per la sua versione di Locoo e trattati in modo
riservato.

## 6. La prova

Una prova gratuita in un'area del negozio scelta insieme (per esempio 3–4 corsie).

| Fase | Cosa succede | Durata indicativa |
|---|---|---|
| 1. Sopralluogo e dati | Piantina, reparti e punti per i QR, verificati in negozio | 1–2 settimane |
| 2. Preparazione e test | Una versione dedicata, provata prima dal personale | 1–2 settimane |
| 3. Prova con i clienti | Nell'area concordata | circa 4 settimane |
| 4. Valutazione | Risultati sui criteri concordati; decisione insieme | 1 settimana |

Le durate dipendono soprattutto da quanto presto è disponibile la piantina.

### Come si misura il risultato

Criteri concordati con il negozio prima dell'avvio:

| Obiettivo | Come lo misuriamo |
|---|---|
| I clienti trovano prima i prodotti | Ricerche concluse e percorsi completati, in conteggi aggregati* |
| Meno domande "dove trovo…?" al personale | Opinione del personale, prima e durante la prova |
| L'app è facile da usare | Breve questionario ai clienti che la provano |
| Guida precisa | Errore di posizione misurato con percorsi di prova su più telefoni (modalità test sul campo) |
| Le offerte sono più visibili | Consultazioni delle offerte, quando la funzione sarà disponibile* |

\* Non ancora realizzato; vedi sezione 9.

## 7. Privacy

- Nessuna registrazione, nessun account, nessuna pubblicità, nessun cookie di
  tracciamento.
- L'immagine della fotocamera viene analizzata sul telefono per leggere i codici QR. Niente
  viene registrato o inviato.
- Posizione e percorso vengono calcolati sul telefono. Né il negozio né il gestore del
  servizio possono vedere dove si trova un cliente.
- Il telefono scarica l'app e la mappa del negozio da un server web (è possibile l'hosting
  nell'UE), che vede i normali dati tecnici di ogni richiesta web (indirizzo IP, ora, tipo
  di browser).
- L'informativa sulla privacy è integrata nell'app (in italiano e in inglese), con i dati
  del gestore e come cancellare ciò che il telefono conserva.

Eventuali statistiche future per il negozio (sezione 9) sarebbero conteggi aggregati senza
identificativi, da concordare prima con il responsabile della protezione dei dati del
negozio.

## 8. Costi

La prova è gratuita. Il modello commerciale non è ancora definito; opzioni da discutere
dopo una prova riuscita:

- un canone mensile per negozio, con aggiornamento dei dati e assistenza;
- un costo iniziale di attivazione per negozio e un canone mensile più basso;
- una versione personalizzata nell'app o nel sito del negozio.

## 9. A che punto siamo: limiti, onestamente

**Funziona ed è verificato con simulazioni e test automatici nel browser**
- Avvio con QR, conteggio di passi e svolte, correzioni automatiche agli altri QR.
- Ricerca, lista della spesa, percorso migliore tra più tappe, cassa alla fine.
- Frecce sull'immagine della fotocamera, mappa, voce in italiano e in inglese.
- Formato dei dati del negozio con codici di posizione e fogli di calcolo; controllo dei
  dati.
- Demo con dati pubblici reali di un negozio Carrefour (contorno da OpenStreetMap, prodotti
  da Open Food Facts). La disposizione delle corsie nella demo è inventata.

**Non ancora dimostrato**
- **Mai usata in un negozio reale con clienti reali.** La precisione su telefoni reali,
  vicino a frigoriferi e scaffali metallici, con carrelli e folla, non è ancora misurata. A
  questo servono la prova e la modalità test sul campo.
- **Scuotere il telefono** non sposta più la posizione (i movimenti forti, rapidi o di
  rotazione vengono filtrati), ma uno scuotimento leggero al ritmo dei passi può ancora
  essere scambiato per qualche passo.
- Le **aree aperte** (frutta e verdura, isole promozionali) sono seguite meno bene delle
  corsie.

**Non ancora realizzato**
- Le offerte del volantino nell'app.
- Statistiche aggregate per il negozio (ricerche, percorsi completati).
- Una pagina di gestione per il personale, per cambiare da soli la posizione dei prodotti
  (oggi: un foglio di calcolo).

## 10. Prossimi passi

1. Scegliere insieme l'area della prova.
2. Ricevere la piantina di quell'area e il permesso per gli adesivi QR.
3. Concordare criteri di successo e date.

---

*Locoo nasce come tesi al Politecnico di Torino ("Indoor Navigation Based on a Plain
Browser"). Demo: https://elchinfarhad.github.io/Indoor-Navigation/*
