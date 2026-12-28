'use strict';
/* ---------- Konstanten ---------- */
const STATUS={geplant:'Geplant',pruefung:'In Prüfung',offen:'Offen',erledigt:'Erledigt'};
const STATUS_ORDER=['geplant','pruefung','offen','erledigt'];
const TYPES=['Drehflügeltür 1-flg.','Drehflügeltür 2-flg.','Rohrrahmentür','Schiebetür','Pendeltür','Tor'];
const FIRE=['ohne','T30','T30-RS','T60','T90','T90-RS','RS'];
const PRIOS=['Dringend','Hoch','Normal','Niedrig'];
const PHASES={planung:'Planung',bau:'Bauphase',nutzung:'Nutzung'};
const PHASE_ORDER=['planung','bau','nutzung'];
const PHASE_HINT={planung:'Türliste, Angaben und Detailzeichnungen im Vordergrund',bau:'Plan und Teilelisten für den Einbau im Vordergrund',nutzung:'Zustand und Wartungen im Vordergrund'};
const CONDS=['Gut','Gebrauchsspuren','Pflegebedürftig','Mangelhaft'];
const PART_STATES=['offen','bestellt','geliefert','montiert'];
const PART_STATE={offen:'Offen',bestellt:'Bestellt',geliefert:'Geliefert',montiert:'Montiert'};
const PART_SUGGEST=['Türblatt','Zarge','Bänder','Schloss','Drückergarnitur','Profilzylinder','Obentürschließer','Feststellanlage','Bodendichtung','Schließfolgeregler','Panikbeschlag','E-Öffner','Türstopper'];
// Dokumente für die Übergabe an den Bauherrn; jedes Dokument kann beliebig vielen Türen und Anbauteilen zugeordnet sein
const DOC_ORDER=['zulassung','ue','anleitung','datenblatt','pruefbuch','zeichnung','sonstiges'];
const DOC_CAT={zulassung:'Zulassung',datenblatt:'Datenblatt',pruefbuch:'Prüfbuch',ue:'Übereinstimmungserklärung',anleitung:'Anleitung',zeichnung:'Zeichnung',sonstiges:'Sonstiges'};
const DOC_CAT_PL={zulassung:'Zulassungen',datenblatt:'Datenblätter',pruefbuch:'Prüfbücher',ue:'Übereinstimmungserklärungen',anleitung:'Anleitungen',zeichnung:'Zeichnungen',sonstiges:'Sonstige'};
// Anbauteile sind eigene Objekte je Projekt (Produkt/Typ), die mehreren Türen zugeordnet werden
const ITEM_CATS=['Obentürschließer','Feststellanlage','Schließfolgeregler','Schloss','Panikbeschlag','Drückergarnitur','Profilzylinder','Bänder','E-Öffner','Bodendichtung','Türstopper','Zutrittskontrolle','Sonstiges'];
// Spalten der Erfassungstabelle (Türliste in Tabellenform), danach folgen die Anbauteil-Spalten
const GRID_F=['nr','name','floor','room','type','fire','width','height','wall','maul','hand','maker'];
// Kernangaben, die in der Planung je Tür vorliegen sollten
const PLAN_KEYS=['type','fire','width','height','wall','maul','hand','maker'];
function defaultParts(d){
  const two=/2-flg/.test(d.type||''),slide=/Schiebe/.test(d.type||'');
  const leaf=[two?'Türblatt (Gang- und Standflügel)':'Türblatt',1],l=[['Zarge',1]];
  if(!slide)l.push(['Bänder',two?6:3],leaf,['Schloss',1],['Drückergarnitur',1],['Profilzylinder',1]);
  else l.push(['Laufschiene',1],leaf,['Griffmuschel',2]);
  if(d.fire&&d.fire!=='ohne')l.push(['Obentürschließer',two?2:1]);
  if(two&&d.fire&&d.fire!=='ohne')l.push(['Schließfolgeregler',1]);
  if(/RS/.test(d.fire||''))l.push(['Bodendichtung',two?2:1]);
  return l.map(([name,qty])=>({id:uid(),name,qty,state:'offen'}));
}

const PRIO_RANK={Dringend:0,Hoch:1,Normal:2,Niedrig:3};
// g:'task' = Felder der offenen Aufgabe (Ticket), werden im Detail separat über den Parametern gezeigt
const FIELDS=[
  {k:'task',l:'Aufgabe / Mangel',g:'task'},
  {k:'prio',l:'Priorität',opts:PRIOS,g:'task'},
  {k:'due',l:'Frist',t:'date',g:'task'},
  {k:'nr',l:'Tür-Nr.',g:'kopf'},
  {k:'name',l:'Bezeichnung',g:'kopf'},
  {k:'floor',l:'Geschoss',g:'kopf'},
  {k:'room',l:'Raum / Standort',g:'kopf'},
  {k:'type',l:'Türtyp',opts:TYPES,g:'art'},
  {k:'fire',l:'Brandschutzklasse',opts:FIRE,g:'art'},
  {k:'sound',l:'Schallschutz',g:'art'},
  {k:'maker',l:'Hersteller',g:'art'},
  {k:'model',l:'Modell',g:'art'},
  {k:'serial',l:'Hersteller-Nr. / Kennzeichen',g:'art'},
  {k:'surface',l:'Oberfläche',g:'art'},
  {k:'frame',l:'Zargenart',g:'art'},
  {k:'year',l:'Baujahr',t:'number',g:'art'},
  {k:'hardware',l:'Beschlag / Schließung',g:'art'},
  {k:'width',l:'Baurichtmaß Breite',t:'number',u:'mm',g:'mass'},
  {k:'height',l:'Baurichtmaß Höhe',t:'number',u:'mm',g:'mass'},
  {k:'outW',l:'Zargenaußenmaß Breite',t:'number',u:'mm',g:'mass'},
  {k:'outH',l:'Zargenaußenmaß Höhe',t:'number',u:'mm',g:'mass'},
  {k:'clearW',l:'Lichter Durchgang Breite',t:'number',u:'mm',g:'mass'},
  {k:'clearH',l:'Lichter Durchgang Höhe',t:'number',u:'mm',g:'mass'},
  {k:'wall',l:'Wandstärke',t:'number',u:'mm',g:'mass'},
  {k:'maul',l:'Maulweite',t:'number',u:'mm',g:'mass'},
  {k:'spiegel',l:'Zargenspiegel',t:'number',u:'mm',g:'mass'},
  {k:'gap',l:'Bodenluft',t:'number',u:'mm',g:'mass'},
  {k:'hand',l:'Anschlag',opts:['','DIN links','DIN rechts'],g:'mass'},
  {k:'dorn',l:'Dornmaß',t:'number',u:'mm',g:'beschlag'},
  {k:'pz',l:'Entfernung Drücker/Zylinder',t:'number',u:'mm',g:'beschlag'},
  {k:'handleH',l:'Drückerhöhe',t:'number',u:'mm',g:'beschlag'},
  {k:'cyl',l:'Zylinderlänge außen/innen',g:'beschlag'},
  {k:'hinge',l:'Bandsitz',g:'beschlag'},
  {k:'interval',l:'Wartungsintervall (Monate)',t:'number',g:'wart'},
  {k:'lastService',l:'Letzte Wartung',t:'date',g:'wart'},
];
const ICON={
  list:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M8 6h12M8 12h12M8 18h12"/><circle cx="4" cy="6" r="1" fill="currentColor"/><circle cx="4" cy="12" r="1" fill="currentColor"/><circle cx="4" cy="18" r="1" fill="currentColor"/></svg>',
  plan:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M3 4h18v16H3z"/><path d="M3 11h7m4 0h7M12 4v4m0 4v8"/></svg>',
  table:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M3 14.5h18M9 9v11"/></svg>',
  search:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  plus:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  back:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
  close:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  edit:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/></svg>',
  wrench:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M14.5 6.5a4 4 0 0 0 5 5L11 20a2.1 2.1 0 0 1-3-3l8.5-8.5"/><path d="M14.5 6.5 17 4l3 3-2.5 2.5"/></svg>',
  pin:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
  chev:'<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>',
  check:'<svg class="check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5 9-10"/></svg>',
  fit:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
  dots:'<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg>',
  parts:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 3 4 7v10l8 4 8-4V7z"/><path d="m4 7 8 4 8-4M12 11v10"/></svg>',
  maint:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M14.5 6.5a4 4 0 0 0 5 5L11 20a2.1 2.1 0 0 1-3-3l8.5-8.5"/><path d="M14.5 6.5 17 4l3 3-2.5 2.5"/></svg>',
  byproj:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="4" y="4" width="16" height="5" rx="1.5"/><rect x="4" y="11" width="16" height="4" rx="1.2"/><rect x="4" y="17" width="16" height="3" rx="1"/></svg>',
  home:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z"/></svg>',
  docs:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/></svg>',
  upload:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V4m0 0-5 5m5-5 5 5M4 20h16"/></svg>',
};
const PIN_COLORS={geplant:'#6B7570',pruefung:'#C98A12',offen:'#FF7A50',erledigt:'#0E6E5C'};

/* ---------- Hilfsfunktionen ---------- */
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const daysAgo=d=>new Date(Date.now()-d*864e5).toISOString();
const dateOnly=iso=>iso?iso.slice(0,10):'';
const fmtDate=s=>{if(!s)return '';const d=new Date(s.length===10?s+'T12:00:00':s);return isNaN(d)?s:d.toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit',year:'numeric'});};
const fmtDateTime=s=>{const d=new Date(s);return d.toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit',year:'numeric'})+', '+d.toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'})+' Uhr';};
const initials=n=>n.split(/\s+/).map(p=>p[0]).join('').slice(0,2).toUpperCase();
const lsGet=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
const lsSet=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};

// Wartungen werden erst in der Projektphase „Nutzung“ überwacht
const inUse=d=>(idx().project.get(d.projectId)?.phase||'nutzung')==='nutzung';
function serviceState(d){
  const n=inUse(d)?nextService(d):null;if(!n)return null;
  const diff=(n-Date.now())/864e5;
  return diff<0?'due':diff<=30?'soon':'ok';
}

/* ---------- Dringlichkeit (automatische Reihenfolge) ---------- */
// Kalendertage von heute bis Datum (YYYY-MM-DD oder Date), negativ = überfällig
function daysUntil(v){
  const s=v instanceof Date?v.toISOString().slice(0,10):v;
  const t=new Date(s+'T12:00:00'),n=new Date();n.setHours(12,0,0,0);
  return Math.round((t-n)/864e5);
}
const relDays=n=>n===0?'heute':n===1?'morgen':n===-1?'seit gestern':n<0?`seit ${-n} Tagen`:`in ${n} Tagen`;
const isOpen=d=>d.status!=='erledigt';
function urgency(d){const c=idx().urg;let u=c.get(d.id);if(!u){u=urgencyCalc(d);c.set(d.id,u);}return u;}
function urgencyCalc(d){
  const open=isOpen(d);
  const fd=open&&d.due?daysUntil(d.due):null;            // Frist zählt nur, solange die Tür nicht erledigt ist
  const ns=inUse(d)?nextService(d):null,sd=ns?daysUntil(ns):null; // Wartung zählt nur in der Nutzungsphase
  const dates=[fd,sd].filter(x=>x!=null),near=dates.length?Math.min(...dates):null;
  const pr=open?(PRIO_RANK[d.prio]??2):3;
  let tier;
  if(near!=null&&near<0)tier=0;                            // Frist oder Wartung überfällig
  else if(open&&d.prio==='Dringend')tier=1;                // dringend markiert
  else if((fd!=null&&fd<=14)||(sd!=null&&sd<=30))tier=2;   // Termin steht kurz bevor
  else if(open&&d.prio==='Hoch')tier=3;
  else if(d.status==='offen')tier=4;                       // offener Mangel
  else if(open&&near!=null)tier=5;                         // Termin vor keinem Termin
  else if(open)tier=6;
  else tier=near!=null?7:8;                                // erledigt ans Ende
  if(inUse(d)&&d.condition==='Mangelhaft')tier=Math.min(tier,4);       // Zustand zählt in der Nutzung
  else if(inUse(d)&&d.condition==='Pflegebedürftig')tier=Math.min(tier,5);
  return {tier,pr,near,fd,sd};
}
const STATUS_URG={offen:0,pruefung:1,geplant:2,erledigt:3};
function byUrgency(a,b){
  const ua=urgency(a),ub=urgency(b);
  return ua.tier-ub.tier||ua.pr-ub.pr||(ua.near??Infinity)-(ub.near??Infinity)||STATUS_URG[a.status]-STATUS_URG[b.status]||byNr(a,b);
}
function urgentBadges(d){
  const b=[],u=urgency(d);
  if(isOpen(d)&&d.prio==='Dringend')b.push('<span class="badge urgent">Dringend</span>');
  else if(isOpen(d)&&d.prio==='Hoch')b.push('<span class="badge high">Priorität hoch</span>');
  if(u.fd!=null)b.push(u.fd<0?`<span class="badge due">Frist überfällig</span>`:u.fd<=14?`<span class="badge soon">Frist ${relDays(u.fd)}</span>`:`<span class="badge">Frist ${fmtDate(d.due)}</span>`);
  return b;
}
// Bestehende Daten (ohne Aufgabenfelder) weiter laden

/* ---------- Demo-Grundriss (SVG) ---------- */
// Maßstab: 1 px = 2 cm (M 1:100 auf dem Plan). Räume oben/unten am Flur, Türen in der Flurwand.

/* ---------- Demo-Daten ---------- */
// Platzhalter-Vorschau für Demo-Dokumente (A4 hochkant)

/* ---------- Speicher (IndexedDB, Fallback: nur im Arbeitsspeicher) ---------- */
const store={
  db:null,
  async open(){
    if(!('indexedDB' in window))return null;
    return new Promise(res=>{
      try{
        const r=indexedDB.open('doorku',1);
        r.onupgradeneeded=()=>r.result.createObjectStore('kv');
        r.onsuccess=()=>{this.db=r.result;res(this.db)};
        r.onerror=()=>res(null);r.onblocked=()=>res(null);
      }catch(e){res(null)}
    });
  },
  async get(k){
    if(!this.db)return null;
    return new Promise(res=>{try{const r=this.db.transaction('kv').objectStore('kv').get(k);r.onsuccess=()=>res(r.result??null);r.onerror=()=>res(null)}catch(e){res(null)}});
  },
  async keys(){
    if(!this.db)return [];
    return new Promise(res=>{try{const r=this.db.transaction('kv').objectStore('kv').getAllKeys();r.onsuccess=()=>res(r.result);r.onerror=()=>res([])}catch(e){res([])}});
  },
  async del(ks){
    if(!this.db||!ks.length)return;
    return new Promise(res=>{try{const t=this.db.transaction('kv','readwrite');ks.forEach(k=>t.objectStore('kv').delete(k));t.oncomplete=t.onerror=()=>res()}catch(e){res()}});
  },
  async set(k,v){
    if(!this.db)return false;
    return new Promise(res=>{try{const t=this.db.transaction('kv','readwrite');t.objectStore('kv').put(v,k);t.oncomplete=()=>res(true);t.onerror=()=>res(false)}catch(e){res(false)}});
  }
};
let S=null;

