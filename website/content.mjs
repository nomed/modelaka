export const content = {
  "en": {
    "ui": {
      "nav": "Product navigation",
      "skip": "Skip to content",
      "language": "Language",
      "resources": "Resources",
      "preview": "Open source · MIT",
      "release": "Published catalog",
      "example": "Illustrative example",
      "read": "Read the technical details",
      "footer": "Open-source catalog · MIT",
      "book": "Source documentation (Book pending)",
      "atlas": "Release evidence (Atlas pending)",
      "explorer": "Catalog Explorer (v0.3.0)",
      "github": "GitHub",
      "releases": "Releases",
      "limits": "Product boundaries",
      "sampleTitle": "What models can you consider for testing?",
      "sampleIntro": "A real, read-only example drawn from the catalog source of release v0.3.0. All matching candidates are shown in alphabetical order, not ranked.",
      "sampleQuery": "Software testing · standard complexity · balanced priority",
      "sampleEvidence": "Vendor guidance · reviewed",
      "sampleBindings": "Active verified agent bindings",
      "sampleNoBindings": "None in this release. A candidate is not an executable choice.",
      "sampleSource": "Evidence source",
      "sampleOriginal": "Original catalog rationale (English)",
      "sampleCatalog": "Inspect pinned catalog source",
      "sampleMethod": "How selection works",
      "sampleDownload": "Download release",
      "menu": "Explore Modelaka",
      "sourceDate": "Review date"
    },
    "pages": [
      {
        "route": "",
        "name": "Home",
        "eyebrow": "Model identity and intelligence",
        "title": "Find AI models for your work. Understand the agents behind them.",
        "intro": "Modelaka is an open catalog that helps you find model candidates for a task, inspect the selectors offered by AI agents, and understand the evidence linking the two.",
        "action": [
          "model-intelligence",
          "Explore model selection"
        ],
        "sections": [
          [
            "Choose a model for a task",
            "Start with the type of work, its complexity and your priority. Modelaka provides sourced candidate guidance, then separates it from verified agent bindings."
          ],
          [
            "One model, many labels",
            "The same underlying model may appear under different names in different agents. A familiar name is not proof of identity. An alias can move, and a selector may include execution options."
          ],
          [
            "Know what the evidence supports",
            "Inspect sources, versions and verification status before relying on a correspondence. An unresolved identity stays unresolved. Account access is checked separately."
          ],
          [
            "Who uses it",
            "Agent operators can investigate selectors; engineering leads can assess candidate guidance; integration developers can consume a pinned catalog; contributors can improve public evidence."
          ]
        ],
        "flow": {
          "title": "From the work you need to do to an informed choice",
          "steps": [
            [
              "Describe the task",
              "Start with the task, complexity and your priority."
            ],
            [
              "Explore candidates",
              "Review sourced model guidance; results are not rankings."
            ],
            [
              "Inspect agent evidence",
              "Check the exact selector and version. Verified identity and account access are separate."
            ]
          ]
        },
        "note": "Release v0.3.0 provides candidate guidance and selector inventory. It contains no exact verified mappings. Modelaka does not execute models, route requests or check your subscription. Its source also includes the offline selection audit.",
        "links": [
          [
            "Model intelligence",
            "model-intelligence"
          ],
          [
            "Agent coverage",
            "agent-coverage"
          ],
          [
            "Evidence and trust",
            "evidence"
          ]
        ],
        "secondary": [
          "model-identity",
          "Understand model identity"
        ]
      },
      {
        "route": "model-identity",
        "name": "Model Identity",
        "eyebrow": "Identity",
        "title": "Understand which model an agent selector refers to",
        "intro": "A model and the name an agent uses to select it are different things. Modelaka records the selector exactly as exposed, the relevant version, and what the evidence establishes.",
        "action": [
          "evidence",
          "See how identities are verified"
        ],
        "sections": [
          [
            "The model",
            "The canonical model identifier comes from models.dev. It identifies the model itself, not a provider offering or the user's subscription."
          ],
          [
            "The selector",
            "A native selector is specific to an agent or harness, its execution surface, and version. Preserve its spelling and any decorations; never infer identity by stripping a suffix."
          ],
          [
            "Three identity states",
            "An exact mapping requires evidence linking the selector to a canonical model for one version. A moving alias is never exact. An unknown entry means the identity is not established."
          ],
          [
            "Why the version matters",
            "A later agent release may expose a changed catalog. An observation or verification from one version cannot be automatically applied to another."
          ]
        ],
        "example": {
          "title": "Two labels are not necessarily two models",
          "body": "Suppose Agent A offers «model-x» and Agent B offers «fast-x». These fictional labels could refer to the same model, different models or moving aliases. Without version-specific evidence, the relationship remains unknown."
        },
        "note": "An observed selector does not establish identity, and a verified identity does not establish access to a model.",
        "links": [
          [
            "Identity contract",
            "@design"
          ],
          [
            "Published catalog",
            "@release"
          ]
        ]
      },
      {
        "route": "model-intelligence",
        "name": "Model Intelligence",
        "eyebrow": "Selection guidance",
        "title": "Find model candidates for your work",
        "intro": "Begin with the job, not the name of the model. Modelaka records sourced, dated guidance for task types, complexity and priorities.",
        "action": [
          "@api",
          "Download the catalog"
        ],
        "sections": [
          [
            "Describe the work",
            "Choose a task such as testing or feature implementation, then specify its complexity and whether your priority is quality, balance or efficiency."
          ],
          [
            "Inspect the rationale",
            "The catalog returns unranked candidates, with rationale, source and review date. Initial guidance is based on contributor interpretation of vendor documentation, not independent comparative measurement."
          ],
          [
            "Separate a candidate from an executable choice",
            "A recommended model may have no verified native binding. Even a verified binding requires an independent check of installed version, capabilities, account access, quota and local policy."
          ],
          [
            "Understand an empty result",
            "Missing guidance means the catalog does not know, not that a model is unsuitable. Modelaka does not generate universal scores or rank models."
          ]
        ],
        "flow": {
          "title": "A model-first discovery path",
          "steps": [
            [
              "Task",
              "Testing, standard complexity, balanced priority."
            ],
            [
              "Candidates",
              "Sourced guidance, if the catalog has a matching recommendation."
            ],
            [
              "Bindings",
              "Only separately verified active mappings qualify for further runtime checks."
            ]
          ]
        },
        "example": {
          "title": "Choose candidates for a test task",
          "body": "The example above is generated from the same model-first discovery function used by the Explorer. In the Catalog Explorer you can change the task, complexity and priority; review the rationale and date, then inspect any verified bindings."
        },
        "note": "v0.3.0 has task guidance but no exact mappings. Its source includes the offline selection audit, which is a repository script, not a published file.",
        "links": [
          [
            "Model intelligence documentation",
            "@intelligence"
          ],
          [
            "Open the Catalog Explorer (v0.3.0)",
            "@explorerLive"
          ],
          [
            "Explorer documentation",
            "@explorer"
          ],
          [
            "Selection audit (source only)",
            "@audit"
          ]
        ]
      },
      {
        "route": "agent-coverage",
        "name": "Agent Coverage",
        "eyebrow": "Catalog coverage",
        "title": "Understand what the catalog knows about each agent",
        "intro": "Modelaka inventories native selectors for AI agents and assistants, including Codex CLI, Claude Code, Copilot CLI and ChatGPT product surfaces. Coverage is tied to evidence, not assumed from the name of a product.",
        "action": [
          "@release",
          "Inspect the published release"
        ],
        "sections": [
          [
            "Inspect the execution surface",
            "Different command-line tools, adapters and product surfaces can expose different selector contracts. Modelaka keeps their identities separate."
          ],
          [
            "Read the version and date",
            "Stable releases, prereleases and rolling product labels are not interchangeable. The catalog records version scope when evidence supports it and leaves it unknown otherwise."
          ],
          [
            "Understand coverage",
            "A partial inventory means there is some evidence for a version, not complete coverage. An empty inventory does not establish that an agent offers no models."
          ],
          [
            "Use a reproducible snapshot",
            "Published releases contain the catalog and its provenance. Development data may include more recent work, but is not a reviewed release artifact."
          ]
        ],
        "note": "The v0.3.0 release notes report ten harnesses and 321 entries, with zero exact mappings. These figures describe that release, not today's live availability or account entitlement.",
        "links": [
          [
            "Release monitoring",
            "@monitor"
          ],
          [
            "Data sources",
            "@data"
          ],
          [
            "Open the Catalog Explorer (v0.3.0)",
            "@explorerLive"
          ],
          [
            "Explorer documentation",
            "@explorer"
          ]
        ]
      },
      {
        "route": "evidence",
        "name": "Evidence & Trust",
        "eyebrow": "Evidence and trust",
        "title": "Know what a model mapping actually proves",
        "intro": "Modelaka makes uncertainty explicit. Seeing a selector, verifying its underlying identity and having access to execute it are three independent facts.",
        "action": [
          "@verification",
          "Read the verification contract"
        ],
        "sections": [
          [
            "Observation",
            "A documented or versioned discovery can record a selector. Its presence does not establish the underlying model or account access."
          ],
          [
            "Verification",
            "An exact identity needs official version-specific documentation or an explicitly approved isolated probe with a native record that establishes the correspondence. A model's self-report is not enough."
          ],
          [
            "Entitlement",
            "Authentication, subscription access, quotas and local policy must be checked by the consumer at runtime. Modelaka does not inspect your account."
          ],
          [
            "Preserve provenance",
            "Sources, evidence dates, exact versions and immutable artifacts make a claim reviewable. Never promote an alias or an unresolved candidate through a guess."
          ]
        ],
        "flow": {
          "title": "Independent questions, not a progression of entitlement",
          "steps": [
            [
              "Observed",
              "Was the selector seen?"
            ],
            [
              "Verified",
              "Is its model identity established?"
            ],
            [
              "Entitled",
              "Can this account run it? External check."
            ]
          ]
        },
        "note": "No paid probes, private logs, account data or automatic identity promotion are part of the website or catalog browsing experience.",
        "links": [
          [
            "Public evidence",
            "@evidence"
          ],
          [
            "Maintainer policy",
            "@maintainer"
          ],
          [
            "Release manifest and checksums",
            "@release"
          ]
        ]
      },
      {
        "route": "integration",
        "name": "Integration",
        "eyebrow": "Integration",
        "title": "Use the catalog in your application",
        "intro": "Modelaka publishes a static JSON catalog. You can consume a reviewed version without an API key, SDK or running Modelaka server.",
        "action": [
          "@consumer",
          "Read the consumer contract"
        ],
        "sections": [
          [
            "Pin the inputs",
            "Download the catalog, manifest, checksums and separate models.dev snapshot from a specific release. Verify digests and retain the source commit."
          ],
          [
            "Join identities deliberately",
            "Use the canonical model ID to join the two pinned catalogs. A provider offering is a different object from a model identity. Resolve missing matches as unknown."
          ],
          [
            "Check runtime independently",
            "Only an active, verified mapping for the exact harness version is a candidate for execution checks. The application still owns entitlement, quota, capabilities and policy."
          ],
          [
            "Keep costs and execution outside the catalog",
            "models.dev owns provider metadata. Modelaka owns selector identity and task guidance. A consumer such as Two or an AI Harness can use these inputs with its own economics and runtime policy; this is a proposed relationship, not a claim of a deployed integration."
          ]
        ],
        "flow": {
          "title": "Conceptual data flow",
          "steps": [
            [
              "models.dev",
              "Provider metadata and canonical model identities."
            ],
            [
              "Modelaka",
              "Versioned selectors, evidence and task guidance."
            ],
            [
              "Consumer",
              "Owns runtime access, budget, selection policy and execution."
            ]
          ]
        },
        "note": "The published release is a versioned artifact, not a live service. Do not equate provider API prices with agent subscription costs.",
        "links": [
          [
            "Download v0.3.0 catalog",
            "@api"
          ],
          [
            "Release artifacts",
            "@release"
          ],
          [
            "Architecture",
            "@design"
          ]
        ]
      },
      {
        "route": "open-source",
        "name": "Open Source",
        "eyebrow": "Open source",
        "title": "Understand how Modelaka is maintained",
        "intro": "Modelaka is an MIT-licensed open-source project and a companion to models.dev. Its catalog can be inspected, downloaded and improved through reviewed contributions.",
        "action": [
          "@contribute",
          "Read the contribution guide"
        ],
        "sections": [
          [
            "One owner for each fact",
            "models.dev owns upstream model and provider metadata. Modelaka adds harness-specific selectors, evidence and original selection guidance. Upstream corrections belong upstream."
          ],
          [
            "Contribute evidence, not guesses",
            "Provide public, version-specific sources; distinguish observed from verified; keep unknown entries unknown until the required evidence exists."
          ],
          [
            "Review before release",
            "Changes go through pull requests and validation. Reviewed releases retain version, provenance and checksums; do not overwrite a published release."
          ],
          [
            "Use the public artifacts",
            "Download the release or inspect the repository. Development work and released data are separate; the Catalog Explorer has a release-only build contract."
          ]
        ],
        "note": "Product Book and Atlas remain separate publication work; the source documentation and release evidence are available now.",
        "links": [
          [
            "Repository",
            "@repo"
          ],
          [
            "MIT license",
            "@license"
          ],
          [
            "Maintainer runbook",
            "@runbook"
          ],
          [
            "Releases",
            "@release"
          ]
        ]
      }
    ]
  },
  "it": {
    "ui": {
      "nav": "Navigazione del prodotto",
      "skip": "Vai al contenuto",
      "language": "Lingua",
      "resources": "Risorse",
      "preview": "Open source · MIT",
      "release": "Catalogo pubblicato",
      "example": "Esempio illustrativo",
      "read": "Approfondisci i dettagli tecnici",
      "footer": "Catalogo open source · MIT",
      "book": "Documentazione sorgente (Book in preparazione)",
      "atlas": "Evidenze di release (Atlas in preparazione)",
      "explorer": "Catalog Explorer (v0.3.0)",
      "github": "GitHub",
      "releases": "Release",
      "limits": "Confini del prodotto",
      "sampleTitle": "Quali modelli puoi considerare per il testing?",
      "sampleIntro": "Un esempio reale, in sola lettura, ricavato dal sorgente del catalogo della release v0.3.0. Tutti i candidati pertinenti sono in ordine alfabetico, non in classifica.",
      "sampleQuery": "Testing software · complessità standard · priorità bilanciata",
      "sampleEvidence": "Indicazioni dei produttori · revisione",
      "sampleBindings": "Corrispondenze attive e verificate con gli agenti",
      "sampleNoBindings": "Nessuna in questa release. Un candidato non è una scelta eseguibile.",
      "sampleSource": "Fonte delle indicazioni",
      "sampleOriginal": "Motivazione originale del catalogo (inglese)",
      "sampleCatalog": "Consulta il sorgente versionato del catalogo",
      "sampleMethod": "Come funziona la selezione",
      "sampleDownload": "Scarica la release",
      "menu": "Esplora Modelaka",
      "sourceDate": "Data di revisione"
    },
    "pages": [
      {
        "route": "",
        "name": "Home",
        "eyebrow": "Identità e informazioni sui modelli",
        "title": "Individua i modelli AI per il tuo lavoro. Comprendi attraverso quali agenti utilizzarli.",
        "intro": "Modelaka è un catalogo aperto che ti aiuta a individuare modelli candidati per un'attività, consultare i selettori degli agenti AI e comprendere le evidenze che li collegano.",
        "action": [
          "model-intelligence",
          "Esplora la scelta dei modelli"
        ],
        "sections": [
          [
            "Scegli un modello per un'attività",
            "Parti dal tipo di lavoro, dalla complessità e dalla priorità. Modelaka propone indicazioni documentate sui candidati e le distingue dalle corrispondenze verificate con gli agenti."
          ],
          [
            "Un modello, molti nomi",
            "Lo stesso modello sottostante può apparire con nomi diversi in agenti differenti. Un nome familiare non dimostra l'identità. Un alias può cambiare destinazione e un selettore può includere opzioni di esecuzione."
          ],
          [
            "Comprendi cosa dimostrano le evidenze",
            "Consulta fonti, versioni e stato di verifica prima di utilizzare una corrispondenza. Un'identità non determinata rimane tale. L'accesso dell'account viene verificato separatamente."
          ],
          [
            "A chi serve",
            "Chi usa agenti può approfondire i selettori; chi coordina lo sviluppo può valutare i candidati; chi integra applicazioni può utilizzare un catalogo versionato; chi contribuisce può migliorare le evidenze pubbliche."
          ]
        ],
        "flow": {
          "title": "Dal lavoro da svolgere a una scelta informata",
          "steps": [
            [
              "Descrivi l'attività",
              "Parti dal lavoro, dalla complessità e dalla priorità."
            ],
            [
              "Esplora i candidati",
              "Leggi le indicazioni documentate; non sono classifiche."
            ],
            [
              "Consulta le evidenze degli agenti",
              "Controlla selettore e versione. Identità verificata e accesso dell'account sono distinti."
            ]
          ]
        },
        "note": "La release v0.3.0 contiene indicazioni di scelta e un inventario dei selettori, ma non ancora corrispondenze esatte verificate. Modelaka non esegue modelli, non instrada richieste e non controlla il tuo abbonamento. Il suo sorgente include anche l'audit di selezione offline.",
        "links": [
          [
            "Indicazioni di scelta",
            "model-intelligence"
          ],
          [
            "Copertura degli agenti",
            "agent-coverage"
          ],
          [
            "Evidenze e affidabilità",
            "evidence"
          ]
        ],
        "secondary": [
          "model-identity",
          "Comprendi l'identità dei modelli"
        ]
      },
      {
        "route": "model-identity",
        "name": "Identità dei modelli",
        "eyebrow": "Identità",
        "title": "Comprendi a quale modello si riferisce il selettore di un agente",
        "intro": "Un modello e il nome che un agente usa per selezionarlo sono due cose diverse. Modelaka registra il selettore esatto, la versione pertinente e ciò che le evidenze dimostrano.",
        "action": [
          "evidence",
          "Scopri come si verificano le identità"
        ],
        "sections": [
          [
            "Il modello",
            "L'identificativo canonico proviene da models.dev. Identifica il modello stesso, non l'offerta di un provider né l'abbonamento dell'utente."
          ],
          [
            "Il selettore",
            "Un selettore nativo è specifico di un agente o harness, della sua superficie di esecuzione e della versione. Mantieni la grafia e le eventuali decorazioni: non dedurre l'identità rimuovendo un suffisso."
          ],
          [
            "Tre stati dell'identità",
            "Una corrispondenza esatta richiede evidenze che colleghino il selettore a un modello canonico per una versione. Un alias che cambia destinazione non è mai esatto. Non determinato significa che l'identità non è stabilita."
          ],
          [
            "Perché conta la versione",
            "Una nuova release dell'agente può esporre un catalogo diverso. Un'osservazione o una verifica relativa a una versione non si applica automaticamente a un'altra."
          ]
        ],
        "example": {
          "title": "Due nomi non significano necessariamente due modelli",
          "body": "Supponi che l'agente A esponga «model-x» e l'agente B «fast-x». Questi nomi inventati potrebbero riferirsi allo stesso modello, a modelli diversi o ad alias che cambiano destinazione. Senza evidenze specifiche per versione, la relazione resta non determinata."
        },
        "note": "Un selettore osservato non dimostra l'identità, e un'identità verificata non dimostra l'accesso al modello.",
        "links": [
          [
            "Contratto di identità",
            "@design"
          ],
          [
            "Catalogo pubblicato",
            "@release"
          ]
        ]
      },
      {
        "route": "model-intelligence",
        "name": "Scelta dei modelli",
        "eyebrow": "Indicazioni di scelta",
        "title": "Individua modelli candidati per il tuo lavoro",
        "intro": "Parti dal lavoro, non dal nome del modello. Modelaka registra indicazioni documentate e datate per tipi di attività, complessità e priorità.",
        "action": [
          "@api",
          "Scarica il catalogo"
        ],
        "sections": [
          [
            "Descrivi il lavoro",
            "Scegli un'attività, come il testing o lo sviluppo di una funzionalità, poi specifica la complessità e se privilegi qualità, equilibrio o efficienza."
          ],
          [
            "Leggi le motivazioni",
            "Il catalogo restituisce candidati senza classifica, con motivazione, fonte e data di revisione. Le indicazioni iniziali interpretano la documentazione dei vendor: non sono misurazioni comparative indipendenti."
          ],
          [
            "Distingui un candidato da una scelta eseguibile",
            "Un modello consigliato può non avere corrispondenze native verificate. Anche una corrispondenza verificata richiede controlli indipendenti di versione installata, capacità, accesso, quota e policy locale."
          ],
          [
            "Interpreta un risultato vuoto",
            "L'assenza di indicazioni significa che il catalogo non dispone di informazioni, non che il modello sia inadatto. Modelaka non assegna punteggi universali né classifiche."
          ]
        ],
        "flow": {
          "title": "Un percorso di ricerca che parte dal modello",
          "steps": [
            [
              "Attività",
              "Testing, complessità standard, priorità bilanciata."
            ],
            [
              "Candidati",
              "Indicazioni documentate, se il catalogo contiene raccomandazioni pertinenti."
            ],
            [
              "Corrispondenze",
              "Solo le corrispondenze attive e verificate passano ai successivi controlli di esecuzione."
            ]
          ]
        },
        "example": {
          "title": "Individua candidati per un'attività di test",
          "body": "L'esempio sopra è generato con la stessa funzione di ricerca usata dall'Explorer. Nel Catalog Explorer puoi cambiare attività, complessità e priorità; valuta motivazione, data e le eventuali corrispondenze verificate."
        },
        "note": "La v0.3.0 contiene indicazioni di scelta ma nessuna corrispondenza esatta. Il suo sorgente include l'audit di selezione offline, che è uno script del repository, non un file pubblicato.",
        "links": [
          [
            "Documentazione Model Intelligence",
            "@intelligence"
          ],
          [
            "Apri il Catalog Explorer (v0.3.0)",
            "@explorerLive"
          ],
          [
            "Documentazione Explorer",
            "@explorer"
          ],
          [
            "Audit di selezione (solo sorgente)",
            "@audit"
          ]
        ]
      },
      {
        "route": "agent-coverage",
        "name": "Copertura degli agenti",
        "eyebrow": "Copertura del catalogo",
        "title": "Comprendi cosa è censito per ogni agente",
        "intro": "Modelaka censisce i selettori nativi di agenti e assistenti AI, tra cui Codex CLI, Claude Code, Copilot CLI e le superfici di prodotto ChatGPT. La copertura dipende dalle evidenze, non dal nome del prodotto.",
        "action": [
          "@release",
          "Consulta la release pubblicata"
        ],
        "sections": [
          [
            "Identifica la superficie di esecuzione",
            "Strumenti a riga di comando, adapter e superfici di prodotto differenti possono esporre contratti di selezione diversi. Modelaka mantiene distinte le loro identità."
          ],
          [
            "Leggi versione e data",
            "Release stabili, prerelease e nomi di prodotto a evoluzione continua non sono intercambiabili. Il catalogo registra la versione quando le evidenze lo consentono e altrimenti la lascia non determinata."
          ],
          [
            "Interpreta la copertura",
            "Un inventario parziale significa che esistono alcune evidenze per una versione, non una copertura completa. Un inventario vuoto non dimostra che un agente non offra modelli."
          ],
          [
            "Usa uno snapshot riproducibile",
            "Le release pubblicate contengono il catalogo e la relativa provenienza. I dati in sviluppo possono includere lavoro più recente, ma non costituiscono una release revisionata."
          ]
        ],
        "note": "Le note della v0.3.0 riportano dieci harness e 321 voci, con zero corrispondenze esatte. Questi valori descrivono quella release, non la disponibilità attuale né l'abilitazione dell'account.",
        "links": [
          [
            "Monitoraggio delle release",
            "@monitor"
          ],
          [
            "Fonti dei dati",
            "@data"
          ],
          [
            "Apri il Catalog Explorer (v0.3.0)",
            "@explorerLive"
          ],
          [
            "Documentazione Explorer",
            "@explorer"
          ]
        ]
      },
      {
        "route": "evidence",
        "name": "Evidenze e affidabilità",
        "eyebrow": "Evidenze e affidabilità",
        "title": "Comprendi cosa dimostra realmente una corrispondenza",
        "intro": "Modelaka rende esplicita l'incertezza. Osservare un selettore, verificarne l'identità sottostante e avere accesso al modello sono tre fatti indipendenti.",
        "action": [
          "@verification",
          "Leggi il contratto di verifica"
        ],
        "sections": [
          [
            "Osservazione",
            "Una fonte documentale o una rilevazione con versione può registrare un selettore. La sua presenza non stabilisce il modello sottostante né l'accesso dell'account."
          ],
          [
            "Verifica",
            "Un'identità esatta richiede documentazione ufficiale specifica per versione oppure una prova isolata, esplicitamente approvata, con una registrazione nativa che stabilisca la corrispondenza. La dichiarazione del modello stesso non basta."
          ],
          [
            "Abilitazione dell'account",
            "Autenticazione, accesso tramite abbonamento, quote e policy locale devono essere controllati dal consumatore al momento dell'esecuzione. Modelaka non ispeziona il tuo account."
          ],
          [
            "Conserva la provenienza",
            "Fonti, date delle evidenze, versioni esatte e artefatti immutabili consentono di riesaminare una dichiarazione. Un alias o un candidato non determinato non devono essere promossi sulla base di supposizioni."
          ]
        ],
        "flow": {
          "title": "Domande indipendenti, non livelli di abilitazione",
          "steps": [
            [
              "Osservato",
              "Il selettore è stato rilevato?"
            ],
            [
              "Verificato",
              "L'identità del modello è stabilita?"
            ],
            [
              "Abilitato",
              "L'account può eseguirlo? Controllo esterno."
            ]
          ]
        },
        "note": "La navigazione del sito e del catalogo non comporta prove a pagamento, log privati, dati degli account o promozioni automatiche di identità.",
        "links": [
          [
            "Evidenze pubbliche",
            "@evidence"
          ],
          [
            "Policy di manutenzione",
            "@maintainer"
          ],
          [
            "Manifest e checksum della release",
            "@release"
          ]
        ]
      },
      {
        "route": "integration",
        "name": "Integrazione",
        "eyebrow": "Integrazione",
        "title": "Usa il catalogo nella tua applicazione",
        "intro": "Modelaka pubblica un catalogo JSON statico. Puoi utilizzare una versione revisionata senza chiavi API, SDK o un server Modelaka in esecuzione.",
        "action": [
          "@consumer",
          "Leggi il contratto per i consumatori"
        ],
        "sections": [
          [
            "Fissa le versioni degli input",
            "Scarica catalogo, manifest, checksum e snapshot separato di models.dev da una release specifica. Verifica le impronte e conserva il commit sorgente."
          ],
          [
            "Collega le identità esplicitamente",
            "Usa l'identificativo canonico per collegare i due cataloghi versionati. L'offerta di un provider è un oggetto diverso dall'identità del modello. Le corrispondenze mancanti restano non determinate."
          ],
          [
            "Controlla l'esecuzione separatamente",
            "Solo una corrispondenza attiva e verificata per la versione esatta dell'harness è candidata ai controlli di esecuzione. L'applicazione resta responsabile di accesso, quote, capacità e policy."
          ],
          [
            "Mantieni costi ed esecuzione fuori dal catalogo",
            "models.dev è responsabile dei metadati dei provider. Modelaka delle identità dei selettori e delle indicazioni di scelta. Un consumatore come Two o un AI Harness può utilizzare questi input con la propria policy economica e operativa: è una relazione proposta, non un'integrazione già pubblicata."
          ]
        ],
        "flow": {
          "title": "Flusso concettuale dei dati",
          "steps": [
            [
              "models.dev",
              "Metadati dei provider e identità canoniche dei modelli."
            ],
            [
              "Modelaka",
              "Selettori versionati, evidenze e indicazioni di scelta."
            ],
            [
              "Consumatore",
              "Gestisce accesso, budget, policy di selezione ed esecuzione."
            ]
          ]
        },
        "note": "La release pubblicata è un artefatto versionato, non un servizio live. I prezzi API dei provider non equivalgono ai costi degli abbonamenti agli agenti.",
        "links": [
          [
            "Scarica il catalogo v0.3.0",
            "@api"
          ],
          [
            "Artefatti di release",
            "@release"
          ],
          [
            "Architettura",
            "@design"
          ]
        ]
      },
      {
        "route": "open-source",
        "name": "Open Source",
        "eyebrow": "Open source",
        "title": "Comprendi come viene mantenuto Modelaka",
        "intro": "Modelaka è un progetto open source con licenza MIT, complementare a models.dev. Il catalogo può essere consultato, scaricato e migliorato attraverso contributi revisionati.",
        "action": [
          "@contribute",
          "Leggi la guida ai contributi"
        ],
        "sections": [
          [
            "Una responsabilità per ogni informazione",
            "models.dev è responsabile dei metadati a monte dei modelli e dei provider. Modelaka aggiunge selettori specifici degli harness, evidenze e indicazioni originali di scelta. Le correzioni a monte vanno proposte al progetto responsabile."
          ],
          [
            "Contribuisci con evidenze, non supposizioni",
            "Fornisci fonti pubbliche specifiche per versione; distingui osservazione e verifica; mantieni non determinate le identità prive delle evidenze richieste."
          ],
          [
            "Revisione prima della release",
            "Le modifiche passano attraverso pull request e validazione. Le release revisionate conservano versione, provenienza e checksum; non si sovrascrive una release pubblicata."
          ],
          [
            "Usa gli artefatti pubblici",
            "Scarica una release o consulta il repository. Il lavoro in sviluppo e i dati rilasciati restano distinti; il Catalog Explorer dispone di un contratto di build da release."
          ]
        ],
        "note": "Product Book e Atlas rimangono incrementi separati; la documentazione sorgente e le evidenze di release sono già consultabili.",
        "links": [
          [
            "Repository",
            "@repo"
          ],
          [
            "Licenza MIT",
            "@license"
          ],
          [
            "Guida operativa di manutenzione",
            "@runbook"
          ],
          [
            "Release",
            "@release"
          ]
        ]
      }
    ]
  }
};
export const external = {
  "repo": "https://github.com/nomed/modelaka",
  "release": "https://github.com/nomed/modelaka/releases/tag/v0.3.0",
  "api": "https://github.com/nomed/modelaka/releases/download/v0.3.0/api.json",
  "design": "https://github.com/nomed/modelaka/blob/c743f300c5782145f6729c531c4469ae24bcb546/docs/design.md",
  "verification": "https://github.com/nomed/modelaka/blob/c743f300c5782145f6729c531c4469ae24bcb546/docs/design.md#verification",
  "consumer": "https://github.com/nomed/modelaka/blob/c743f300c5782145f6729c531c4469ae24bcb546/docs/consumer-api.md",
  "intelligence": "https://github.com/nomed/modelaka/blob/c743f300c5782145f6729c531c4469ae24bcb546/docs/model-intelligence.md",
  "explorerLive": "https://nomed.github.io/modelaka/explorer/",
  "explorer": "https://github.com/nomed/modelaka/blob/c743f300c5782145f6729c531c4469ae24bcb546/docs/explorer.md",
  "monitor": "https://github.com/nomed/modelaka/blob/c743f300c5782145f6729c531c4469ae24bcb546/docs/release-monitoring.md",
  "audit": "https://github.com/nomed/modelaka/blob/c743f300c5782145f6729c531c4469ae24bcb546/docs/selection-audit.md",
  "data": "https://github.com/nomed/modelaka/tree/c743f300c5782145f6729c531c4469ae24bcb546/data",
  "evidence": "https://github.com/nomed/modelaka/tree/c743f300c5782145f6729c531c4469ae24bcb546/docs/evidence",
  "maintainer": "https://github.com/nomed/modelaka/blob/c743f300c5782145f6729c531c4469ae24bcb546/docs/maintainer-agent.md",
  "runbook": "https://github.com/nomed/modelaka/blob/c743f300c5782145f6729c531c4469ae24bcb546/docs/maintainer-runbook.md",
  "contribute": "https://github.com/nomed/modelaka/blob/c743f300c5782145f6729c531c4469ae24bcb546/CONTRIBUTING.md",
  "license": "https://github.com/nomed/modelaka/blob/c743f300c5782145f6729c531c4469ae24bcb546/LICENSE",
  "releaseSource": "https://github.com/nomed/modelaka/blob/c743f300c5782145f6729c531c4469ae24bcb546/api.json"
};
