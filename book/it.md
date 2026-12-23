# Modelaka — Product Book

[English](en.md) · [Perimetro e fonti](README.md) · [Sorgente Website](../website/) · [Release pubblicate](https://github.com/nomed/modelaka/releases)

Questo Book spiega il catalogo e il contratto di integrazione. Descrive il catalogo pubblicato e distingue esplicitamente il lavoro presente solo nel repository. Non certifica la disponibilità per alcun account.

## Indice

1. [Architettura e responsabilità](#architecture)
2. [Identità dei modelli e selettori degli agenti](#identity)
3. [Indicazioni di scelta dei modelli](#intelligence)
4. [Utilizzare il catalogo](#integration)
5. [Evidenze, versioni e release](#trust)
6. [Manutenzione e contributi](#maintenance)
7. [Confini ed evoluzione](#boundaries)

<a id="architecture"></a>
## 01 — Architettura e responsabilità

Quando più agenti AI espongono selettori diversi, conoscere il catalogo dei modelli del provider non basta. Modelaka aggiunge il livello degli agenti: quale selettore letterale è documentato o osservato, per quale versione e se le evidenze identificano un modello canonico. Fornisce inoltre indicazioni di scelta documentate, indipendenti dai selettori e indicizzate per modello canonico.

Tre livelli hanno responsabilità distinte:

| Livello | Responsabilità | Non dimostra |
| --- | --- | --- |
| models.dev | Identificativi canonici, offerte e metadati dei provider | Identità dei selettori o accesso dell'account |
| Modelaka | Selettori nativi, versioni, evidenze, indicazioni di scelta | Abilitazione, costi degli agenti, instradamento |
| Applicazione consumatrice / harness | Agente installato, opzioni supportate, autorizzazioni, quote, budget e policy | Nuove corrispondenze senza evidenze |

L'applicazione collega due cataloghi versionati tramite l'identificativo canonico letterale (lab/model). Un'offerta del provider non è un harness né un modello canonico. Two o un AI Harness potrebbero utilizzare il catalogo insieme alle proprie informazioni economiche e policy di esecuzione; non si afferma che esista un'integrazione già pubblicata.

**Riferimenti:** [Decisione architetturale](../docs/design.md#decision-companion-to-modelsdev), [contratto per l'integrazione](../docs/consumer-api.md).

<a id="identity"></a>
## 02 — Identità dei modelli e selettori degli agenti

Un harness è una specifica superficie di esecuzione, per esempio una CLI o un adapter. I selettori sono valori opachi, sensibili a maiuscole e minuscole. Non rimuovere suffissi, interpretare decorazioni o equiparare nomi simili. Lo stesso selettore nativo può avere voci diverse per versioni esatte differenti.

| Tipo di identità | Significato | ID canonico |
| --- | --- | --- |
| exact | Evidenze specifiche per versione stabiliscono un'identità fissa | Presente |
| alias | Selettore la cui destinazione può cambiare | null |
| unknown | Le evidenze non stabiliscono identità esatta o classificazione come alias | null |

Lo stato del ciclo di vita (active, deprecated, removed, unknown) è indipendente dal tipo di identità. Il perimetro di versione è una sola versione esatta; un candidato non esatto senza versione ha stato unknown. Non estendere la verifica a versioni successive.

**Osservazione, verifica e abilitazione sono fatti indipendenti.** L'osservazione registra una rilevazione effettiva associata a una versione; la verifica stabilisce l'identità secondo il contratto delle evidenze; l'abilitazione richiede un controllo durante l'esecuzione, esterno a Modelaka.

Esempio illustrativo: due agenti immaginari espongono `model-x` e `fast-x`. La somiglianza dei nomi non stabilisce la corrispondenza. Un elenco documentato non è necessariamente una rilevazione effettiva; nessuno dei due dimostra da solo l'identità. Registra unknown quando le evidenze sono incomplete.

**Riferimenti:** [Contratto dati e verifica](../docs/design.md#data-contract), [inventari degli agenti](../data/), [evidenze pubbliche](../docs/evidence/).

<a id="intelligence"></a>
## 03 — Indicazioni di scelta dei modelli

Parti da un tipo di attività esplicito, dalla complessità (bounded, standard, complex) e dalla priorità (quality, balanced, efficiency). La priorità è un contesto editoriale di scelta, non un punteggio economico o prestazionale. La tassonomia delle attività risiede nel catalogo.

Esegui una ricerca locale da una revisione sorgente verificata:

```sh
node scripts/find-models.mjs testing standard balanced
```

La ricerca restituisce gli identificativi canonici pertinenti, motivazioni, metodo delle evidenze, fonti e data di revisione, oltre alle corrispondenze esatte attive qualificate separatamente. I risultati sono in ordine alfabetico, non in classifica. L'applicazione può considerare i candidati, ma può passare ai controlli di esecuzione solo partendo da una corrispondenza verificata idonea. Nessun risultato significa informazione non disponibile, non modello inadatto; l'assenza di corrispondenze non invalida le indicazioni di scelta.

Il [Website](../website/) parte dalla stessa attività sul catalogo pubblicato, con complessità e priorità su Tutte, e il [Catalog Explorer](../explorer/) esegue qualsiasi ricerca. Se nulla soddisfa tutti i filtri, entrambi mostrano le indicazioni per la stessa attività e lo segnalano; il comando non allarga mai una ricerca. Entrambi mostrano motivazioni, fonti e corrispondenze verificate di ogni candidato. Le motivazioni sono interpretazioni dei contributori delle indicazioni dei produttori, non risultati comparativi misurati indipendentemente.

L'[audit di selezione](../docs/selection-audit.md), uno script del repository e non un dato pubblicato, suddivide le ricerche nel catalogo, alla revisione indicata, tra quelle senza indicazioni, con sole indicazioni e con corrispondenze verificate. Le somiglianze testuali dei selettori sono spunti da verificare, mai basi per l'instradamento. Gli esempi shadow del repository non sono un motore decisionale di produzione.

**Riferimenti:** [Model Intelligence](../docs/model-intelligence.md), [indicazioni di scelta](../guidance.json), [funzione di ricerca](../scripts/discover.mjs).

<a id="integration"></a>
## 04 — Utilizzare il catalogo

Questo capitolo mostra come ottenere uno snapshot verificabile del catalogo, leggerlo da un'applicazione ed esplorarlo.

### Tutorial: ottenere uno snapshot riproducibile

1. Scegli una [release pubblicata](https://github.com/nomed/modelaka/releases) e fissane il tag. Scarica in un'unica cartella tutti i suoi file: comprendono api.json, il manifest, SHA256SUMS, l'archivio dei sorgenti e lo snapshot separato di models.dev con licenza.
2. Verifica le impronte con `sha256sum --strict -c SHA256SUMS` in un ambiente compatibile; conserva tag, commit sorgente, impronte e provenienza upstream. Non sostituire implicitamente la release con l'anteprima del repository.
3. Leggi schemaVersion, version e sourceCommit. Lo schema versione 1 raggruppa le voci in agents, definisce taskTypes e indicizza modelGuidance per identificativo canonico.
4. Collega l'identità del modello all'oggetto models dello snapshot upstream, non alla chiave di un'offerta del provider. Per la scelta per attività, usa il risultato documentato della ricerca.
5. Prima dell'esecuzione verifica una corrispondenza esatta, attiva e verificata per harness e versione installati, poi controlla opzioni effettivamente supportate, accesso, quote e policy locale. L'assenza di corrispondenze significa che manca un percorso documentato, non che si debba indovinare.

Il file api.json nel repository ha version e sourceCommit null: è un'anteprima. Gli artefatti pubblicati riportano l'identità della release; i percorsi relativi delle evidenze differiscono tra anteprima e release. La versione dichiarata dal file non ne dimostra l'autenticità.

### Come esplorare il catalogo

Il [Catalog Explorer](../explorer/) è un'interfaccia statica con ricerca dei modelli e inventario degli agenti, pubblicata come pagina del Website da una release fissata. Per usarne una copia propria, servi la radice del repository per lo sviluppo, oppure costruisci il sito con una release verificata tramite impronte secondo la [guida Explorer](../docs/explorer.md). L'anteprima del repository non è una versione fissata per produzione. Le importazioni locali rimangono nel browser e sono dichiarate non autenticate; verifica le impronte separatamente.

**Riferimenti:** [Schema ed esempi di codice](../docs/consumer-api.md#schema-version-1), [tutorial di integrazione](../docs/consumer-api.md#example-model-first-selection), [contratto di build Explorer](../docs/explorer.md#release-only-deployment).

<a id="trust"></a>
## 05 — Evidenze, versioni e release

Una corrispondenza esatta richiede documentazione ufficiale specifica per versione o una prova isolata, approvata esplicitamente, con una registrazione nativa che stabilisca la corrispondenza. Una dichiarazione del modello stesso o un nome familiare non bastano. Conserva fonti, date, perimetro di versione ed evidenze di revisione. Le evidenze pubbliche devono essere bonificate e non contenere credenziali o dati privati.

Lo scanner di release in sola lettura registra tag stabili ufficiali dei pacchetti e canali prerelease. Una versione non è un inventario di modelli. Ogni versione richiede una revisione delle evidenze; un report fallito significa informazione non disponibile e l'ultimo snapshot riuscito deve essere indicato come non aggiornato. I nomi di prodotto a evoluzione continua non sono versioni esatte di pacchetto.

Il catalogo pubblicato e lo snapshot upstream sono artefatti immutabili. Una nuova revisione produce una nuova release, non la sostituzione di byte già pubblicati. Il validatore online controlla l'attualità degli identificativi canonici upstream, non identità o abilitazione.

Valori come il numero di agenti, di voci di selettori e di corrispondenze esatte appartengono a una singola release. Le note di release e il [Website](../website/) li riportano per il catalogo pubblicato; non descrivono mai la copertura live.

**Riferimenti:** [Verifica](../docs/design.md#verification), [monitoraggio release](../docs/release-monitoring.md), [artefatti pubblicati](https://github.com/nomed/modelaka/releases).

<a id="maintenance"></a>
## 06 — Manutenzione e contributi

Il motore di manutenzione in sola lettura usa osservazioni e avvisi dei produttori bonificati, più due snapshot upstream. Produce proposte di differenze da sottoporre a revisione umana; non invia prompt agli agenti, modifica file, crea PR o integra codice. Il runner esterno può eseguire i controlli nativi di release senza GitHub Actions.

Per contribuire, crea un branch, conserva selettore letterale e versione, cita evidenze ammissibili, esegui validatori e test, quindi apri una PR revisionabile. Mantieni unknown per le voci incerte. Proponi a monte le correzioni dei metadati dei provider e dei modelli, senza sovrascriverli implicitamente qui.

```sh
node --test test/*.test.mjs
node scripts/validate.mjs
node scripts/validate.mjs --online
node scripts/build-api.mjs --check
```

La specifica del maintainer descrive un processo schedulato proposto. Raccolta esterna, pubblicazione automatizzata di PR e schedulazione periodica non sono dichiarate attive. Il Book non autorizza prove a pagamento: serve un'approvazione separata, circoscritta e documentata.

**Riferimenti:** [Guida ai contributi](../CONTRIBUTING.md), [policy di manutenzione](../docs/maintainer-agent.md), [guida operativa](../docs/maintainer-runbook.md), [runner esterno](../docs/external-runner.md).

<a id="boundaries"></a>
## 07 — Confini ed evoluzione

Modelaka è un catalogo e una fonte di indicazioni di scelta, non un servizio di inferenza, un motore di instradamento, un collettore di telemetria, un sistema di verifica delle abilitazioni o una soluzione FinOps. I prezzi API dei provider non determinano i costi degli abbonamenti agli agenti. Le applicazioni gestiscono la policy operativa e valutano separatamente se un candidato è eseguibile.

Le possibili evoluzioni indicate nel progetto comprendono l'ampliamento delle indicazioni per attività e un registro separato delle valutazioni indipendenti con configurazioni comparabili. Sono direzioni, non dichiarazioni di disponibilità. Evita punteggi universali, estrapolazioni implicite e confronto tra benchmark incompatibili.

Usa il [Website](../website/) per conoscere il prodotto, questo Book per concetti e integrazione e il [Catalog Explorer](../explorer/) per lavorare con il catalogo reale. Un futuro Atlas ne riporterà la maturità tramite evidenze; nel frattempo consulta le [release pubblicate](https://github.com/nomed/modelaka/releases) e la documentazione sorgente.

**Riferimenti:** [Evoluzione Model Intelligence](../docs/model-intelligence.md#next-increments), [audit di selezione](../docs/selection-audit.md).