/* ---------- UI-Zustand ---------- */
const ui={
  tab:'home',                      // home | list | plan | table; App startet immer mit der Übersicht
  pane:lsGet('dk.pane')||'detail', // detail | plan | table (Tablet, rechts)
  doorId:null, phoneDetail:false, editing:false,
  dphase:lsGet('dk.dphase')||'alle', partState:'alle', fileDoor:null,
  dview:null, omode:lsGet('dk.omode')||'proj', wf:'', pf:'', report:false, seen:{}, atab:'blick', pub:null, fq:'', shown:60, gpage:0, reqState:'offen', dproj:'alle', dsq:'', dkpi:null, // Übersicht: Variante und Filter
  q:'', status:'alle', sort:lsGet('dk.sort')||'nr',
  planId:null, zoom:1, ticketId:null, placing:null, pendingPos:null,
  t:{q:'',status:'',floor:'',fire:'',sort:'nr',dir:1},
  confirm:null,
  dmode:'docs', dcat:'alle', dq:'',                 // Dokumentenbereich: Dokumente | Anbauteile
  tmode:lsGet('dk.tmode')||'view', sel:new Set(),   // Tabelle: Ansehen | Erfassen, ausgewählte Zeilen
};
const wideMQ=matchMedia('(min-width: 820px)');
const isWide=()=>wideMQ.matches;

const proj=()=>S.projects.find(p=>p.id===S.currentProjectId)||S.projects[0];
const me=()=>S.users.find(u=>u.id===S.currentUserId)||S.users[0];
const doorsOf=()=>idx().byProject.get(proj().id)||[];
const plansOf=()=>S.plans.filter(p=>p.projectId===proj().id&&!p.archived);
const door=id=>id?(idx().door.get(id)||S.doors.find(d=>d.id===id)):undefined;
const plan=id=>S.plans.find(p=>p.id===id);
const docsOf=()=>S.docs.filter(x=>x.projectId===proj().id&&!x.archived);
const itemsOf=()=>S.items.filter(i=>i.projectId===proj().id&&!i.archived);
const docById=id=>S.docs.find(x=>x.id===id);
const itemById=id=>S.items.find(i=>i.id===id);
const itemsOfDoor=d=>(idx().items.get(d.id)||[]).slice();
// Dokumente einer Tür: direkt zugeordnet oder über ein zugeordnetes Anbauteil
function doorsOfDoc(x){const s=new Set(x.doorIds);S.items.filter(i=>x.itemIds.includes(i.id)).forEach(i=>i.doorIds.forEach(id=>s.add(id)));return [...s].filter(id=>{const d=door(id);return d&&!d.archived;});}
const itemDocs=i=>idx().itemDocs.get(i.id)||[];
const needsZul=d=>d.fire&&d.fire!=='ohne';
const hasZul=d=>docsOfDoor(d).some(o=>o.doc.cat==='zulassung');
function docGaps(){
  return {
    fire:doorsOf().filter(d=>needsZul(d)&&!hasZul(d)).sort(byNr),
    items:itemsOf().filter(i=>i.doorIds.length&&!itemDocs(i).some(x=>x.cat==='datenblatt')),
    expired:docsOf().filter(x=>x.valid&&daysUntil(x.valid)<0),
    loose:docsOf().filter(x=>!x.doorIds.length&&!x.itemIds.length),
  };
}
// Ein Feld einer Tür setzen und in der Historie festhalten (quiet: ohne Eintrag, z. B. bei neu angelegten Zeilen)
function setDoorField(d,k,raw,quiet){
  const fd=FIELDS.find(f=>f.k===k);if(!fd)return false;
  let nv=String(raw??'').trim();
  if(fd.t==='number'&&nv!==''&&!isNaN(Number(nv.replace(',','.'))))nv=Number(nv.replace(',','.'));
  const ov=d[k]??'';
  if(String(nv)===String(ov))return false;
  const show=v=>fd.t==='date'?(fmtDate(v)||'–'):(v===''||v==null?'–':v);
  if(!quiet)log(d,'change',`${fd.l} geändert: „${show(ov)}“ → „${show(nv)}“`);
  d[k]=nv;return true;
}
// Anbauteile einer Kategorie für eine Tür setzen. Mehrere mit „;“ trennen. Unbekannte Namen werden als neues Objekt angelegt.
function setDoorItems(d,cat,raw){
  const names=String(raw??'').split(';').map(x=>x.trim()).filter(Boolean);
  const cur=itemsOfDoor(d).filter(i=>i.cat===cat),low=names.map(n=>n.toLowerCase());
  const res={changed:false,created:[]};
  cur.forEach(i=>{if(!low.includes(i.name.toLowerCase())&&linkItemDoor(i,d,false))res.changed=true;});
  names.forEach(n=>{
    let i=itemsOf().find(x=>x.cat===cat&&x.name.toLowerCase()===n.toLowerCase());
    if(!i){i=newItem({cat,name:n});S.items.push(i);res.created.push(i);}
    if(linkItemDoor(i,d,true))res.changed=true;
  });
  return res;
}
function byNr(a,b){return String(a.nr).localeCompare(String(b.nr),'de',{numeric:true})}

/* ---------- Ansichten je Projektphase ---------- */
// Planung: Türliste und Angaben vorn. Bau: Plan und Teile vorn. Nutzung: Zustand und Wartung vorn.
const VIEWS={list:'Türen',plan:'Plan',table:'Tabelle',parts:'Teile',maint:'Wartung',detail:'Türakte',docs:'Dokumente'};
const PHASE_VIEWS={planung:['list','plan','table','docs'],bau:['plan','list','parts','docs'],nutzung:['list','plan','maint','docs']};
const PHASE_PANES={planung:['detail','plan','table','docs'],bau:['plan','detail','parts','table','docs'],nutzung:['detail','plan','maint','table','docs']};
const phase=()=>PHASES[proj().phase]?proj().phase:'nutzung';
function paneHtml(k){
  if(k==='plan')return planView();
  if(k==='detail')return `<div class="view">${detailView()}</div>`;
  if(k==='table')return `<div class="view">${tableView()}</div>`;
  if(k==='parts')return `<div class="view">${partsView()}</div>`;
  if(k==='maint')return `<div class="view">${maintView()}</div>`;
  if(k==='docs')return `<div class="view">${docsView()}</div>`;
  return listView();
}

/* ---------- Rendering ---------- */
function render(){
  if(ui.pub){renderPublic();return;}
  $('#app').classList.remove('ispub');
  touch();fixView();
  renderHeader();
  const main=$('#main');
  if(ui.tab==='home'){
    main.innerHTML=`<div class="view" id="dashScroll">${homeView()}</div>`;
  }else if(isWide()){
    main.innerHTML=`<div class="split"><aside>${listView()}</aside><section><div class="segbar"><button class="btn ghost homelink" data-act="home">${ICON.home}Übersicht</button><span class="tag ph-${phase()}">${PHASES[phase()]}</span><div class="seg" role="group" aria-label="Ansicht">${ppanes().map(k=>`<button data-act="pane" data-k="${k}" aria-pressed="${ui.pane===k}">${VIEWS[k]}</button>`).join('')}</div></div><div class="pane" id="pane">${paneHtml(ui.pane)}</div></section></div>`;
  }else{
    main.innerHTML=ui.phoneDetail&&door(ui.doorId)?paneHtml('detail'):paneHtml(ui.tab);
  }
  renderBottom();
  afterRender();
  applyRights(document.getElementById('app'));
}

