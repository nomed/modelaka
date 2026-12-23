// UI strings for the Explorer and the website's live sample. Catalog data is never translated:
// rationales, summaries and task definitions stay as published, in English.
const en={
  loading:'Loading catalog…',currentData:'Current data',sourceLabel:'Catalog source',downloadRelease:'Download a release',openFile:'Open JSON file',
  noscript:'Enable JavaScript to explore the catalog, or download the JSON directly from GitHub Releases.',
  counts:'Catalog counts',views:'Explorer views',discovery:'Model discovery',inventory:'Agent inventory',
  findTitle:'Find candidates for a task',task:'Task',complexity:'Complexity',priority:'Priority',
  unranked:'Evidence-linked recommendations, not rankings. No account eligibility or cost comparison is performed.',
  inspectTitle:'Inspect native selectors',agent:'Agent',version:'Version',identity:'Identity',search:'Search',searchHint:'Selector or model ID',
  allKinds:'All kinds',allVersions:'All versions',allAgents:'All agents',unscoped:'Unscoped',prerelease:' (prerelease)',
  pages:'Inventory pages',previous:'Previous',next:'Next',page:(n,total)=>'Page '+n+' of '+total,
  source:n=>'Source '+n,reviewed:'reviewed',verified:'Verified',effort:'Suggested reasoning effort: ',
  candidates:n=>n+' candidate'+(n===1?'':'s')+' · alphabetical order',
  noCandidates:'No recommendation is recorded for this combination. This does not establish unsuitability.',
  noBinding:'No active verified native binding in this catalog.',runtime:'Runtime availability is not checked.',
  importedClaims:'Verification claims are declared by the imported file, not authenticated here. Runtime availability is not checked.',
  entries:(n,exact)=>n+' entries · '+exact+' verified exact',showing:(from,to)=>' · showing '+from+'–'+to,
  noEntries:'No entries match these filters.',
  latest:(v,day)=>'Latest stable: '+v+' · checked '+day,coverage:(state,n)=>'Stable coverage: '+state+' · verified '+n+' · completeness unknown',
  status:'status: ',canonical:'Canonical identity: ',unresolved:'unresolved',observedLabel:'Observed: ',verifiedLabel:'Verified: ',notRecorded:'not recorded',notEstablished:'not established',
  localImport:'Local import · ',release:'Release ',preview:'Development preview',bundled:'bundled api.json',
  commit:c=>'Declared source commit: '+c+' · file digest not checked in browser',unversioned:'Unversioned preview; not a pinned production release.',
  importedIdentity:' · Identity and evidence claims in this file are not authenticated.',
  metrics:['Agents','Selectors','Verified exact','Guided models'],
  loadError:'Unable to load catalog: ',keepsPrevious:'The previous catalog is still displayed.',openValid:'Open a valid api.json file or use the download link.',tooLarge:'File exceeds the 20 MB limit',
  openInExplorer:'Open in Explorer',
  tasks:{},
  values:{}
};
const it={
  loading:'Caricamento del catalogo…',currentData:'Dati correnti',sourceLabel:'Origine del catalogo',downloadRelease:'Scarica una release',openFile:'Apri un file JSON',
  noscript:'Attiva JavaScript per esplorare il catalogo oppure scarica il JSON direttamente dalle release su GitHub.',
  counts:'Numeri del catalogo',views:'Viste dell\'Explorer',discovery:'Ricerca dei modelli',inventory:'Inventario degli agenti',
  findTitle:'Trova candidati per un\'attività',task:'Attività',complexity:'Complessità',priority:'Priorità',
  unranked:'Indicazioni collegate alle fonti, non classifiche. Non vengono confrontati i costi né verificato l\'accesso dell\'account.',
  inspectTitle:'Consulta i selettori nativi',agent:'Agente',version:'Versione',identity:'Identità',search:'Cerca',searchHint:'Selettore o ID del modello',
  allKinds:'Tutti i tipi',allVersions:'Tutte le versioni',allAgents:'Tutti gli agenti',unscoped:'Senza versione',prerelease:' (prerelease)',
  pages:'Pagine dell\'inventario',previous:'Precedente',next:'Successiva',page:(n,total)=>'Pagina '+n+' di '+total,
  source:n=>'Fonte '+n,reviewed:'revisione',verified:'Verificata',effort:'Livello di ragionamento suggerito: ',
  candidates:n=>n+(n===1?' candidato':' candidati')+' · ordine alfabetico',
  noCandidates:'Il catalogo non contiene indicazioni per questa combinazione. Non significa che i modelli siano inadatti.',
  noBinding:'Nessuna corrispondenza nativa attiva e verificata in questo catalogo.',runtime:'La disponibilità effettiva non viene controllata.',
  importedClaims:'Le verifiche sono dichiarate dal file importato e non vengono autenticate qui. La disponibilità effettiva non viene controllata.',
  entries:(n,exact)=>n+(n===1?' voce':' voci')+' · '+exact+(exact===1?' esatta verificata':' esatte verificate'),showing:(from,to)=>' · da '+from+' a '+to,
  noEntries:'Nessuna voce corrisponde a questi filtri.',
  latest:(v,day)=>'Ultima versione stabile: '+v+' · controllata '+day,coverage:(state,n)=>'Copertura della versione stabile: '+state+' · verificate '+n+' · completezza non determinata',
  status:'stato: ',canonical:'Identità canonica: ',unresolved:'non determinata',observedLabel:'Osservato: ',verifiedLabel:'Verificato: ',notRecorded:'non registrato',notEstablished:'non stabilito',
  localImport:'File locale · ',release:'Release ',preview:'Anteprima di sviluppo',bundled:'api.json incluso nel sito',
  commit:c=>'Commit sorgente dichiarato: '+c+' · impronta del file non controllata nel browser',unversioned:'Anteprima senza versione: non è una release pubblicata.',
  importedIdentity:' · Le identità e le evidenze dichiarate in questo file non sono autenticate.',
  metrics:['Agenti','Selettori','Esatti verificati','Modelli con indicazioni'],
  loadError:'Impossibile caricare il catalogo: ',keepsPrevious:'Il catalogo precedente è ancora visualizzato.',openValid:'Apri un file api.json valido o usa il link per scaricarlo.',tooLarge:'Il file supera il limite di 20 MB',
  openInExplorer:'Apri nell\'Explorer',
  tasks:{'agentic-workflow':'flusso di lavoro agentico',architecture:'architettura',classification:'classificazione','code-migration':'migrazione del codice','code-review':'revisione del codice','computer-use':'uso del computer','data-analysis':'analisi dei dati','data-extraction':'estrazione di dati',debugging:'debugging',documentation:'documentazione','feature-implementation':'sviluppo di una funzionalità','issue-triage':'triage delle segnalazioni',refactoring:'refactoring','routine-automation':'automazione di routine','small-edit':'piccola modifica',subagent:'attività delegata a un subagente',summarization:'sintesi',testing:'testing','visual-analysis':'analisi visiva'},
  values:{bounded:'circoscritta',standard:'standard',complex:'complessa',quality:'qualità',balanced:'bilanciata',efficiency:'efficienza',exact:'esatto',alias:'alias',unknown:'non determinato',active:'attivo',deprecated:'deprecato',removed:'rimosso',missing:'assente',partial:'parziale','vendor-guidance':'indicazioni del produttore','provider-documentation':'documentazione del provider','acp-catalog':'catalogo ACP','cli-catalog':'catalogo CLI','acp-probe-native-record':'prova ACP con registrazione nativa'}
};
export const strings={en,it};
export const stringsFor=lang=>strings[String(lang??'').toLowerCase().split('-')[0]]??en;
// A task or value added to the catalog later still gets a readable label: its own identifier.
export const taskLabel=(t,id)=>Object.hasOwn(t.tasks,id)?t.tasks[id]:id.replaceAll('-',' ');
export const valueLabel=(t,id)=>Object.hasOwn(t.values,id)?t.values[id]:String(id);