/* Übersicht: projektübergreifend, in zwei Varianten (nach Projekten geordnet oder gesamt) und filterbar */
const DASH_KPIS={
  overdue:{l:'Überfällig',cls:'alert',f:(d,u)=>u.near!=null&&u.near<0},
  urgent:{l:'Dringend',cls:'alert',f:d=>isOpen(d)&&d.prio==='Dringend'},
  soon:{l:'Bald fällig',cls:'warn',f:(d,u)=>!(u.near<0)&&((u.sd!=null&&u.sd<=30)||(u.fd!=null&&u.fd<=14))},
  defects:{l:'Offene Mängel',cls:'warn',f:d=>d.status==='offen'||openReqs(d).some(r=>r.kind==='mangel')},
};
function dashData(){
  const projects=viewProjects('over').filter(p=>(ui.dphase==='alle'||p.phase===ui.dphase)&&(ui.dproj==='alle'||p.id===ui.dproj)),pids=new Set(projects.map(p=>p.id));
  const q=ui.dsq.trim().toLowerCase();
  const base=S.doors.filter(d=>!d.archived&&pids.has(d.projectId)&&(!q||[d.nr,d.name,d.room,d.floor,d.type,d.fire,d.maker,d.task].join(' ').toLowerCase().includes(q)));
  const U=new Map(base.map(d=>[d.id,urgency(d)]));
  const all=ui.dkpi?base.filter(d=>DASH_KPIS[ui.dkpi].f(d,U.get(d.id))):base;
  return {projects,base,all,U,doorFilter:!!(q||ui.dkpi)};
}
function dashView(){
  const phaseChips=['alle',...PHASE_ORDER].map(k=>{const n=k==='alle'?viewProjects('over').length:viewProjects('over').filter(p=>p.phase===k).length;return `<button class="chip" data-act="dashPhase" data-k="${k}" aria-pressed="${ui.dphase===k}">${k==='alle'?'Alle Phasen':PHASES[k]} <span class="cnt num">${n}</span></button>`;}).join('');
  const projOpts=viewProjects('over').filter(p=>ui.dphase==='alle'||p.phase===ui.dphase).map(p=>`<option value="${p.id}" ${ui.dproj===p.id?'selected':''}>${esc(p.name)}</option>`).join('');
  const today=new Date().toLocaleDateString('de-DE',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
  return `<div class="dash">
    <div class="dshead"><div class="dtitle"><h2>Überblick</h2><div class="sub" id="dashSub">${esc(today)}</div></div>
      ${homeSeg()}</div>
    <div class="seg oseg" role="group" aria-label="Darstellung">${[['proj','Nach Projekten'],['total','Gesamt']].map(([k,l])=>`<button data-act="overMode" data-k="${k}" aria-pressed="${ui.omode===k}">${l}</button>`).join('')}</div>
    <div class="dfilter">
      <div class="dfrow"><label class="search">${ICON.search}<input id="dsq" type="search" placeholder="Tür-Nr., Raum, Aufgabe, Brandschutz …" value="${esc(ui.dsq)}" autocomplete="off" aria-label="Übersicht filtern"></label><button class="btn scanbtn" data-act="scan" aria-label="Code scannen">${ICON.qr}<span class="hide-s">Code scannen</span></button>
      <select id="dProj" aria-label="Projekt"><option value="alle">Alle Projekte</option>${projOpts}</select></div>
      <div class="chips">${phaseChips}</div>
    </div>
    <div id="dashBody">${dashBody()}</div></div>`;
}
function dashBody(){
  const {projects,base,all,U,doorFilter}=dashData(),pname=id=>S.projects.find(p=>p.id===id)?.name||'';
  const sideFor=(n,date)=>`<span class="side ${n<0?'late':n<=14?'near':''}">${n<0?'überfällig':esc(relDays(n))}<span class="d num">${fmtDate(date)}</span></span>`;
  const loc=(d,withProj)=>esc([withProj?pname(d.projectId):'',d.floor,d.room].filter(Boolean).join(' · '));
  const item=(d,side,extra)=>`<button class="ditem" data-act="openAny" data-id="${d.id}"><span class="t1"><span class="nr">${esc(d.nr)}</span>${esc(d.name||'Ohne Bezeichnung')}</span>${side}<span class="t2">${extra?esc(extra)+' · ':''}${loc(d,true)}</span></button>`;
  const focusItem=(d,withProj)=>{
    const u=U.get(d.id),bs=urgentBadges(d);
    if(u.sd!=null&&u.sd<0)bs.push('<span class="badge due">Wartung fällig</span>');else if(u.sd!=null&&u.sd<=30)bs.push('<span class="badge soon">Wartung bald fällig</span>');else if(u.sd!=null&&u.sd<=60)bs.push(`<span class="badge">Wartung ${fmtDate(nextService(d).toISOString())}</span>`);
    return `<button class="ditem" data-act="openAny" data-id="${d.id}"><span class="t1"><span class="nr">${esc(d.nr)}</span>${esc(d.name||'Ohne Bezeichnung')}</span><span class="side">${stateTag(d)}</span><span class="t2">${d.task&&isOpen(d)?esc(d.task)+' · ':''}${loc(d,withProj)}</span>${bs.length?`<span class="badges">${bs.join('')}</span>`:''}</button>`;
  };
  const panel=(title,rows,max,emptyText,cls='')=>`<section class="panel ${cls}"><h3>${title}<span class="cnt num">${rows.length||''}</span></h3>${rows.length?rows.slice(0,max).join('')+(rows.length>max?`<span class="more">+ ${rows.length-max} weitere</span>`:''):`<div class="pempty">${emptyText}</div>`}</section>`;

  // Kennzahlen: zählen ohne den Kennzahl-Filter, antippen filtert danach
  const kpis=Object.entries(DASH_KPIS).map(([k,x])=>{const v=base.filter(d=>x.f(d,U.get(d.id))).length;
    return `<button class="kpi ${v?x.cls:'ok'}" data-act="dashKpi" data-k="${k}" aria-pressed="${ui.dkpi===k}" title="Nur „${x.l}“ zeigen"><div class="v">${v}</div><div class="l">${x.l}</div></button>`;}).join('');
  const active=[ui.dproj!=='alle'?esc(pname(ui.dproj)):'',ui.dphase!=='alle'?PHASES[ui.dphase]:'',ui.dkpi?DASH_KPIS[ui.dkpi].l:'',ui.dsq.trim()?`„${esc(ui.dsq.trim())}“`:''].filter(Boolean);
  const sub=`${projects.length} ${projects.length===1?'Projekt':'Projekte'} · ${all.length} ${all.length===1?'Tür':'Türen'}`;
  const fbar=`<div class="dactive"><span class="num">${sub}</span>${active.length?`<span>Filter: ${active.join(' · ')}</span><button class="btn ghost" data-act="dashReset">Filter zurücksetzen</button>`:''}</div>`;
  let h=`<div class="kpis">${kpis}</div>${fbar}`;

  // Projektkarte: Stand je Phase
  const projMeta=p=>{
    const ds=base.filter(d=>d.projectId===p.id);
    const late=ds.filter(d=>U.get(d.id).near!=null&&U.get(d.id).near<0).length,off=ds.filter(d=>d.status==='offen').length,urg=ds.filter(d=>isOpen(d)&&d.prio==='Dringend').length;
    let metric,ratio;
    if(p.phase==='planung'){const c=ds.filter(d=>completeness(d).n===PLAN_KEYS.length).length;metric=`${c} von ${ds.length} Türen vollständig beschrieben`;ratio=ds.length?c/ds.length:0;}
    else if(p.phase==='bau'){const ps=ds.flatMap(d=>d.parts||[]),m=ps.filter(x=>x.state==='montiert').length;metric=ps.length?`${m} von ${ps.length} Teilen montiert`:'Noch keine Teilelisten';ratio=ps.length?m/ps.length:0;}
    else{const okc=ds.filter(d=>serviceState(d)!=='due'&&d.condition!=='Mangelhaft').length,care=ds.filter(d=>d.condition==='Pflegebedürftig'||d.condition==='Mangelhaft').length;metric=`${okc} von ${ds.length} Türen in Ordnung${care?` · ${care} pflegebedürftig`:''}`;ratio=ds.length?okc/ds.length:0;}
    const flags=[late?`<span class="badge due">${late} überfällig</span>`:'',urg?`<span class="badge urgent">${urg} dringend</span>`:'',off?`<span class="badge">${off} ${off===1?'Mangel':'Mängel'}</span>`:'',...projFlags(p)].join('');
    return {ds,metric,ratio,flags};
  };
  const pcard=p=>{const m=projMeta(p);return `<button class="pcard" data-act="goProject" data-id="${p.id}"><span class="r1"><span class="projicon">${esc(initials(p.name))}</span><span style="flex:1;min-width:0">${esc(p.name)}<br><span class="r2">${esc(p.place||'')}</span></span><span class="tag ph-${p.phase}">${PHASES[p.phase]}</span></span>
      <span class="r2 num">${m.ds.length} ${m.ds.length===1?'Tür':'Türen'} · ${esc(m.metric)}</span><span class="bar"><i style="width:${Math.round(m.ratio*100)}%"></i></span>${m.flags?`<span class="badges" style="margin-top:0">${m.flags}</span>`:''}</button>`;};
  const shown=doorFilter?projects.filter(p=>all.some(d=>d.projectId===p.id)):projects;
  const none=`<div class="panel"><div class="pempty" style="padding-top:16px">${!S.projects.length?'Noch keine Projekte.':doorFilter?'Keine Tür passt zu diesem Filter.':'Kein Projekt passt zu diesem Filter.'}</div></div>`;

  if(ui.omode==='proj'){
    // Nach Projekten: je Projekt Stand und die Türen, um die man sich kümmern muss
    if(!shown.length)return h+none;
    return h+`<div class="dprojs">${shown.map(p=>{
      const m=projMeta(p),ds=all.filter(d=>d.projectId===p.id);
      const rel=(doorFilter?ds:ds.filter(d=>{const u=U.get(d.id);return u.tier<=4||(u.sd!=null&&u.sd<=60)||(u.fd!=null&&u.fd<=30);})).sort(byUrgency);
      const max=6;
      return `<section class="panel dproj"><div class="dphead"><span class="projicon">${esc(initials(p.name))}</span><div class="dpt"><b>${esc(p.name)}</b><span class="r2">${esc([p.place,`${m.ds.length} ${m.ds.length===1?'Tür':'Türen'}`].filter(Boolean).join(' · '))}</span></div><span class="tag ph-${p.phase}">${PHASES[p.phase]}</span></div>
        <div class="dpmeta"><span class="r2 num">${esc(m.metric)}</span><span class="bar"><i style="width:${Math.round(m.ratio*100)}%"></i></span>${m.flags?`<span class="badges" style="margin-top:0">${m.flags}</span>`:''}</div>
        <h4>${doorFilter?'Treffer':'Jetzt angehen'}<span class="cnt num">${rel.length||''}</span></h4>
        ${rel.length?rel.slice(0,max).map(d=>focusItem(d,false)).join(''):`<div class="pempty">Nichts Dringendes. Fristen und Wartungen sind im grünen Bereich.</div>`}
        <button class="more dpopen" data-act="goProject" data-id="${p.id}">${rel.length>max?`+ ${rel.length-max} weitere · `:''}Projekt öffnen</button></section>`;
    }).join('')}</div>`;
  }

  // Gesamt: alle gefilterten Projekte zusammen
  const focus=all.filter(d=>doorFilter||U.get(d.id).tier<=4).sort(byUrgency).map(d=>focusItem(d,true));
  const maint=all.filter(d=>{const u=U.get(d.id);return u.sd!=null&&u.sd<=60;}).sort((a,b)=>U.get(a.id).sd-U.get(b.id).sd||byNr(a,b))
    .map(d=>item(d,sideFor(U.get(d.id).sd,nextService(d).toISOString()),d.fire&&d.fire!=='ohne'?d.fire:''));
  const dues=all.filter(d=>U.get(d.id).fd!=null).sort((a,b)=>U.get(a.id).fd-U.get(b.id).fd||byUrgency(a,b))
    .map(d=>item(d,sideFor(U.get(d.id).fd,d.due),d.task||(d.prio!=='Normal'?'Priorität '+d.prio:'')));
  const acts=all.flatMap(d=>d.history.slice(0,2).map(h=>({d,h}))).sort((a,b)=>a.h.ts<b.h.ts?1:-1)
    .map(({d,h})=>`<button class="ditem" data-act="openAny" data-id="${d.id}"><span class="t1"><span class="nr">${esc(d.nr)}</span>${esc(h.text)}</span><span class="t2">${esc(fmtDateTime(h.ts))} · ${esc(h.user)} · ${esc(pname(d.projectId))}</span></button>`);
  return h+`<div class="dgrid">
      ${panel(doorFilter?'Treffer':'Jetzt angehen',focus,doorFilter?12:8,doorFilter?'Keine Tür passt zu diesem Filter.':'Nichts Dringendes. Alle Fristen und Wartungen sind im grünen Bereich.','full')}
      ${panel('Anstehende Wartungen',maint,6,projects.some(p=>p.phase==='nutzung')?'Keine Wartung in den nächsten 60 Tagen.':'Wartungen werden erst in der Phase „Nutzung“ überwacht.')}
      ${panel('Fristen',dues,6,'Keine offenen Aufgaben mit Frist.')}
      <section class="panel full"><h3>Projekte</h3>${shown.length?`<div class="projcards">${shown.map(pcard).join('')}</div>`:`<div class="pempty">${S.projects.length?'Kein Projekt passt zu diesem Filter.':'Noch keine Projekte.'}</div>`}</section>
      ${panel('Letzte Aktivität',acts.slice(0,6),6,'Noch keine Einträge.','full')}
    </div>`;
}
const refreshDash=()=>{const b=$('#dashBody');if(b)b.innerHTML=dashBody();};

/* Türliste */
function filteredDoors(){
  const q=ui.q.trim().toLowerCase();
  return (ui.status==='archiv'?S.doors.filter(d=>d.archived&&d.projectId===proj().id):doorsOf()).filter(d=>(ui.status==='archiv'||ui.status==='alle'||stateKey(d)===ui.status)&&(!q||doorText(d).includes(q))).sort(ui.sort==='nr'?byNr:byUrgency);
}
function listView(){
  return `<div class="view" id="listScroll"><div class="toolbar">
    <label class="search">${ICON.search}<input id="q" type="search" placeholder="Tür-Nr., Raum, Bauteil, Artikel-Nr. …" value="${esc(ui.q)}" autocomplete="off" aria-label="Türen durchsuchen"></label>
    <div class="chips" id="statusChips">${statusChips()}</div>
    <div class="sortrow">Reihenfolge<div class="seg small" role="group" aria-label="Reihenfolge">${[['nr','Tür-Nr.'],['prio','Dringlichkeit']].map(([k,l])=>`<button data-act="listSort" data-k="${k}" aria-pressed="${ui.sort===k}">${l}</button>`).join('')}</div><span class="spacer"></span><button class="btn ghost" data-act="importList" style="height:30px;padding:0 8px;font-size:13px">${ICON.upload}Excel laden</button><button class="btn ghost widebtn" data-act="newDoorList" style="height:30px;padding:0 8px;font-size:13px">${ICON.plus}Neue Tür</button></div>
  </div><div class="cards" id="cards">${cardsHtml()}</div></div>
  <button class="fab listfab" data-act="newDoorList" aria-label="Neue Tür anlegen">${ICON.plus}<span>Tür</span></button>`;
}
function statusChips(){
  const all=doorsOf();
  return [['alle','Alle'],...stateOpts()].map(([k,l])=>{
    const n=k==='alle'?all.length:all.filter(d=>stateKey(d)===k).length;
    return `<button class="chip" data-act="status" data-k="${k}" aria-pressed="${ui.status===k}">${l} <span class="cnt num">${n}</span></button>`;
  }).join('')+(()=>{const n=S.doors.filter(d=>d.archived&&d.projectId===proj().id).length;return n?`<button class="chip" data-act="status" data-k="archiv" aria-pressed="${ui.status==='archiv'}">Stillgelegt <span class="cnt num">${n}</span></button>`:'';})();
}
function cardsHtml(){
  const list=filteredDoors();
  if(!list.length){
    return doorsOf().length?`<div class="empty"><h3>Keine Treffer</h3>Passe Suche oder Statusfilter an.</div>`
      :`<div class="empty"><h3>Noch keine Türen im Projekt</h3>Lade eure abgestimmte Türliste aus Excel. Aus jeder Zeile entsteht eine Türakte.<br><button class="btn primary" data-act="importList" style="margin-top:14px">${ICON.upload}Türliste laden</button></div>`;
  }
  return list.slice(0,ui.shown).map(d=>`<button class="card" data-act="open" data-id="${d.id}" ${isWide()&&ui.doorId===d.id?'aria-current="true"':''}>
    <div class="card-top"><span class="nr">${esc(d.nr)}</span>${stateTag(d)}</div>
    <div class="card-title">${esc(d.name||'Ohne Bezeichnung')}</div>
    <div class="card-meta">${esc([d.floor,d.room,d.type].filter(Boolean).join(' · '))}</div>
    ${d.task&&isOpen(d)?`<div class="card-meta" style="color:var(--ink)">${esc(d.task)}</div>`:''}
    ${badgesHtml(d)}</button>`).join('')+(list.length>ui.shown?`<button class="btn" data-act="showMore" style="justify-content:center">Weitere ${Math.min(100,list.length-ui.shown)} von ${list.length-ui.shown} anzeigen</button>`:'');
}
function refreshList(){const c=$('#cards');if(c)c.innerHTML=cardsHtml();const sc=$('#statusChips');if(sc)sc.innerHTML=statusChips();}

/* Türdetail: Reihenfolge der Blöcke richtet sich nach der Projektphase */
function taskBlock(d){
  const u=urgency(d);
  return `<div class="block"><h3>Aufgabe</h3><dl class="params"><div class="param" style="grid-column:1/-1"><dt>Aufgabe / Mangel</dt><dd class="${d.task?'':'empty-val'}">${d.task?esc(d.task):'keine offene Aufgabe erfasst'}</dd></div><div class="param"><dt>Priorität</dt><dd>${esc(d.prio)}</dd></div><div class="param"><dt>Frist</dt><dd class="num ${d.due?'':'empty-val'}">${d.due?`${fmtDate(d.due)}${u.fd!=null&&u.fd<0?' <span class="badge due">überfällig</span>':u.fd!=null&&u.fd<=14?` <span class="badge soon">${relDays(u.fd)}</span>`:''}`:'keine Frist'}</dd></div></dl></div>`;
}
// Dokumentation einer Tür: Anbauteile und Dokumente (direkt oder über Anbauteile)

/* Bauphase: alle Teile des Projekts nach Einbauort */

/* Dokumente und Anbauteile je Projekt */
function docsView(){
  const docs=docsOf(),items=itemsOf(),g=docGaps(),m=ui.dmode;
  const kpi=(v,l,cls)=>`<div class="kpi ${v?cls:'ok'}"><div class="v">${v}</div><div class="l">${l}</div></div>`;
  const gaps=[
    ...g.fire.map(d=>`<button class="ditem" data-act="open" data-id="${d.id}"><span class="t1"><span class="nr">${esc(d.nr)}</span>${esc(d.name||'Ohne Bezeichnung')}</span><span class="side late">Zulassung fehlt</span><span class="t2">${esc([d.fire,d.floor,d.room].filter(Boolean).join(' · '))}</span></button>`),
    ...g.expired.map(x=>`<button class="ditem" data-act="openDoc" data-id="${x.id}"><span class="t1">${esc(x.name)}</span><span class="side late">abgelaufen<span class="d num">${fmtDate(x.valid)}</span></span><span class="t2">${esc([DOC_CAT[x.cat],x.nr].filter(Boolean).join(' · '))}</span></button>`),
    ...g.items.map(i=>`<button class="ditem" data-act="openItem" data-id="${i.id}"><span class="t1">${esc(i.name)}</span><span class="side near">Datenblatt fehlt</span><span class="t2">${esc(i.cat)} · ${i.doorIds.length} ${i.doorIds.length===1?'Tür':'Türen'}</span></button>`),
    ...g.loose.map(x=>`<button class="ditem" data-act="openDoc" data-id="${x.id}"><span class="t1">${esc(x.name)}</span><span class="side near">nicht zugeordnet</span><span class="t2">${esc(DOC_CAT[x.cat])}</span></button>`),
  ];
  const seg=`<div class="seg" role="group" aria-label="Bereich">${[['docs','Dokumente',docs.length],['items','Anbauteile',items.length]].map(([k,l,n])=>`<button data-act="dmode" data-k="${k}" aria-pressed="${m===k}">${l} <span class="muted num">${n}</span></button>`).join('')}</div>`;
  return `<div class="dash" style="max-width:900px;margin:0">
    <div class="dtitle"><h2>Dokumentation</h2><div class="sub">Jede Datei liegt nur einmal im Projekt und wird mit Türen und Bauteilen verknüpft.</div></div>
    ${docSaving(docs)}
    <div class="kpis">${kpi(docs.length,'Dokumente','ok')}${kpi(items.length,'Anbauteile','ok')}${kpi(g.fire.length,'Brandschutztüren ohne Zulassung','alert')}${kpi(g.items.length,'Anbauteile ohne Datenblatt','warn')}</div>
    <div class="btnrow"><button class="btn" data-act="handover">${ICON.box}Übergabepaket erstellen</button></div>
    ${gaps.length?`<section class="panel"><h3>Offene Punkte für die Übergabe<span class="cnt num">${gaps.length}</span></h3>${gaps.slice(0,8).join('')}${gaps.length>8?`<span class="more">+ ${gaps.length-8} weitere</span>`:''}</section>`:''}
    <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">${seg}<span class="spacer"></span>${m==='docs'?`<button class="btn primary" data-act="newDoc">${ICON.upload}Dokument hochladen</button>`:`<button class="btn" data-act="toGrid">${ICON.table}In Tabelle erfassen</button><button class="btn primary" data-act="newItem">${ICON.plus}Anbauteil</button>`}</div>
    <label class="search">${ICON.search}<input id="dq" type="search" placeholder="${m==='docs'?'Bezeichnung, Nummer, Tür-Nr. …':'Anbauteil, Kategorie, Tür-Nr. …'}" value="${esc(ui.dq)}" autocomplete="off" aria-label="Suchen"></label>
    ${m==='docs'?`<div class="chips" id="dcChips">${docChips()}</div>`:''}
    <div id="docsList" style="display:grid;gap:8px;padding-bottom:72px">${docsListHtml()}</div>
  </div>`;
}
function docChips(){
  const all=docsOf();
  return ['alle',...DOC_ORDER].map(k=>{const n=k==='alle'?all.length:all.filter(x=>x.cat===k).length;if(k!=='alle'&&!n&&ui.dcat!==k)return '';return `<button class="chip" data-act="dcat" data-k="${k}" aria-pressed="${ui.dcat===k}">${k==='alle'?'Alle':DOC_CAT_PL[k]} <span class="cnt num">${n}</span></button>`;}).join('');
}
function docRowHtml(x){
  const nd=doorsOfDoc(x).length,ni=x.itemIds.length;
  return `<button class="docrow" data-act="openDoc" data-id="${x.id}"><img class="docthumb" src="${x.thumb}" alt="" loading="lazy"><span class="dt"><span class="t1">${esc(x.name)}</span><span class="t2">${esc([x.nr,x.valid?'gültig bis '+fmtDate(x.valid):''].filter(Boolean).join(' · ')||x.fileName||'')}</span><span class="badges"><span class="badge dc-${x.cat}">${DOC_CAT[x.cat]}</span>${nd?`<span class="badge">${nd} ${nd===1?'Tür':'Türen'}</span>`:''}${ni?`<span class="badge">${ni} ${ni===1?'Anbauteil':'Anbauteile'}</span>`:''}${!nd&&!ni?'<span class="badge soon">nicht zugeordnet</span>':''}${x.valid&&daysUntil(x.valid)<0?'<span class="badge due">abgelaufen</span>':''}</span></span></button>`;
}
function itemRowHtml(i){
  const ds=itemDocs(i),n=i.doorIds.filter(id=>door(id)).length,nrs=i.doorIds.map(id=>door(id)?.nr).filter(Boolean).sort((a,b)=>a.localeCompare(b,'de',{numeric:true}));
  return `<button class="docrow" data-act="openItem" data-id="${i.id}"><span class="projicon" style="flex:0 0 auto">${ICON.parts}</span><span class="dt"><span class="t1">${esc(i.name)}</span><span class="t2">${esc(i.cat)}${nrs.length?' · '+esc(nrs.slice(0,6).join(', '))+(nrs.length>6?' …':''):''}${i.artnr?' · Art.-Nr. '+esc(i.artnr):''}</span><span class="badges"><span class="badge">${n} ${n===1?'Tür':'Türen'}</span>${ds.some(x=>x.cat==='datenblatt')?`<span class="badge dc-datenblatt">${ds.length} ${ds.length===1?'Unterlage':'Unterlagen'}</span>`:'<span class="badge soon">ohne Datenblatt</span>'}</span></span></button>`;
}
function docsListHtml(){
  const q=ui.dq.trim().toLowerCase();
  if(ui.dmode==='docs'){
    const list=docsOf().filter(x=>(ui.dcat==='alle'||x.cat===ui.dcat)&&(!q||[x.name,x.nr,DOC_CAT[x.cat],...doorsOfDoc(x).map(id=>door(id).nr)].join(' ').toLowerCase().includes(q)));
    if(!list.length)return docsOf().length?'<div class="empty"><h3>Keine Treffer</h3>Passe Suche oder Filter an.</div>':`<div class="empty"><h3>Noch keine Dokumente</h3>Lade Zulassungen, Datenblätter, Prüfbücher oder Übereinstimmungserklärungen als PDF oder Bild hoch und ordne sie den Türen zu.</div>`;
    return DOC_ORDER.map(c=>{const l=list.filter(x=>x.cat===c).sort((a,b)=>a.name.localeCompare(b.name,'de'));return l.length?`<div class="dgroup">${DOC_CAT_PL[c]}</div>${l.map(docRowHtml).join('')}`:'';}).join('');
  }
  const list=itemsOf().filter(i=>!q||[i.name,i.cat,i.note,i.artnr,i.maker,...i.doorIds.map(id=>door(id)?.nr)].join(' ').toLowerCase().includes(q));
  if(!list.length)return itemsOf().length?'<div class="empty"><h3>Keine Treffer</h3>Passe die Suche an.</div>':`<div class="empty"><h3>Noch keine Anbauteile</h3>Am schnellsten in der Tabelle unter „Erfassen“: Produkt in die Spalte eintragen, z. B. „GEZE TS 5000“ bei Obentürschließer. Das Anbauteil wird als Objekt angelegt und der Tür zugeordnet.</div>`;
  return ITEM_CATS.map(c=>{const l=list.filter(i=>i.cat===c).sort((a,b)=>a.name.localeCompare(b.name,'de'));return l.length?`<div class="dgroup">${esc(c)}</div>${l.map(itemRowHtml).join('')}`:'';}).join('');
}
function refreshDocs(){const l=$('#docsList');if(l)l.innerHTML=docsListHtml();const c=$('#dcChips');if(c)c.innerHTML=docChips();}

/* Zuordnung: Auswahllisten in Sheets */
function pickRow(k,a,b,on,label,q){
  return `<button class="row pick" data-act="pick" data-k="${k}" data-a="${a}" data-b="${b}" role="checkbox" aria-checked="${on}" data-q="${esc(q||'')}"><span class="rt">${label}</span>${ICON.check}</button>`;
}
function pickSearch(list,ph,all=true){
  return `<div class="pickbar"><label class="search">${ICON.search}<input type="search" data-pickq="${list}" placeholder="${esc(ph)}" autocomplete="off" aria-label="Filtern"></label>${all?`<button class="btn" data-act="pickAll" data-list="${list}">Alle Treffer zuordnen</button>`:''}</div>`;
}
const doorQ=d=>[d.nr,d.name,d.floor,d.room,d.type,d.fire,d.maker].join(' ').toLowerCase();
const doorLabel=(d,extra)=>`<span class="r1"><span class="nr">${esc(d.nr)}</span> ${esc(d.name||'Ohne Bezeichnung')}</span><br><span class="r2">${esc([d.floor,d.room,needsZul(d)?d.fire:'',d.maker].filter(Boolean).join(' · '))}${extra?' · '+esc(extra):''}</span>`;
function updatePickCounts(){
  document.querySelectorAll('[data-cnt-for]').forEach(c=>{c.textContent=document.querySelectorAll(`#${c.dataset.cntFor} .pick[aria-checked="true"]`).length+' zugeordnet';});
}
function docSheet(x){
  const ds=doorsOf().sort(byNr),its=itemsOf().sort((a,b)=>ITEM_CATS.indexOf(a.cat)-ITEM_CATS.indexOf(b.cat)||a.name.localeCompare(b.name,'de'));
  const doorRows=ds.map(d=>{const on=x.doorIds.includes(d.id),via=!on&&itemsOfDoor(d).find(i=>x.itemIds.includes(i.id));return pickRow('docDoor',x.id,d.id,on,doorLabel(d,via?`über Anbauteil „${via.name}“`:''),doorQ(d));}).join('');
  const itemRows=its.map(i=>pickRow('docItem',x.id,i.id,x.itemIds.includes(i.id),`<span class="r1">${esc(i.name)}</span><br><span class="r2">${esc(i.cat)} · ${i.doorIds.length} ${i.doorIds.length===1?'Tür':'Türen'}</span>`,(i.name+' '+i.cat).toLowerCase())).join('');
  openSheet(`<div class="dochead"><button class="docprev" data-act="viewDoc" data-id="${x.id}" aria-label="Dokument ansehen"><img src="${x.thumb}" alt=""></button><div style="min-width:0"><span class="badge dc-${x.cat}">${DOC_CAT[x.cat]}</span><h2>${esc(x.name)}</h2><p class="sub" style="margin-bottom:10px">${esc([x.nr,x.valid?'gültig bis '+fmtDate(x.valid):'',x.pages>1?x.pages+' Seiten':''].filter(Boolean).join(' · '))}${x.valid&&daysUntil(x.valid)<0?' <span class="badge due">abgelaufen</span>':''}<br>hochgeladen ${esc(fmtDate(x.created))}${x.user?' von '+esc(x.user):''}</p>
      <div class="btnrow"><button class="btn primary" data-act="viewDoc" data-id="${x.id}">Ansehen</button><button class="btn" data-act="dlDoc" data-id="${x.id}">Herunterladen</button><button class="btn" data-act="newVersion" data-id="${x.id}">${ICON.upload}Neue Fassung</button></div></div></div>
    <h3>Türen <span class="cnt" data-cnt-for="pickDoors" style="font-weight:500;text-transform:none;letter-spacing:0;color:var(--muted)"></span></h3>
    <p class="editing-note" style="margin:0 0 8px">Tippen ordnet zu oder löst. Mit dem Filter, z. B. „T30“, lassen sich alle passenden Türen auf einmal zuordnen.</p>
    ${ds.length?pickSearch('pickDoors','Filtern, z. B. T30, EG, Hörmann'):''}
    <div class="rowlist" id="pickDoors">${doorRows||'<div class="note">Noch keine Türen im Projekt.</div>'}</div>
    <h3>Anbauteile <span class="cnt" data-cnt-for="pickItems" style="font-weight:500;text-transform:none;letter-spacing:0;color:var(--muted)"></span></h3>
    <p class="editing-note" style="margin:0 0 8px">Gilt dann für alle Türen, an denen das Anbauteil verbaut ist. Typisch für Datenblätter.</p>
    <div class="rowlist" id="pickItems">${itemRows||'<div class="note">Noch keine Anbauteile im Projekt.</div>'}</div>
    <h3>Angaben</h3>
    <form id="docForm" class="form" autocomplete="off" data-id="${x.id}">
      <div class="field"><label for="dc_cat">Art</label><select id="dc_cat">${DOC_ORDER.map(k=>`<option value="${k}" ${x.cat===k?'selected':''}>${DOC_CAT[k]}</option>`).join('')}</select></div>
      <div class="field"><label for="dc_name">Bezeichnung</label><input id="dc_name" value="${esc(x.name)}" required></div>
      <div class="field"><label for="dc_nr">Nummer / Zeichen</label><input id="dc_nr" value="${esc(x.nr||'')}"></div>
      <div class="field"><label for="dc_valid">Gültig bis</label><input id="dc_valid" type="date" value="${esc(x.valid||'')}"></div>
      <label class="tick" style="grid-column:1/-1"><input id="dc_pub" type="checkbox" ${x.pub?'checked':''}> Auf der Kurzseite hinter dem QR-Code zeigen</label>
      ${docVersions(x)}
      <div class="formbar" style="grid-column:1/-1;margin-top:0">${sheetState.delDoc?`<button type="button" class="btn accent" data-act="doDelDoc" data-id="${x.id}">Ins Archiv legen</button>`:`<button type="button" class="btn ghost danger" data-act="askDelDoc" data-id="${x.id}">Archivieren</button>`}<span class="spacer"></span><button type="submit" class="btn primary">Angaben speichern</button></div>
    </form>`,'Dokument');
  updatePickCounts();
}
// Dokumente oder Anbauteile einer oder mehreren Türen zuordnen
function pickerSheet(kind,ids){
  const ts=ids.map(door).filter(Boolean);if(!ts.length)return;
  const st=has=>{const n=ts.filter(has).length;return n===0?'false':n===ts.length?'true':'mixed';};
  const who=ts.length===1?`${ts[0].nr} · ${ts[0].name||'Ohne Bezeichnung'}`:`${ts.length} Türen: ${ts.slice(0,8).map(d=>d.nr).join(', ')}${ts.length>8?' …':''}`;
  const B=ts.map(d=>d.id).join(',');
  const multi=ts.length>1?'<p class="editing-note" style="margin:0 0 8px">Gestrichelt = nur einem Teil der Auswahl zugeordnet. Tippen ordnet allen zu.</p>':'';
  if(kind==='docs'){
    const groups=DOC_ORDER.map(c=>{const l=docsOf().filter(x=>x.cat===c).sort((a,b)=>a.name.localeCompare(b.name,'de'));return l.length?`<div class="dgroup">${DOC_CAT_PL[c]}</div>`+l.map(x=>{const n=doorsOfDoc(x).length;return pickRow('docDoor',x.id,B,st(d=>x.doorIds.includes(d.id)),`<span class="r1">${esc(x.name)}</span><br><span class="r2">${esc([x.nr,`${n} ${n===1?'Tür':'Türen'}`].filter(Boolean).join(' · '))}</span>`,(x.name+' '+x.nr+' '+DOC_CAT[x.cat]).toLowerCase());}).join(''):'';}).join('');
    openSheet(`<h2>Dokumente zuordnen</h2><p class="sub">${esc(who)}</p>${multi}${docsOf().length?pickSearch('pickList','Dokument suchen …',false):''}
      <div class="rowlist" id="pickList">${groups||'<div class="note">Noch keine Dokumente im Projekt. Lade das erste hoch, es wird direkt zugeordnet.</div>'}</div>
      <div class="formbar"><button class="btn" data-act="newDocFor" data-ids="${B}">${ICON.upload}Neues Dokument hochladen</button><button class="btn primary" data-act="closeSheet">Fertig</button></div>`,'Dokumente zuordnen');
  }else{
    const groups=ITEM_CATS.map(c=>{const l=itemsOf().filter(i=>i.cat===c).sort((a,b)=>a.name.localeCompare(b.name,'de'));return l.length?`<div class="dgroup">${esc(c)}</div>`+l.map(i=>pickRow('itemDoor',i.id,B,st(d=>i.doorIds.includes(d.id)),`<span class="r1">${esc(i.name)}</span><br><span class="r2">${i.doorIds.length} ${i.doorIds.length===1?'Tür':'Türen'} · ${itemDocs(i).length?itemDocs(i).length+' Unterlagen':'ohne Datenblatt'}</span>`,(i.name+' '+i.cat).toLowerCase())).join(''):'';}).join('');
    openSheet(`<h2>Anbauteile zuordnen</h2><p class="sub">${esc(who)}</p>${multi}${itemsOf().length?pickSearch('pickList','Anbauteil suchen …',false):''}
      <div class="rowlist" id="pickList">${groups||'<div class="note">Noch keine Anbauteile im Projekt.</div>'}</div>
      <h3>Neues Anbauteil</h3>${newItemForm(B)}
      <div class="formbar"><button class="btn primary" data-act="closeSheet">Fertig</button></div>`,'Anbauteile zuordnen');
  }
}
function newItemForm(ids){
  return `<form id="newItemForm" class="form" autocomplete="off" data-ids="${ids||''}"><div class="field"><label for="ni_cat">Kategorie</label><select id="ni_cat">${ITEM_CATS.map(c=>`<option>${esc(c)}</option>`).join('')}</select></div><div class="field"><label for="ni_name">Produkt / Typ</label><input id="ni_name" required placeholder="z. B. GEZE TS 5000"></div><div class="formbar" style="grid-column:1/-1;margin-top:0"><button class="btn ${ids?'':'primary'}" type="submit">${ICON.plus}${ids?'Anlegen und zuordnen':'Anbauteil anlegen'}</button></div></form>`;
}
function newDocSheet(pre){
  pre=pre||{};sheetState.newDoc=pre;
  const ds=(pre.doorIds||[]).map(door).filter(Boolean),it=(pre.itemIds||[]).map(itemById).filter(Boolean);
  const cat=pre.cat||(ui.dcat!=='alle'?ui.dcat:'zulassung');
  const info=ds.length?`Wird ${ds.length===1?`Tür ${ds[0].nr}`:`${ds.length} Türen`} zugeordnet. Weitere Türen kannst du danach auswählen.`:it.length?`Wird dem Anbauteil „${it[0].name}“ zugeordnet und gilt damit für ${it[0].doorIds.length} ${it[0].doorIds.length===1?'Tür':'Türen'}.`:'Nach dem Hochladen ordnest du das Dokument den Türen zu.';
  openSheet(`<h2>Dokument hochladen</h2><p class="sub">${esc(info)}</p>
    <form id="newDocForm" class="form" autocomplete="off">
      <div class="field" style="grid-column:1/-1"><label for="nd2_file">Datei (PDF oder Bild)</label><input id="nd2_file" type="file" accept="application/pdf,image/*" required></div>
      <div class="field"><label for="nd2_cat">Art</label><select id="nd2_cat">${DOC_ORDER.map(k=>`<option value="${k}" ${k===cat?'selected':''}>${DOC_CAT[k]}</option>`).join('')}</select></div>
      <div class="field"><label for="nd2_name">Bezeichnung</label><input id="nd2_name" placeholder="z. B. Hörmann T30-1 H3"></div>
      <div class="field"><label for="nd2_nr">Nummer / Zeichen</label><input id="nd2_nr" placeholder="z. B. abZ Z-6.20-1938"></div>
      <div class="field"><label for="nd2_valid">Gültig bis</label><input id="nd2_valid" type="date"></div>
      <div class="formbar" style="grid-column:1/-1"><button type="button" class="btn ghost" data-act="closeSheet">Abbrechen</button><button class="btn primary" type="submit">${ICON.upload}Hochladen</button></div>
    </form>`,'Dokument hochladen');
}
async function docViewer(x){
  const pdf=x.mime==='application/pdf';
  openSheet(`<h2>${esc(x.name)}</h2><p class="sub">${esc([DOC_CAT[x.cat],x.nr,x.pages>1?x.pages+' Seiten':''].filter(Boolean).join(' · '))}${x.demo?' · Demo-Dokument ohne echte Datei':''}</p>
    <div class="fileview" id="docPages">${pdf?'<p class="muted" style="padding:12px">PDF wird geladen …</p>':`<img src="${x.src}" alt="${esc(x.name)}">`}</div>
    <div class="btnrow" style="margin-top:12px"><button class="btn" data-act="openDoc" data-id="${x.id}">${ICON.back}Zurück</button><button class="btn" data-act="dlDoc" data-id="${x.id}">Herunterladen</button></div>`,'Dokument ansehen');
  if(!pdf)return;
  const box=$('#docPages');
  try{
    const lib=await loadPdfJs();
    const bin=atob(x.src.slice(x.src.indexOf(',')+1)),bytes=new Uint8Array(bin.length);for(let k=0;k<bin.length;k++)bytes[k]=bin.charCodeAt(k);
    const doc=await lib.getDocument({data:bytes}).promise;
    const W=Math.min(1600,(box.clientWidth||600)*2);box.innerHTML='';
    for(let i=1;i<=Math.min(doc.numPages,40);i++){
      if(!box.isConnected)return;
      const page=await doc.getPage(i),v1=page.getViewport({scale:1}),vp=page.getViewport({scale:W/v1.width});
      const cv=document.createElement('canvas');cv.width=Math.round(vp.width);cv.height=Math.round(vp.height);cv.style.cssText='display:block;width:100%;height:auto;background:#fff;margin-bottom:8px';
      await page.render({canvasContext:cv.getContext('2d'),viewport:vp}).promise;box.appendChild(cv);
    }
    if(doc.numPages>40)box.insertAdjacentHTML('beforeend','<p class="muted" style="padding:8px">Vorschau zeigt die ersten 40 Seiten. Herunterladen für das ganze Dokument.</p>');
  }catch(err){console.error(err);if(box)box.innerHTML='<p class="muted" style="padding:12px">PDF konnte hier nicht angezeigt werden. Über „Herunterladen“ öffnen.</p>';}
}

/* Nutzung: Wartungen und Zustand */
function fieldHtml(f,val,prefix){
  const id=prefix+f.k,v=val??'';
  if(f.opts){
    const opts=f.opts.includes(v)||v===''?f.opts:[v,...f.opts];
    return `<div class="field"><label for="${id}">${esc(f.l)}</label><select id="${id}" name="${f.k}">${opts.map(o=>`<option ${o===v?'selected':''}>${esc(o)}</option>`).join('')}</select></div>`;
  }
  return `<div class="field"><label for="${id}">${esc(f.l)}</label><input id="${id}" name="${f.k}" type="${f.t||'text'}" ${f.t==='number'?'inputmode="numeric"':''} value="${esc(v)}"></div>`;
}

/* Plan */
function currentPlan(){
  const ps=plansOf();
  if(!ps.find(p=>p.id===ui.planId))ui.planId=ps[0]?.id||null;
  return plan(ui.planId);
}
function pinSvg(color){
  return `<svg viewBox="0 0 30 38" aria-hidden="true"><path d="M15 37c-1-3-3-5-5.5-6.5H5a4 4 0 0 1-4-4V5a4 4 0 0 1 4-4h20a4 4 0 0 1 4 4v21.5a4 4 0 0 1-4 4h-4.5C18 32 16 34 15 37z" fill="${color}"/><path d="M14 7.5H19.5a1 1 0 0 1 1 1V23a1 1 0 0 1-1 1H14Z" fill="#fff" fill-opacity=".5"/><path d="M9.5 7.600 16 6V25.5L9.5 23.900Z" fill="#fff" stroke="#fff" stroke-linejoin="round"/><circle cx="14" cy="16" r="1.2" fill="${color}"/></svg>`;
}

/* Tabelle */
function tableRows(){
  const t=ui.t,q=t.q.trim().toLowerCase();
  const list=doorsOf().filter(d=>(!t.status||stateKey(d)===t.status)&&(!t.floor||d.floor===t.floor)&&(!t.fire||d.fire===t.fire)&&(!q||[d.nr,d.name,d.room,d.floor,d.type,d.fire,d.maker,d.hardware,d.task].join(' ').toLowerCase().includes(q)));
  const key=t.sort;
  list.sort((a,b)=>{
    let va,vb;
    if(key==='prio')return byUrgency(a,b)*t.dir;
    if(key==='due'){va=a.due&&isOpen(a)?a.due:'9999';vb=b.due&&isOpen(b)?b.due:'9999';return va.localeCompare(vb)*t.dir||byUrgency(a,b);}
    if(key==='next'){va=nextService(a)?.getTime()??Infinity;vb=nextService(b)?.getTime()??Infinity;return (va-vb)*t.dir;}
    if(key==='status'){va=STATUS_ORDER.indexOf(a.status);vb=STATUS_ORDER.indexOf(b.status);return (va-vb)*t.dir;}
    if(key==='docs')return (docsOfDoor(a).length-docsOfDoor(b).length)*t.dir||byNr(a,b);
    return String(a[key]??'').localeCompare(String(b[key]??''),'de',{numeric:true})*t.dir;
  });
  return list;
}
const TCOLS=[['prio','Priorität'],['nr','Tür-Nr.'],['name','Bezeichnung'],['floor','Geschoss'],['room','Raum'],['type','Türtyp'],['fire','Brandschutz'],['status','Status'],['due','Frist'],['next','Nächste Wartung'],['docs','Dokumentation']];
const tmodeBar=()=>`<div class="sortrow">Tabelle<div class="seg small" role="group" aria-label="Tabellenmodus">${[['view','Ansehen'],['grid','Erfassen']].map(([k,l])=>`<button data-act="tmode" data-k="${k}" aria-pressed="${ui.tmode===k}">${l}</button>`).join('')}</div></div>`;
function tableView(){
  if(ui.tmode==='grid')return gridView();
  const all=doorsOf(),t=ui.t;
  const floors=[...new Set(all.map(d=>d.floor).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'de',{numeric:true}));
  const sel=(id,label,val,opts)=>`<select id="${id}" aria-label="${label}"><option value="">${label}: alle</option>${opts.map(([v,l])=>`<option value="${esc(v)}" ${v===val?'selected':''}>${esc(l)}</option>`).join('')}</select>`;
  return `<div class="toolbar">${tmodeBar()}<label class="search">${ICON.search}<input id="tq" type="search" placeholder="In Tabelle suchen …" value="${esc(t.q)}" autocomplete="off" aria-label="Tabelle durchsuchen"></label>
    <div class="tfilters">${sel('tStatus','Status',t.status,stateOpts())}${sel('tFloor','Geschoss',t.floor,floors.map(f=>[f,f]))}${sel('tFire','Brandschutz',t.fire,FIRE.map(f=>[f,f]))}
    <span class="count num" id="tCount"></span><button class="btn" data-act="xlsx">Excel exportieren</button></div></div>
    <div class="tablewrap"><div class="tscroll"><table><thead><tr>${TCOLS.map(([k,l])=>`<th><button data-act="sort" data-k="${k}" ${t.sort===k?`data-dir="${t.dir>0?'↑':'↓'}"`:''}>${l}</button></th>`).join('')}</tr></thead><tbody id="tbody"></tbody></table></div></div>`;
}
/* Erfassen: Türliste in Tabellenform. Türen und Anbauteile direkt in den Zellen anlegen. */
function gridCats(){const s=new Set([...itemsOf().map(i=>i.cat),...(proj().gridCols||[])]);return ITEM_CATS.filter(c=>s.has(c));}
const gridDoors=()=>{const q=(ui.gq||'').trim().toLowerCase();return doorsOf().filter(d=>!q||doorText(d).includes(q)).sort(byNr);};
const GP=60;
function bulkHtml(){
  const n=ui.sel.size;if(!n)return '';
  return `<div class="bulkbar"><b>${n} ${n===1?'Tür':'Türen'} ausgewählt</b><button class="btn" data-act="bulkDocs">${ICON.docs}Dokumente zuordnen</button><button class="btn" data-act="bulkItems">${ICON.parts}Anbauteile zuordnen</button><button class="btn" data-act="clearSel">Aufheben</button></div>`;
}
function gridLists(){return gridCats().map(c=>`<datalist id="dl-${slug(c)}">${itemsOf().filter(i=>i.cat===c).map(i=>`<option value="${esc(i.name)}">`).join('')}</datalist>`).join('');}
function gridView(){
  ui.sel=new Set([...ui.sel].filter(id=>door(id)?.projectId===proj().id));
  const ds=gridDoors(),cats=gridCats(),free=ITEM_CATS.filter(c=>!cats.includes(c));
  const F=k=>FIELDS.find(f=>f.k===k);
  const cell=(d,k)=>{const f=F(k),v=d[k]??'',lab=`${esc(f.l)} ${esc(d.nr)}`;
    if(f.opts){const opts=f.opts.includes(v)||v===''?f.opts:[v,...f.opts];return `<select data-door="${d.id}" data-f="${k}" aria-label="${lab}">${opts.map(o=>`<option ${o===v?'selected':''}>${esc(o)}</option>`).join('')}</select>`;}
    return `<input data-door="${d.id}" data-f="${k}" ${f.t==='number'?'inputmode="numeric"':''} value="${esc(v)}" aria-label="${lab}" autocomplete="off">`;};
  const pages=Math.max(1,Math.ceil(ds.length/GP));ui.gpage=Math.min(ui.gpage,pages-1);
  const rows=ds.slice(ui.gpage*GP,(ui.gpage+1)*GP).map(d=>{const its=itemsOfDoor(d);return `<tr data-door="${d.id}" class="${ui.sel.has(d.id)?'sel':''}"><td class="cb"><input type="checkbox" data-sel="${d.id}" ${ui.sel.has(d.id)?'checked':''} aria-label="${esc(d.nr)} auswählen"></td>${GRID_F.map(k=>`<td class="c-${k}">${cell(d,k)}</td>`).join('')}${cats.map(c=>`<td class="c-item"><input data-door="${d.id}" data-cat="${esc(c)}" list="dl-${slug(c)}" value="${esc(its.filter(i=>i.cat===c).map(i=>i.name).join('; '))}" placeholder="–" aria-label="${esc(c)} ${esc(d.nr)}" autocomplete="off"></td>`).join('')}<td class="c-docs">${gridDocBtn(d)}</td></tr>`;}).join('');
  return `<div class="toolbar static">${tmodeBar()}
    <div class="tfilters"><button class="btn primary" data-act="gridAdd">${ICON.plus}Zeile / Tür</button><select id="addCol" aria-label="Anbauteil-Spalte hinzufügen"><option value="">+ Anbauteil-Spalte</option>${free.map(c=>`<option>${esc(c)}</option>`).join('')}</select><button class="btn" data-act="importList">${ICON.upload}Excel laden</button><label class="search" style="height:38px;flex:1 1 160px"><input id="gq" type="search" placeholder="Zeilen filtern …" value="${esc(ui.gq||'')}" aria-label="Zeilen filtern"></label><span class="count num">${ds.length} Türen · ${itemsOf().length} Anbauteile</span>${pages>1?`<span class="btnrow"><button class="btn" data-act="gpage" data-k="-1" ${ui.gpage?'':'disabled'} aria-label="Vorherige Seite">‹</button><span class="num" style="align-self:center">${ui.gpage+1} / ${pages}</span><button class="btn" data-act="gpage" data-k="1" ${ui.gpage<pages-1?'':'disabled'} aria-label="Nächste Seite">›</button></span>`:''}</div>
    <div id="bulkbar">${bulkHtml()}</div>
    <p class="editing-note" style="margin:0">Wird sofort gespeichert und protokolliert. Enter springt eine Zeile tiefer. In Anbauteil-Spalten Produkt eintragen, z. B. „GEZE TS 5000“: Neues wird als Objekt angelegt, Bekanntes zugeordnet, mehrere mit „;“ trennen. Zeilen aus Excel lassen sich direkt einfügen.</p></div>
    <div class="tablewrap grid"><div class="tscroll"><table><thead><tr><th class="cb"><input type="checkbox" id="gridAll" aria-label="Alle auswählen" ${ds.length&&ds.every(d=>ui.sel.has(d.id))?'checked':''}></th>${GRID_F.map(k=>`<th>${esc(F(k).l)}</th>`).join('')}${cats.map(c=>`<th class="item">${esc(c)}</th>`).join('')}<th>Dokumente</th></tr></thead>
    <tbody>${rows||`<tr><td colspan="${GRID_F.length+cats.length+2}" class="empty" style="padding:24px">Noch keine Türen. „Zeile / Tür“ legt die erste an, oder Türliste aus Excel in eine Zelle einfügen.</td></tr>`}</tbody></table></div></div>
    <div id="gridLists">${gridLists()}</div>`;
}
function refreshTable(){
  const tb=$('#tbody');if(!tb)return;
  const rows=tableRows();
  tb.innerHTML=rows.length?rows.slice(0,ui.shown).map(d=>{const ns=nextService(d),ss=serviceState(d);const u=urgency(d);return `<tr data-act="open" data-id="${d.id}" tabindex="0"><td>${isOpen(d)&&d.prio==='Dringend'?'<span class="badge urgent">Dringend</span>':isOpen(d)&&d.prio==='Hoch'?'<span class="badge high">Hoch</span>':esc(isOpen(d)?d.prio:'–')}</td><td class="nr">${esc(d.nr)}</td><td class="wrap">${esc(d.name)}</td><td>${esc(d.floor)}</td><td>${esc(d.room)}</td><td>${esc(d.type)}</td><td>${d.fire&&d.fire!=='ohne'?`<span class="badge fire">${esc(d.fire)}</span>`:esc(d.fire||'')}</td><td>${stateTag(d)}</td><td class="num">${u.fd!=null?`${fmtDate(d.due)}${u.fd<0?' <span class="badge due">überfällig</span>':u.fd<=14?' <span class="badge soon">bald</span>':''}`:'–'}</td><td class="num">${ns?fmtDate(ns.toISOString()):'–'}${ss==='due'?' <span class="badge due">fällig</span>':ss==='soon'?' <span class="badge soon">bald</span>':''}</td><td>${(()=>{const n=docsOfDoor(d).length,m=itemsOfDoor(d).length;return `${n||m?`${n} Dok. · ${m} AT`:'–'}${needsZul(d)&&!hasZul(d)?' <span class="badge due">Zulassung fehlt</span>':''}`;})()}</td></tr>`}).join('')+(rows.length>ui.shown?`<tr><td colspan="${TCOLS.length}"><button class="btn" data-act="moreRows">Weitere anzeigen (${rows.length-ui.shown})</button></td></tr>`:'')
    :`<tr><td colspan="${TCOLS.length}" class="empty">Keine Türen für diese Filter.</td></tr>`;
  const c=$('#tCount');if(c)c.textContent=`${rows.length} von ${doorsOf().length} Türen`;
}

function afterRender(){
  refreshTable();
  const ef=$('#editForm');
  if(ef){
    ef.addEventListener('input',e=>{const f=e.target.closest('.field');const d=door(ui.doorId);if(f&&d)f.classList.toggle('changed',String(d[e.target.name]??'')!==e.target.value);});
    ef.addEventListener('change',e=>{const f=e.target.closest('.field');const d=door(ui.doorId);if(f&&d)f.classList.toggle('changed',String(d[e.target.name]??'')!==e.target.value);});
  }
}

/* ---------- Sheets ---------- */
function openSheet(html,label){
  const o=$('#overlay');
  o.innerHTML=`<div class="scrim" data-act="closeSheet"></div><div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(label||'')}"><div class="grab"></div>${html}</div>`;
  o.classList.add('open');applyRights(o);
  const f=o.querySelector('input:not([type=hidden]),select');if(f&&isWide())setTimeout(()=>f.focus(),50);
}
// dirty: im Sheet wurde zugeordnet, Hintergrund beim Schließen neu zeichnen
function closeSheet(){stopScan();const o=$('#overlay'),dirty=sheetState.dirty;o.classList.remove('open');o.innerHTML='';sheetState={};if(dirty&&S)render();}
let sheetState={};
function projectsSheet(){
  const rows=myProjects().map(p=>{const n=(idx().byProject.get(p.id)||[]).length,pl=S.plans.filter(x=>x.projectId===p.id).length;
    return `<button class="row" data-act="switchProject" data-id="${p.id}" role="radio" aria-checked="${p.id===proj().id}"><span class="projicon">${esc(initials(p.name))}</span><span class="rt"><span class="r1">${esc(p.name)}</span><br><span class="r2">${esc(p.place||'')} · ${n} ${n===1?'Tür':'Türen'} · ${pl} ${pl===1?'Plan':'Pläne'}</span></span><span class="tag ph-${p.phase}">${PHASES[p.phase]}</span>${p.id===proj().id?ICON.check:''}</button>`}).join('');
  const cp=proj();
  const phaseSel=`<h3>Phase von „${esc(cp.name)}“</h3><div class="phases" role="radiogroup" aria-label="Projektphase">${PHASE_ORDER.map((k,i)=>`<button class="phase" data-act="setPhase" data-k="${k}" role="radio" aria-checked="${cp.phase===k}"><span class="pi num">${i+1}</span><span class="pt">${PHASES[k]}</span><span class="ph">${PHASE_HINT[k]}</span></button>`).join('')}</div>`;
  const install=installSection();
  openSheet(`<h2>Projekte</h2><p class="sub">Du siehst die Projekte, an denen du beteiligt bist.</p>
    <div class="rowlist" role="radiogroup">${rows}</div>
    ${phaseSel}
    ${projectTools()}
    <h3>Neues Projekt</h3>
    <form id="newProject" class="form" autocomplete="off"><div class="field"><label for="np_name">Projektname</label><input id="np_name" required placeholder="z. B. Klinikum Nord"></div><div class="field"><label for="np_place">Gebäude / Ort</label><input id="np_place" placeholder="z. B. Bettenhaus B · Erding"></div><div class="field"><label for="np_phase">Phase</label><select id="np_phase">${PHASE_ORDER.map(k=>`<option value="${k}">${PHASES[k]}</option>`).join('')}</select></div><div class="formbar" style="grid-column:1/-1;margin-top:0"><button class="btn primary" type="submit">${ICON.plus}Projekt anlegen</button></div></form>
    <h3>Daten auf diesem Gerät</h3>
    <p class="note">Vorführversion: Alles liegt nur in diesem Browser. Eine Anmeldung und der Abgleich zwischen Geräten kommen erst mit dem Server.</p>
    <div class="btnrow" style="margin-top:10px"><button class="btn" data-act="exportJson">Sicherung exportieren</button><button class="btn" data-act="importJson">Sicherung importieren</button>${sheetState.reset?`<button class="btn accent" data-act="doReset">Wirklich alles zurücksetzen</button>`:`<button class="btn ghost danger" data-act="askReset">Demo-Daten zurücksetzen</button>`}</div>
    ${install}`,'Projekte');
}
function newDoorSheet(pos){
  const p=pos?plan(pos.planId):null;
  const nr=suggestNr(p);
  const v={nr,name:'',floor:p?p.name:'',room:'',type:TYPES[0],fire:'ohne',task:'',prio:'Normal',due:''};
  const f=['nr','name','floor','room','type','fire','task','prio','due'].map(k=>FIELDS.find(x=>x.k===k));
  openSheet(`<h2>Neue Tür</h2><p class="sub">${p?`Position im Plan „${esc(p.name)}“ gesetzt. Die Tür wird direkt in die Türliste übernommen.`:'Die Tür wird in die Türliste übernommen. Im Plan kannst du sie später platzieren.'}</p>
    <form id="newDoor" class="form" autocomplete="off">${f.map(x=>fieldHtml(x,v[x.k],'nd_')).join('')}
    <div class="field"><label for="nd_status">Status</label><select id="nd_status" name="status">${STATUS_ORDER.map(k=>`<option value="${k}">${STATUS[k]}</option>`).join('')}</select></div>
    <div class="formbar" style="grid-column:1/-1"><button type="button" class="btn ghost" data-act="closeSheet">Abbrechen</button><button class="btn primary" type="submit">Tür anlegen</button></div></form>`,'Neue Tür');
}
function suggestNr(p){
  const tag=p?p.name.replace(/\./g,'').replace(/[^A-Za-z0-9]/g,'').toUpperCase().slice(0,4):'';
  const prefix=tag?`T-${tag}-`:'T-';
  let max=0;doorsOf().forEach(d=>{if(String(d.nr).startsWith(prefix)){const m=String(d.nr).slice(prefix.length).match(/^(\d+)/);if(m)max=Math.max(max,+m[1]);}});
  return prefix+String(max+1).padStart(2,'0');
}

/* ---------- Installation ---------- */
let deferredPrompt=null;
const isStandalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const isIOS=()=>/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
function installHint(){
  if(isStandalone()||lsGet('dk.installDismissed'))return '';
  if(deferredPrompt)return `<div class="installbar"><span class="it"><b>doorku</b> als App auf diesem Gerät installieren</span><button class="btn primary" data-act="install">Installieren</button><button class="iconbtn" data-act="dismissInstall" aria-label="Hinweis ausblenden">${ICON.close}</button></div>`;
  if(isIOS()&&location.protocol==='https:'&&window.top===window)return `<div class="installbar"><span class="it">Als App nutzen: <b>Teilen</b> antippen, dann „Zum Home-Bildschirm“.</span><button class="iconbtn" data-act="dismissInstall" aria-label="Hinweis ausblenden">${ICON.close}</button></div>`;
  return '';
}
function installSection(){
  if(isStandalone())return `<h3>App</h3><p class="note">doorku läuft als installierte App und funktioniert auch ohne Internet.</p>`;
  if(deferredPrompt)return `<h3>App</h3><div class="btnrow"><button class="btn primary" data-act="install">doorku installieren</button></div>`;
  if(isIOS())return `<h3>App</h3><p class="note">Auf iPhone/iPad: In Safari auf <b>Teilen</b> tippen und „Zum Home-Bildschirm“ wählen.</p>`;
  return `<h3>App</h3><p class="note">In Chrome oder Edge über das Menü „App installieren“ wählen. Auf iPhone/iPad in Safari: Teilen, dann „Zum Home-Bildschirm“.</p>`;
}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredPrompt=e;renderBottom();});
window.addEventListener('appinstalled',()=>{deferredPrompt=null;toast('doorku wurde installiert');renderBottom();});

/* ---------- Toast ---------- */
let toastTimer;
function toast(msg,ms=2600){const t=$('#toast');t.textContent=msg;t.classList.add('show');clearTimeout(toastTimer);if(ms)toastTimer=setTimeout(()=>t.classList.remove('show'),ms);}

/* ---------- Aktionen ---------- */
function openDoor(id,keep){
  if(!keep)ui.atab='blick';remember(id);
  ui.doorId=id;ui.editing=false;ui.confirm=null;
  if(isWide()){ui.pane='detail';lsSet('dk.pane','detail');}
  else ui.phoneDetail=true;
  render();
  const v=document.querySelector('#pane .view, main > .view');if(v)v.scrollTop=0;
}
const A={
  home(){ui.tab='home';ui.phoneDetail=false;ui.editing=false;ui.placing=null;ui.pendingPos=null;ui.ticketId=null;closeSheet();render();},
  openAny(el){const d=door(el.dataset.id);if(!d)return;ui.pub=null;if(d.projectId!==S.currentProjectId){S.currentProjectId=d.projectId;resetView();save();}firstView();if(el.dataset.tab)ui.atab=el.dataset.tab;openDoor(d.id,!!el.dataset.tab);},
  goProject(el){S.currentProjectId=el.dataset.id;resetView();firstView();if(isWide())ui.doorId=doorsOf().sort(byUrgency)[0]?.id||null;save();render();},
  dashPhase(el){ui.dphase=el.dataset.k;lsSet('dk.dphase',ui.dphase);if(ui.dproj!=='alle'&&ui.dphase!=='alle'&&S.projects.find(p=>p.id===ui.dproj)?.phase!==ui.dphase)ui.dproj='alle';render();},
  dashView(el){openStart(el.dataset.k);render();const sc=$('#dashScroll');if(sc)sc.scrollTop=0;},
  dashKpi(el){ui.dkpi=ui.dkpi===el.dataset.k?null:el.dataset.k;refreshDash();},
  dashReset(){ui.dproj='alle';ui.dsq='';ui.dkpi=null;ui.dphase='alle';lsSet('dk.dphase','alle');render();},
  setPhase(el){const p=proj(),k=el.dataset.k;if(p.phase===k)return;p.phase=k;if(ui.tab!=='home')firstView();else ui.dview=startView();save();projectsSheet();render();toast(`${p.name}: Phase „${PHASES[k]}“`);},
  listSort(el){ui.sort=el.dataset.k;lsSet('dk.sort',ui.sort);render();},
  tab(el){ui.tab=el.dataset.k;ui.phoneDetail=false;ui.editing=false;ui.placing=null;ui.pendingPos=null;lsSet('dk.tab',ui.tab);render();},
  pane(el){ui.pane=el.dataset.k;ui.placing=null;ui.pendingPos=null;if(ui.pane!=='detail')ui.editing=false;lsSet('dk.pane',ui.pane);render();},
  status(el){ui.status=el.dataset.k;refreshList();},
  open(el){openDoor(el.dataset.id);},
  back(){ui.phoneDetail=false;ui.editing=false;ui.confirm=null;render();},
  cycle(){
    const d=door(ui.doorId);if(!d)return;
    const old=d.status,nx=STATUS_ORDER[(STATUS_ORDER.indexOf(old)+1)%STATUS_ORDER.length];
    d.status=nx;log(d,'status',`Status geändert: „${STATUS[old]}“ → „${STATUS[nx]}“`);save();render();toast(`Status: ${STATUS[nx]}`);
  },
  edit(){ui.editing=true;render();},
  cancelEdit(){ui.editing=false;render();},
  setCond(el){const d=door(ui.doorId);if(!d||d.condition===el.dataset.k)return;const o=d.condition;d.condition=el.dataset.k;log(d,'change',`Zustand geändert: „${o||'–'}“ → „${d.condition}“`);save();render();toast(`Zustand: ${d.condition}`);},
  partCycle(el){const d=door(el.dataset.door),x=d?.parts.find(p=>p.id===el.dataset.id);if(!x)return;const o=x.state,n=PART_STATES[(PART_STATES.indexOf(o)+1)%PART_STATES.length];if((n==='montiert'&&partsBefore(d,x).length)||(o==='montiert'&&partsAfter(d,x).length)){orderSheet(d,x);return;}x.state=n;if(n==='montiert')x.date=today();log(d,'change',`Teil „${partName(x)}“: ${PART_STATE[o]} → ${PART_STATE[n]}`);save();render();},
  partsDefault(){const d=door(ui.doorId);if(!d)return;d.parts=defaultParts(d);log(d,'change',`Teileliste angelegt (${d.parts.length} Positionen)`);save();render();},
  partsDefaultFor(el){const d=door(el.dataset.id);if(!d)return;d.parts=defaultParts(d);log(d,'change',`Teileliste angelegt (${d.parts.length} Positionen)`);save();render();},
  partFilter(el){ui.partState=el.dataset.k;render();},
  planDoor(el){ui.doorId=el.dataset.id;A.showOnPlan();},
  showOnPlan(){
    const d=door(ui.doorId);if(!d||!d.planId)return;
    ui.planId=d.planId;ui.ticketId=d.id;ui.zoom=Math.max(ui.zoom,1.6);
    if(isWide())ui.pane='plan';else{ui.tab='plan';ui.phoneDetail=false;}
    render();centerOn(d);
  },
  placeExisting(){
    const d=door(ui.doorId);if(!d)return;
    if(!plansOf().length){toast('Lade zuerst einen Plan hoch');}
    ui.placing={doorId:d.id};ui.ticketId=null;
    if(isWide())ui.pane='plan';else{ui.tab='plan';ui.phoneDetail=false;}
    render();
  },
  movePin(el){ui.placing={doorId:el.dataset.id};ui.ticketId=null;render();},
  startPlacing(){ui.placing={doorId:null};ui.ticketId=null;render();},
  cancelPlacing(){ui.placing=null;ui.pendingPos=null;render();},
  pin(el){if(ui.placing)return;ui.ticketId=el.dataset.id===ui.ticketId?null:el.dataset.id;render();},
  closeTicket(){ui.ticketId=null;render();},
  plan(el){ui.planId=el.dataset.id;ui.ticketId=null;ui.zoom=1;render();},
  zoomIn(){setZoom(ui.zoom*1.35);},
  zoomOut(){setZoom(ui.zoom/1.35);},
  zoomFit(){setZoom(1);},
  upload(){$('#planFile').click();},
  planMenu(){sheetState={};planMenuSheet();},
  newDoorList(){ui.pendingPos=null;newDoorSheet(null);},
  sort(el){const k=el.dataset.k;if(ui.t.sort===k)ui.t.dir*=-1;else{ui.t.sort=k;ui.t.dir=1;}render();},
  sheetProjects(){sheetState={};projectsSheet();},
  sheetUsers(){usersSheet();},
  closeSheet(){closeSheet();},
  switchProject(el){S.currentProjectId=el.dataset.id;resetView();firstView();save();closeSheet();render();toast(`Projekt: ${proj().name}`);},
  switchUser(el){S.currentUserId=el.dataset.id;touch();const l=myProjects();if(l.length&&!l.includes(proj())){S.currentProjectId=l[0].id;}resetView();ui.tab='home';ui.fq='';ui.report=false;ui.dproj='alle';ui.dview=startView();ui.editing=false;save();closeSheet();render();toast(`Ansicht als ${me().name}: ${SVIEWS[ui.dview].l}`);},
  exportJson(){download(JSON.stringify(S),`doorku-sicherung-${dateOnly(new Date().toISOString())}.json`,'application/json');},
  importJson(){$('#importFile').click();},
  askReset(){sheetState.reset=true;projectsSheet();},
  doReset(){S=migrate(seed());ui.tab='home';ui.dview=null;ui.seen={};resetView();save();closeSheet();render();toast('Demo-Daten wiederhergestellt');},
  async install(){if(!deferredPrompt)return;deferredPrompt.prompt();try{await deferredPrompt.userChoice}catch(e){}deferredPrompt=null;renderBottom();},
  dismissInstall(){lsSet('dk.installDismissed','1');renderBottom();},
  // Dokumente und Anbauteile
  dmode(el){ui.dmode=el.dataset.k;ui.dq='';render();},
  dcat(el){ui.dcat=el.dataset.k;refreshDocs();},
  newDoc(){sheetState={};newDocSheet({});},
  newItem(){sheetState={};openSheet(`<h2>Anbauteil anlegen</h2><p class="sub">Ein Anbauteil ist ein Produkt oder Typ, z. B. ein Obentürschließer. Es wird einmal angelegt, bekommt seine Datenblätter und wird allen Türen zugeordnet, an denen es verbaut ist.</p>${newItemForm('')}<p class="note" style="margin-top:14px">Viele Anbauteile auf einmal: Tabelle, Modus „Erfassen“.</p>`,'Anbauteil anlegen');},
  newDocFor(el){const ids=(el.dataset.ids||'').split(',').filter(Boolean);const dirty=sheetState.dirty;sheetState={dirty};newDocSheet({doorIds:ids});},
  newDocForItem(el){const dirty=sheetState.dirty;sheetState={dirty};newDocSheet({itemIds:[el.dataset.id],cat:'datenblatt'});},
  openDoc(el){const x=docById(el.dataset.id);if(!x)return;sheetState={dirty:sheetState.dirty};docSheet(x);},
  openItem(el){const i=itemById(el.dataset.id);if(!i)return;sheetState={dirty:sheetState.dirty};itemSheet(i);},
  viewDoc(el){const x=docById(el.dataset.id);if(x)docViewer(x);},
  pickDocs(el){sheetState={};pickerSheet('docs',[el.dataset.id||ui.doorId]);},
  pickItems(el){sheetState={};pickerSheet('items',[el.dataset.id||ui.doorId]);},
  bulkDocs(){sheetState={};pickerSheet('docs',[...ui.sel]);},
  bulkItems(){sheetState={};pickerSheet('items',[...ui.sel]);},
  clearSel(){ui.sel.clear();render();},
  pick(el){
    const k=el.dataset.k,on=el.getAttribute('aria-checked')!=='true',bs=el.dataset.b.split(',');
    if(k==='docDoor'){const x=docById(el.dataset.a);bs.forEach(id=>{const d=door(id);if(x&&d)linkDocDoor(x,d,on);});}
    if(k==='itemDoor'){const i=itemById(el.dataset.a);bs.forEach(id=>{const d=door(id);if(i&&d)linkItemDoor(i,d,on);});}
    if(k==='docItem'){const x=docById(el.dataset.a),i=itemById(bs[0]);if(x&&i)linkDocItem(x,i,on);}
    el.setAttribute('aria-checked',String(on));sheetState.dirty=true;save();updatePickCounts();
  },
  pickAll(el){
    const rows=[...document.querySelectorAll(`#${el.dataset.list} .pick`)].filter(r=>!r.hidden&&r.getAttribute('aria-checked')!=='true');
    rows.forEach(r=>A.pick(r));toast(rows.length?`${rows.length} zusätzlich zugeordnet`:'Alle Treffer sind schon zugeordnet');
  },
  unlinkDoc(el){const x=docById(el.dataset.doc),d=door(el.dataset.door);if(x&&d&&linkDocDoor(x,d,false)){save();render();toast('Dokument gelöst');}},
  unlinkItem(el){const i=itemById(el.dataset.item),d=door(el.dataset.door);if(i&&d&&linkItemDoor(i,d,false)){save();render();toast('Anbauteil gelöst');}},
  askDelDoc(el){sheetState.delDoc=true;docSheet(docById(el.dataset.id));},
doDelDoc(el){const x=docById(el.dataset.id);if(!x)return;x.archived=true;x.doorIds.forEach(id=>{const d=door(id);if(d)log(d,'change',`${DOC_CAT[x.cat]} „${x.name}“ archiviert`);});save();closeSheet();render();toast('Dokument archiviert, die Datei bleibt erhalten');},
  // Tabelle erfassen
  tmode(el){ui.tmode=el.dataset.k;lsSet('dk.tmode',ui.tmode);render();},
  toGrid(){ui.tmode='grid';lsSet('dk.tmode','grid');closeSheet();if(isWide()){ui.pane='table';lsSet('dk.pane','table');}else{ui.tab='table';ui.phoneDetail=false;}render();},
  gridAdd(){
    const d=newDoorObj({nr:suggestNr(null)});d.history.push({ts:new Date().toISOString(),user:me().name,kind:'create',text:'Tür angelegt in der Tabelle'});
    S.doors.push(d);save();render();
    const el=document.querySelector(`.grid input[data-door="${d.id}"][data-f="name"]`);if(el){el.focus();el.scrollIntoView({block:'nearest',inline:'nearest'});}
  },
};
function resetView(){ui.shown=60;ui.gpage=0;ui.gq='';ui.sel=new Set();ui.dq='';ui.dcat='alle';ui.doorId=null;ui.phoneDetail=false;ui.editing=false;ui.planId=null;ui.ticketId=null;ui.placing=null;ui.pendingPos=null;ui.confirm=null;ui.zoom=1;ui.q='';ui.status='alle';ui.t.q='';ui.t.status=ui.t.floor=ui.t.fire='';}
const slug=s=>s.toLowerCase().replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
function setZoom(z){
  const vp=$('#vp');const old=ui.zoom;ui.zoom=Math.min(5,Math.max(1,z));
  const c=$('#canvas');if(!c||!vp)return;
  const cx=(vp.scrollLeft+vp.clientWidth/2)/vp.scrollWidth,cy=(vp.scrollTop+vp.clientHeight/2)/vp.scrollHeight;
  c.style.width=`calc(${ui.zoom*100}% - 32px)`;
  vp.scrollLeft=cx*vp.scrollWidth-vp.clientWidth/2;vp.scrollTop=cy*vp.scrollHeight-vp.clientHeight/2;
  if(old===ui.zoom&&z>old)toast('Maximale Vergrößerung');
}
function centerOn(d){
  requestAnimationFrame(()=>{const vp=$('#vp'),c=$('#canvas');if(!vp||!c)return;
    vp.scrollLeft=c.offsetLeft+c.offsetWidth*d.x/100-vp.clientWidth/2;vp.scrollTop=c.offsetTop+c.offsetHeight*d.y/100-vp.clientHeight/2;});
}

/* Klicks (Event-Delegation) */
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-act]');
  if(el&&A[el.dataset.act]){e.preventDefault();if(!allowed(el.dataset.act)){toast(denyText());return;}A[el.dataset.act](el,e);return;}
  const c=e.target.closest('#canvas');
  if(c&&ui.placing){
    const r=c.getBoundingClientRect();
    const x=Math.round((e.clientX-r.left)/r.width*1000)/10,y=Math.round((e.clientY-r.top)/r.height*1000)/10;
    const p=currentPlan();if(!p)return;
    if(ui.placing.doorId){
      const d=door(ui.placing.doorId);
      const moved=d.planId===p.id;
      d.planId=p.id;d.x=x;d.y=y;log(d,'change',moved?`Pin im Plan „${p.name}“ verschoben`:`Im Plan „${p.name}“ platziert`);
      ui.placing=null;ui.ticketId=d.id;save();render();toast(`${d.nr} ${moved?'verschoben':'platziert'}`);
    }else{
      ui.pendingPos={planId:p.id,x,y};ui.placing=null;render();newDoorSheet(ui.pendingPos);
    }
  }
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){if($('#overlay').classList.contains('open')){closeSheet();ui.pendingPos=null;render();}else if(ui.placing){A.cancelPlacing();}else if(ui.ticketId){A.closeTicket();}}
  if(e.key==='Enter'&&e.target.matches('tr[data-act]'))(A[e.target.dataset.act]||A.open)(e.target);
  if(e.key==='Enter'&&e.target.closest?.('.grid td')&&e.target.type!=='checkbox'){
    e.preventDefault();const td=e.target.closest('td'),tr=td.parentElement,i=[...tr.children].indexOf(td);
    const nx=(e.shiftKey?tr.previousElementSibling:tr.nextElementSibling)?.children[i]?.querySelector('input,select');
    if(nx){nx.focus();nx.select?.();}else e.target.blur();
  }
});
// Zeilen aus Excel oder einer anderen Tabelle einfügen: ab der Zelle nach rechts und unten, fehlende Türen werden angelegt
document.addEventListener('paste',e=>{
  const t=e.target;if(!t.closest?.('.grid td')||t.type==='checkbox')return;
  const txt=(e.clipboardData?.getData('text/plain')||'').replace(/\r/g,'').replace(/\n+$/,'');
  if(!/[\t\n]/.test(txt))return;
  e.preventDefault();
  const cols=[...GRID_F.map(k=>({k})),...gridCats().map(c=>({cat:c}))];
  const td=t.closest('td'),tr=td.closest('tr'),ci=[...tr.children].indexOf(td)-1,ds=gridDoors();
  let ri=ds.findIndex(d=>d.id===tr.dataset.door),made=0,rows=0,newItems=0;if(ri<0)ri=ds.length;
  txt.split('\n').forEach((line,r)=>{
    const cells=line.split('\t');if(!cells.some(c=>c.trim()))return;
    let d=ds[ri+r],fresh=false;
    if(!d){d=newDoorObj({nr:suggestNr(null)});d.history.push({ts:new Date().toISOString(),user:me().name,kind:'create',text:'Tür angelegt aus eingefügter Tabelle'});S.doors.push(d);made++;fresh=true;}
    cells.forEach((v,j)=>{const c=cols[ci+j];if(!c)return;if(c.k){if(c.k==='nr'&&!v.trim())return;setDoorField(d,c.k,v,fresh);}else newItems+=setDoorItems(d,c.cat,v).created.length;});
    rows++;
  });
  save();render();toast(`${rows} ${rows===1?'Zeile':'Zeilen'} übernommen${made?`, ${made} ${made===1?'Tür':'Türen'} neu`:''}${newItems?`, ${newItems} Anbauteile neu`:''}`,3600);
});
document.addEventListener('input',e=>{
  const id=e.target.id;
  if(id==='q'){ui.q=e.target.value;ui.shown=60;refreshList();}
  if(id==='fq'){ui.fq=e.target.value;const b=$('#findBody');if(b){b.innerHTML=homeBody();applyRights(b);}}
  if(id==='gq'){ui.gq=e.target.value;ui.gpage=0;clearTimeout(ui.gt);ui.gt=setTimeout(()=>{render();const g=$('#gq');if(g){g.focus();g.setSelectionRange(g.value.length,g.value.length);}},250);}
  if(id==='tq'){ui.t.q=e.target.value;refreshTable();}
  if(id==='dq'){ui.dq=e.target.value;refreshDocs();}
  if(id==='dsq'){ui.dsq=e.target.value;refreshDash();}
  const pq=e.target.dataset?.pickq;
  if(pq){const q=e.target.value.trim().toLowerCase();document.querySelectorAll(`#${pq} .pick`).forEach(r=>{r.hidden=!!q&&!r.dataset.q.includes(q);});}
});
document.addEventListener('change',e=>{
  const id=e.target.id;
  if(id==='dProj'){ui.dproj=e.target.value;refreshDash();return;}
  if(id==='tStatus'){ui.t.status=e.target.value;refreshTable();}
  if(id==='tFloor'){ui.t.floor=e.target.value;refreshTable();}
  if(id==='tFire'){ui.t.fire=e.target.value;refreshTable();}
  if(id==='nd2_file'){const f=e.target.files[0],n=$('#nd2_name');if(f&&n&&!n.value)n.value=f.name.replace(/\.[^.]+$/,'').replace(/[_]+/g,' ');}
  if(id==='addCol'&&e.target.value){const p=proj();p.gridCols=[...new Set([...(p.gridCols||[]),e.target.value])];save();render();return;}
  if(id==='gridAll'){gridDoors().forEach(d=>e.target.checked?ui.sel.add(d.id):ui.sel.delete(d.id));render();return;}
  const t=e.target;
  if(t.dataset?.sel){t.checked?ui.sel.add(t.dataset.sel):ui.sel.delete(t.dataset.sel);t.closest('tr').classList.toggle('sel',t.checked);$('#bulkbar').innerHTML=bulkHtml();return;}
  if(t.closest?.('.grid')&&t.dataset.door){
    const d=door(t.dataset.door);if(!d)return;
    if(t.dataset.f){if(setDoorField(d,t.dataset.f,t.value)){save();if(isWide())refreshList();toast(`${d.nr}: gespeichert`,1200);}}
    if(t.dataset.cat){
      const r=setDoorItems(d,t.dataset.cat,t.value);
      t.value=itemsOfDoor(d).filter(i=>i.cat===t.dataset.cat).map(i=>i.name).join('; ');
      if(r.changed){save();$('#gridLists').innerHTML=gridLists();const b=t.closest('tr').querySelector('.c-docs');if(b)b.innerHTML=gridDocBtn(d);
        toast(r.created.length?`Anbauteil „${r.created.map(i=>i.name).join('“, „')}“ neu angelegt und ${d.nr} zugeordnet`:`${d.nr}: ${t.dataset.cat} zugeordnet`,r.created.length?3200:1400);}
    }
  }
});
document.addEventListener('submit',e=>{
  e.preventDefault();
  const f=e.target;
  if(FORM_RIGHT[f.id]&&!can(FORM_RIGHT[f.id])){toast(denyText());return;}
  if(SUB[f.id]){SUB[f.id](f);return;}
  if(f.id==='editForm'){
    const d=door(ui.doorId);if(!d)return;
    let n=0;
    FIELDS.forEach(fd=>{
      const el=f.elements[fd.k];if(!el)return;
      let nv=el.value.trim();const ov=d[fd.k]??'';
      if(fd.t==='number'&&nv!=='')nv=Number(nv);
      if(String(nv)!==String(ov)){
        const show=v=>fd.t==='date'?(fmtDate(v)||'–'):(v===''||v==null?'–':v);
        log(d,'change',`${fd.l} geändert: „${show(ov)}“ → „${show(nv)}“`);d[fd.k]=nv;n++;
      }
    });
    ui.editing=false;save();render();toast(n?`${n} ${n===1?'Änderung':'Änderungen'} gespeichert und protokolliert`:'Keine Änderungen');
  }
  if(f.id==='partForm'){
    const d=door(ui.doorId);const n=$('#partName').value.trim();if(!d||!n)return;
    const qty=Math.max(1,parseInt($('#partQty').value,10)||1);
    d.parts.push({id:uid(),name:n,qty,state:'offen'});log(d,'change',`Teil „${n}“${qty>1?` (× ${qty})`:''} zur Teileliste hinzugefügt`);save();render();
    setTimeout(()=>$('#partName')?.focus(),0);
  }
  if(f.id==='noteForm'){
    const d=door(ui.doorId);const v=$('#noteInput').value.trim();if(!d||!v)return;
    log(d,'note',v);save();render();toast('Notiz hinzugefügt');
  }
  if(f.id==='newDoor'){
    const v=k=>(f.elements[k]?.value||'').trim();
    const pos=ui.pendingPos;const p=pos?plan(pos.planId):null;
    const d=newDoorObj({nr:v('nr')||suggestNr(p),name:v('name'),floor:v('floor'),room:v('room'),type:v('type'),fire:v('fire'),task:v('task'),prio:v('prio')||'Normal',due:v('due'),status:v('status')||'geplant',planId:p?p.id:null,x:pos?pos.x:null,y:pos?pos.y:null});
    d.history.push({ts:new Date().toISOString(),user:me().name,kind:'create',text:p?`Tür angelegt über Plan „${p.name}“`:'Tür angelegt aus Türliste'});
    S.doors.push(d);ui.pendingPos=null;save();closeSheet();
    if(p){ui.ticketId=d.id;render();}else{openDoor(d.id);}
    toast(`${d.nr} zur Türliste hinzugefügt`);
  }
  if(f.id==='newProject'){
    const name=$('#np_name').value.trim();if(!name)return;
    const p={id:uid(),name,place:$('#np_place').value.trim(),phase:$('#np_phase').value||'planung',gridCols:[],members:[{id:me().id,role:'leitung'}],service:{}};
    S.projects.push(p);S.currentProjectId=p.id;resetView();firstView();save();closeSheet();render();toast(`Projekt „${name}“ angelegt`);
  }
  if(f.id==='newDocForm')submitNewDoc();
  if(f.id==='newItemForm'){
    const cat=$('#ni_cat').value,name=$('#ni_name').value.trim();if(!name)return;
    const ids=(f.dataset.ids||'').split(',').filter(Boolean);
    let i=itemsOf().find(x=>x.cat===cat&&x.name.toLowerCase()===name.toLowerCase());
    if(!i){i=newItem({cat,name});S.items.push(i);}
    ids.forEach(id=>{const d=door(id);if(d)linkItemDoor(i,d,true);});
    save();render();sheetState={dirty:true};
    if(ids.length)pickerSheet('items',ids);else itemSheet(i);
    toast(`Anbauteil „${name}“ ${ids.length?'angelegt und zugeordnet':'angelegt'}`);
  }
  if(f.id==='docForm'){
    const x=docById(f.dataset.id);if(!x)return;
    x.cat=$('#dc_cat').value;x.name=$('#dc_name').value.trim()||x.name;x.nr=$('#dc_nr').value.trim();x.valid=$('#dc_valid').value;x.pub=$('#dc_pub').checked;
    save();render();sheetState={};docSheet(x);toast('Angaben gespeichert');
  }
  if(f.id==='renamePlan'){
    const p=currentPlan();const n=$('#rp_name').value.trim();if(!p||!n)return;
    p.name=n;save();closeSheet();render();toast('Plan umbenannt');
  }
});
$('#overlay').addEventListener('click',e=>{if(e.target.classList.contains('scrim')&&ui.pendingPos){ui.pendingPos=null;render();}});

/* ---------- Plan-Upload (PDF.js lokal unter vendor/) ---------- */
let pdfjsReady=null;
function loadPdfJs(){
  if(window.pdfjsLib)return Promise.resolve(window.pdfjsLib);
  if(pdfjsReady)return pdfjsReady;
  pdfjsReady=new Promise((res,rej)=>{
    const s=document.createElement('script');s.src='vendor/pdf.min.js';
    s.onload=()=>{try{window.pdfjsLib.GlobalWorkerOptions.workerSrc='vendor/pdf.worker.min.js';res(window.pdfjsLib)}catch(e){rej(e)}};
    s.onerror=()=>{pdfjsReady=null;rej(new Error('PDF.js konnte nicht geladen werden'))};
    document.head.appendChild(s);
  });
  return pdfjsReady;
}
async function pdfToPlans(file){
  const lib=await loadPdfJs();
  const pdf=await lib.getDocument({data:await file.arrayBuffer()}).promise;
  const n=Math.min(pdf.numPages,20),out=[];
  const base=file.name.replace(/\.pdf$/i,'');
  for(let i=1;i<=n;i++){
    toast(`PDF wird verarbeitet: Seite ${i} von ${n}`,0);
    const page=await pdf.getPage(i);
    const v1=page.getViewport({scale:1});
    const scale=Math.min(4,2400/Math.max(v1.width,v1.height));
    const vp=page.getViewport({scale});
    const cv=document.createElement('canvas');cv.width=Math.round(vp.width);cv.height=Math.round(vp.height);
    const ctx=cv.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,cv.width,cv.height);
    await page.render({canvasContext:ctx,viewport:vp}).promise;
    out.push({name:n>1?`${base} · S. ${i}`:base,src:cv.toDataURL('image/jpeg',.86),w:cv.width,h:cv.height});
  }
  if(pdf.numPages>20)toast('Nur die ersten 20 Seiten wurden übernommen',4000);
  return out;
}
function imageToPlan(file){
  return new Promise((res,rej)=>{
    const r=new FileReader();
    r.onload=()=>{const img=new Image();img.onload=()=>res([{name:file.name.replace(/\.[^.]+$/,''),src:r.result,w:img.naturalWidth,h:img.naturalHeight}]);img.onerror=rej;img.src=r.result;};
    r.onerror=rej;r.readAsDataURL(file);
  });
}
$('#planFile').addEventListener('change',async e=>{
  const files=[...e.target.files];e.target.value='';if(!files.length)return;
  let added=[];
  for(const f of files){
    try{
      const res=f.type==='application/pdf'||/\.pdf$/i.test(f.name)?await pdfToPlans(f):await imageToPlan(f);
      res.forEach(r=>{const p={id:uid(),projectId:proj().id,created:new Date().toISOString(),...r};S.plans.push(p);added.push(p);});
    }catch(err){console.error(err);toast(`„${f.name}“ konnte nicht gelesen werden`,4000);}
  }
  if(added.length){ui.planId=added[0].id;ui.zoom=1;ui.ticketId=null;save();render();toast(added.length===1?`Plan „${added[0].name}“ hinzugefügt`:`${added.length} Pläne hinzugefügt`);}
});
/* Dokument-Upload: Originaldatei bleibt erhalten, dazu eine kleine Vorschau der ersten Seite */
const isPdfFile=f=>f.type==='application/pdf'||/\.pdf$/i.test(f.name);
function readDataUrl(file){return new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(file);});}
async function makeThumb(file,src){
  const cv=document.createElement('canvas'),W=420;let pages=1;
  if(isPdfFile(file)){
    const lib=await loadPdfJs(),pdf=await lib.getDocument({data:await file.arrayBuffer()}).promise;pages=pdf.numPages;
    const page=await pdf.getPage(1),v1=page.getViewport({scale:1}),vp=page.getViewport({scale:W/v1.width});
    cv.width=Math.round(vp.width);cv.height=Math.round(vp.height);const ctx=cv.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,cv.width,cv.height);
    await page.render({canvasContext:ctx,viewport:vp}).promise;
  }else{
    const img=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=src;});
    const sc=W/(img.naturalWidth||W);cv.width=W;cv.height=Math.max(1,Math.round((img.naturalHeight||W*1.4)*sc));
    const ctx=cv.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,cv.width,cv.height);ctx.drawImage(img,0,0,cv.width,cv.height);
  }
  return {thumb:cv.toDataURL('image/jpeg',.8),pages};
}
async function submitNewDoc(){
  const file=$('#nd2_file')?.files[0];if(!file){toast('Bitte eine Datei wählen');return;}
  if(file.size>25e6){toast('Die Datei ist größer als 25 MB',4000);return;}
  const pre=sheetState.newDoc||{},cat=$('#nd2_cat').value,name=$('#nd2_name').value.trim()||file.name.replace(/\.[^.]+$/,''),nr=$('#nd2_nr').value.trim(),valid=$('#nd2_valid').value;
  toast('Dokument wird gelesen …',0);
  try{
    const src=await readDataUrl(file),{thumb,pages}=await makeThumb(file,src);
    const x={id:uid(),projectId:proj().id,cat,name,nr,valid,src,thumb,mime:isPdfFile(file)?'application/pdf':(file.type||'image/*'),fileName:file.name,pages,size:file.size,created:new Date().toISOString(),user:me().name,doorIds:[],itemIds:[],pub:['zulassung','datenblatt','anleitung','ue'].includes(cat)};
    const same=docsOf().find(y=>y.src===src);
    if(same)Object.assign(x,same);else S.docs.push(x);
    if(!same){(pre.doorIds||[]).forEach(id=>{const d=door(id);if(d)linkDocDoor(x,d,true);});(pre.itemIds||[]).forEach(id=>{const i=itemById(id);if(i)linkDocItem(x,i,true);});}
    const y=same||x;if(same){(pre.doorIds||[]).forEach(id=>{const d=door(id);if(d)linkDocDoor(same,d,true);});(pre.itemIds||[]).forEach(id=>{const i=itemById(id);if(i)linkDocItem(same,i,true);});}
    save();render();sheetState={};docSheet(y);toast(same?'Diese Datei liegt schon im Projekt und wurde nur verknüpft':'Dokument gespeichert. Jetzt Türen zuordnen.',3200);
  }catch(err){console.error(err);toast(`„${file.name}“ konnte nicht gelesen werden`,4000);}
}
$('#importFile').addEventListener('change',async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  try{
    const data=JSON.parse(await f.text());
    if(!data||!Array.isArray(data.projects)||!Array.isArray(data.doors)||!Array.isArray(data.plans))throw new Error('Format');
    data.users=data.users?.length?data.users:S.users;
    S=migrate(data);ui.dview=null;ui.seen={};resetView();save();closeSheet();render();toast('Sicherung importiert');
  }catch(err){toast('Diese Datei ist keine doorku-Sicherung',4000);}
});

