'use strict';
/* doorku: Startansichten je Rolle. Rolle im Projekt und Projektphase bestimmen, womit die App beginnt.
   Die Ansicht ist kein Recht: Wer was ändern darf, regelt allein ROLES in js/akte.js. */

const SVIEWS={
  find:{l:'Tür finden',s:'Tür finden',i:'search',d:'Suchen, Code scannen, eigene Meldungen'},
  work:{l:'Wartung und Meldungen',s:'Wartung',i:'maint',d:'Meldungen, überfällige und nächste Prüfungen je Projekt'},
  plan:{l:'Türliste',s:'Türliste',i:'list',d:'Fehlende Angaben und Nachweise, Absprachen, Änderungen'},
  build:{l:'Montage',s:'Montage',i:'parts',d:'Was sich jetzt einbauen lässt und was fehlt'},
  over:{l:'Überblick',s:'Überblick',i:'byproj',d:'Stand aller Projekte, nach Projekten oder gesamt'},
};
// Startansicht je Rolle: [Planung, Bau, Nutzung]. null heißt: in dieser Phase noch kein Zugang.
const START={
  planer:['plan','plan','find'],bauleitung:['plan','build','find'],firma:['plan','build','work'],
  technik:['find','work','work'],pruefer:['find','find','work'],fm:['over','over','work'],
  leitung:['over','over','over'],bauherr:['over','over','over'],
  hausmeister:['find','find','find'],nutzer:[null,null,'find'],lesen:['find','find','find'],
};
const startOf=(role,ph)=>(START[role]||START.lesen)[PHASE_ORDER.indexOf(ph)];
function viewsIn(p,u=me()){const m=member(p,u);return m?[...new Set([m.role,m.role2].filter(Boolean).map(r=>startOf(r,p.phase)).filter(Boolean))]:[];}
function viewsOf(u=me()){const x=new Map();Object.keys(SVIEWS).forEach(k=>{const l=S.projects.filter(p=>viewsIn(p,u).includes(k));if(l.length)x.set(k,l);});return x;}
const startKey=u=>`dk.start.${u.id}`;
// Beim ersten Mal zählt die Ansicht mit den meisten Projekten, bei Gleichstand diese Reihenfolge, danach die zuletzt benutzte
const TIE=['build','work','plan','over','find'];
function startView(u=me()){const v=viewsOf(u),s=lsGet(startKey(u));return v.has(s)?s:[...v].sort((a,b)=>b[1].length-a[1].length||TIE.indexOf(a[0])-TIE.indexOf(b[0]))[0]?.[0]||'find';}
const viewProjects=k=>viewsOf().get(k)||myProjects();
function startNote(u,p){const l=p?viewsIn(p,u):[...viewsOf(u).keys()];return l.length?`Startansicht: ${l.map(k=>SVIEWS[k].l).join(', ')}`:p?'In dieser Phase noch kein Zugang':'Kein Projekt freigegeben';}
const auditor=p=>p?.members?.find(m=>m.role==='pruefer'||m.role2==='pruefer')?.id||'';
function openStart(k){
  if(!SVIEWS[k]&&k!=='req')k=startView();
  ui.dview=k;ui.fq='';ui.wf='';ui.pf='';ui.report=false;ui.shown=60;
  if(viewsOf().has(k))lsSet(startKey(me()),k);
}

/* ---------- Ansichten im Projekt ---------- */
const pviews=()=>isTenant()?['list','plan']:PHASE_VIEWS[phase()];
const ppanes=()=>isTenant()?['detail','plan']:PHASE_PANES[phase()];
function firstView(){
  const v=viewsIn(proj())[0],pane={work:'maint',build:'parts',plan:'table'}[v],tab={work:'maint',build:'parts',plan:'list'}[v];
  ui.tab=pviews().includes(tab)?tab:pviews()[0];ui.pane=ppanes().includes(pane)?pane:ppanes()[0];
}
function fixView(){
  const mine=myProjects();
  if(!mine.includes(proj())){if(mine.length)S.currentProjectId=mine[0].id;else ui.tab='home';}
  if(ui.tab==='home'){
    if(!ui.dview)ui.dview=startView();
    if(ui.dview==='plan'||ui.dview==='build'){const l=viewProjects(ui.dview);if(l.length&&!l.includes(proj())){S.currentProjectId=(l.find(p=>ui.dview==='plan'&&p.phase==='planung')||l[0]).id;resetView();}}
    if(ui.dview==='plan'&&mine.length)markSeen(proj());
    return;
  }
  if(!VIEWS[ui.tab]||(isTenant()&&!pviews().includes(ui.tab)))ui.tab=pviews()[0];
  if(!ppanes().includes(ui.pane))ui.pane=ppanes()[0];
}

/* ---------- Änderungen seit dem letzten Besuch ---------- */
const seenKey=p=>`${me().id}|${p.id}`;
function seenSince(p){const k=seenKey(p);return ui.seen[k]||S.visits?.[k]||daysAgo(14);}
function markSeen(p){const k=seenKey(p);if(ui.seen[k])return;ui.seen[k]=seenSince(p);(S.visits=S.visits||{})[k]=nowIso();setTimeout(save,0);}
function changesIn(p){
  const since=seenSince(p),out=[];
  (idx().byProject.get(p.id)||[]).forEach(d=>{for(const h of d.history){if(h.ts<=since)break;if(h.user!==me().name)out.push({d,h});}});
  return out.sort((a,b)=>a.h.ts<b.h.ts?1:-1);
}

/* ---------- Reiter ---------- */
const newReqs=ps=>{const ids=new Set(ps.map(p=>p.id));return reqList().filter(r=>r.state==='neu'&&ids.has(r.projectId)&&r.by!==me().name);};
function newsFor(k){
  const ps=viewProjects(k);
  if(k==='plan')return ps.reduce((n,p)=>n+(ui.seen[seenKey(p)]?0:changesIn(p).length),0);
  if(k==='work')return ps.reduce((n,p)=>n+workReqs(p).filter(r=>r.state==='neu').length,0);
  if(k==='build')return newReqs(ps).filter(r=>r.kind==='mangel').length;
  return k==='over'?newReqs(ps).length:0;
}
const homeTabs=()=>{const v=[...viewsOf().keys()];return v.length?v:['find'];};
const onlyTenant=()=>myProjects().every(p=>isTenant(p));
const newsDot=k=>{const n=k===ui.dview?0:newsFor(k);return n?` <span class="newsn num" title="neu">${n}</span>`:'';};
function homeSeg(){
  const v=viewsOf(),t=homeTabs();if(SVIEWS[ui.dview]&&!t.includes(ui.dview))t.push(ui.dview);
  return `<div class="seg dviewseg" role="group" aria-label="Startansicht">${t.map(k=>`<button data-act="dashView" data-k="${k}" aria-pressed="${ui.dview===k}">${SVIEWS[k].l}${v.size>1&&v.has(k)?` (${plural(v.get(k).length,'Projekt','Projekte')})`:''}${newsDot(k)}</button>`).join('')}<button data-act="dashView" data-k="req" aria-pressed="${ui.dview==='req'}">Vorgänge</button>${onlyTenant()?'':'<button data-act="moreViews">Mehr</button>'}</div>`;
}
function homeNav(){
  const t=homeTabs().slice(0,3);
  const n=[...t.map(k=>[k,SVIEWS[k].s+newsDot(k),SVIEWS[k].i,ui.dview===k,'dashView']),['req','Vorgänge','inbox',ui.dview==='req','dashView']];
  if(!onlyTenant())n.push(['more','Mehr','dots',ui.dview!=='req'&&!t.includes(ui.dview),'moreViews']);
  return n;
}
function moreSheet(){
  const v=viewsOf();
  openSheet(`<h2>Andere Ansicht öffnen</h2><p class="sub">Deine Startansicht richtet sich nach deiner Rolle und der Phase des Projekts. Ändern kannst du überall nur, was deine Rolle erlaubt.</p><div class="rowlist">${Object.entries(SVIEWS).map(([k,x])=>`<button class="row" data-act="dashViewSheet" data-k="${k}"><span class="projicon svi">${ICON[x.i]}</span><span class="rt"><span class="r1">${x.l}</span><br><span class="r2">${x.d}</span></span>${v.has(k)?'<span class="badge dc-zulassung">für deine Rolle</span>':''}</button>`).join('')}</div>`,'Andere Ansicht öffnen');
}

/* ---------- Gerüst: Suche und Code-Scan stehen überall oben ---------- */
function homeView(){
  if(ui.dview==='req')return reqView();
  if(ui.dview==='over')return dashView();
  if(ui.dview==='find')return `<div class="find"><div class="fhead">${homeSeg()}<h2>${ui.report?'Welche Tür hat das Problem?':'Welche Tür brauchst du?'}</h2>
    <label class="search xl">${ICON.search}<input id="fq" type="search" placeholder="Tür-Nr., Raum, Türcode, Bauteil …" value="${esc(ui.fq)}" autocomplete="off" aria-label="Tür suchen"></label>
    <div class="fbtns"><button class="btn primary" data-act="scan">${ICON.qr}Code scannen</button>${myProjects().some(p=>can('report',p))?`<button class="btn alt" data-act="reportMode">${ui.report?'Abbrechen':`${ICON.alert}Problem melden`}</button>`:''}</div></div><div id="findBody">${homeBody()}</div></div>`;
  const x=SVIEWS[ui.dview],sub={work:'Was als Nächstes ansteht',plan:'Was in der Planung noch fehlt',build:'Was sich jetzt einbauen lässt'}[ui.dview];
  return `<div class="dash"><div class="dshead"><div class="dtitle"><h2>${x.l}</h2><div class="sub">${sub}</div></div>${homeSeg()}</div>
    <div class="dfrow"><label class="search">${ICON.search}<input id="fq" type="search" placeholder="Tür suchen …" value="${esc(ui.fq)}" autocomplete="off" aria-label="Tür suchen"></label><button class="btn scanbtn" data-act="scan" aria-label="Code scannen">${ICON.qr}<span class="hide-s">Code scannen</span></button></div>
    <div id="findBody" class="sbody">${homeBody()}</div></div>`;
}
function homeBody(){
  if(!myProjects().length)return '<div class="empty"><h3>Kein Projekt freigegeben</h3>Die Projektleitung vergibt den Zugang.</div>';
  if(ui.fq.trim())return searchBody();
  return {find:findBody,work:workBody,plan:planBody,build:buildBody}[ui.dview]();
}
function searchBody(){
  const ids=new Set(myProjects().map(p=>p.id)),q=ui.fq.trim().toLowerCase(),w=q.split(/\s+/);
  const hit=S.doors.filter(d=>!d.archived&&ids.has(d.projectId)&&w.every(x=>doorText(d).includes(x))).sort((a,b)=>(doorText(b).startsWith(q)-doorText(a).startsWith(q))||byNr(a,b));
  return `<section class="fsec"><h3>${plural(hit.length,'Tür','Türen')} gefunden</h3><div class="flist">${hit.slice(0,30).map(d=>doorRowBtn(d,true)).join('')||'<p class="pempty">Prüfe die Nummer oder suche nach dem Raum.</p>'}</div>${hit.length>30?`<p class="muted">Die ersten 30 werden gezeigt. Mehr Suchwörter grenzen ein, z. B. „T30 OG“.</p>`:''}</section>`;
}
const kpiBtn=(act,cur)=>([k,l,n,cls])=>`<button class="kpi ${n?cls:'ok'}" data-act="${act}" data-k="${k}" aria-pressed="${cur===k}" title="Nur „${l}“ zeigen"><div class="v">${n}</div><div class="l">${l}</div></button>`;
// „weitere“ öffnet zuerst die zugehörige Auswahl, danach die nächsten Zeilen
const cut=(l,max,row,key='')=>l.slice(0,max).map(row).join('')+(l.length>max?`<button class="more dpopen" data-act="showStart" data-k="${key}">+ ${l.length-max} weitere</button>`:'');
const loc=(...a)=>esc(a.filter(Boolean).join(' · '));

/* ---------- Tür finden ---------- */
function findBody(){
  const ps=myProjects(),ids=new Set(ps.map(p=>p.id));
  let rec=[];try{rec=JSON.parse(lsGet('dk.recent')||'[]').map(door).filter(d=>d&&!d.archived&&ids.has(d.projectId)).slice(0,4);}catch(e){}
  const own=reqList().filter(r=>r.by===me().name).slice(0,5);
  const cards=ps.map(p=>{const n=(idx().byProject.get(p.id)||[]).length,pl=S.plans.filter(x=>x.projectId===p.id&&!x.archived);return `<article class="pcard2">${pl[0]?`<button class="pthumb" data-act="goPlan" data-id="${p.id}" aria-label="Plan von ${esc(p.name)}"><img src="${pl[0].src}" alt=""></button>`:`<span class="pthumb none">Noch kein Plan</span>`}<div class="pc"><b>${esc(p.name)}</b><span class="r2">${esc(p.place||'')}</span><span class="r2">${PHASES[p.phase]} · ${plural(n,'Tür','Türen')} · ${roleLabel(p)}</span><div class="btnrow"><button class="btn" data-act="goPlan" data-id="${p.id}">${ICON.plan}Plan</button><button class="btn" data-act="goList" data-id="${p.id}">${ICON.list}Türliste</button></div></div></article>`;}).join('');
  return `<section class="fsec duo"><div><h3>Zuletzt geöffnet</h3><div class="flist">${rec.map(d=>doorRowBtn(d,true)).join('')||'<p class="pempty">Noch keine.</p>'}</div></div>
    <div><h3>Deine Meldungen</h3><div class="flist">${own.map(r=>reqLine(r)).join('')||'<p class="pempty">Du hast noch nichts gemeldet.</p>'}</div></div></section>
    <section class="fsec"><h3>Über den Plan suchen</h3><div class="pgrid">${cards}</div></section>`;
}

/* ---------- Wartung und Meldungen ---------- */
// full: alles im Projekt, own: Mängel an selbst eingebauten Türen, audit: beauftragte Prüfungen
function workScope(p){
  const m=member(p),l=[m?.role,m?.role2].filter(Boolean).filter(r=>startOf(r,p.phase)==='work');
  return l.length&&l.every(r=>r==='firma')?'own':l.length&&l.every(r=>r==='pruefer')?'audit':'full';
}
function workReqs(p){
  const s=workScope(p),l=reqList().filter(r=>r.projectId===p.id&&r.state!=='erledigt');
  if(s==='audit')return l.filter(r=>r.kind==='pruefung'&&r.to===me().id);
  if(s==='own')return l.filter(r=>r.kind==='mangel'&&r.doorIds.some(id=>door(id)?.install?.firm===me().firm));
  return l.filter(r=>r.kind!=='pruefung'||can('team',p));
}
function workData(p){
  const scope=workScope(p),reqs=workReqs(p).sort((a,b)=>(a.state==='neu'?0:1)-(b.state==='neu'?0:1)||(a.ts<b.ts?1:-1)),o={p,scope,reqs,bad:[],late:[],soon:[],later:[],doors:idx().byProject.get(p.id)||[]};
  if(scope==='audit'){o.audit=[...new Set(reqs.flatMap(r=>r.doorIds))].map(door).filter(d=>d&&!d.archived);return o;}
  if(scope==='own'||p.phase!=='nutzung')return o;
  const has=new Set(reqs.flatMap(r=>r.doorIds));
  o.doors.forEach(d=>{
    if(d.condition==='Mangelhaft'&&!has.has(d.id))o.bad.push(d);
    const n=nextDuty(d);if(!n)return;const k=daysUntil(n.next);(k<0?o.late:k<=30?o.soon:o.later).push({d,n,k});
  });
  [o.late,o.soon,o.later].forEach(l=>l.sort((a,b)=>a.n.next-b.n.next||byNr(a.d,b.d)));
  return o;
}
const WF=[['req','Meldungen und Probleme'],['late','Überfällig'],['soon','Nächste 30 Tage'],['later','Später']];
function workRow({d,n,k},p){
  const firm=signTypes(p).includes('wartung');
  return `<div class="mrow"><button class="mt" data-act="openAny" data-id="${d.id}"><span class="t1"><span class="nr">${esc(d.nr)}</span> ${esc(d.name)}</span><span class="t2">${loc(d.floor,d.room)}</span><span class="t2 ${k<0?'late':''}">${esc(n.l)} · ${k<0?'überfällig '+relDays(k):relDays(k)}</span></button>${firm?`<button class="btn" data-act="workEntry" data-id="${d.id}" aria-label="${esc(d.nr)} prüfen">${ICON.wrench}<span class="hide-s">Prüfen</span></button>`:''}</div>`;
}
function badRow(d,withP){return `<button class="ditem" data-act="openAny" data-id="${d.id}"><span class="t1"><span class="nr">${esc(d.nr)}</span>${esc(d.name)}</span><span class="side"><span class="badge due">Mangelhaft</span></span><span class="t2">${loc(d.floor,d.room,withP?idx().project.get(d.projectId)?.name:'')}</span></button>`;}
function monthsBar(rows){
  const now=new Date(),ms=Array.from({length:12},(_,i)=>{const m=new Date(now.getFullYear(),now.getMonth()+i,1);return {m,n:rows.filter(o=>o.n.next.getFullYear()===m.getFullYear()&&o.n.next.getMonth()===m.getMonth()||i===0&&o.k<0).length};}),mx=Math.max(1,...ms.map(x=>x.n)),late=rows.some(o=>o.k<0);
  return `<div class="months">${ms.map((x,i)=>`<div><span class="num">${x.n||''}</span><i style="height:${Math.round(x.n/mx*44)+2}px" class="${i===0&&late?'late':''}"></i><small>${x.m.toLocaleDateString('de-DE',{month:'short'}).replace('.','')}</small></div>`).join('')}</div>`;
}
// Bauphase: was nach der Übergabe in die Wartung kommt
function handoverHtml(o){
  const ds=o.doors,ps=ds.flatMap(d=>d.parts),m=ps.filter(x=>x.state==='montiert').length,r=ps.length?m/ps.length:0,miss=ds.filter(d=>needsZul(d)&&!hasZul(d)).length;
  return `<h4>Kommt nach der Übergabe in die Wartung</h4><div class="dpmeta"><span class="r2 num">${plural(ds.length,'Tür','Türen')}, davon ${ds.filter(needsZul).length} mit Brandschutz und ${ds.filter(d=>hasCat(d,'Feststellanlage')).length} mit Feststellanlage</span><span class="r2 num">${m} von ${ps.length} Teilen montiert</span><span class="bar"><i style="width:${Math.round(r*100)}%"></i></span>${miss?`<span class="badges" style="margin-top:0"><span class="badge soon">${miss} ohne Zulassung</span></span>`:''}</div>`;
}
function auditHtml(o){
  return o.reqs.map(r=>`${reqLine(r)}`).join('')+(o.audit.length?`<h4>Beauftragte Türen<span class="cnt num">${o.audit.length}</span></h4>${o.audit.map(d=>{const done=d.book.filter(b=>b.type==='pruefung').pop();return `<div class="mrow"><button class="mt" data-act="openAny" data-id="${d.id}"><span class="t1"><span class="nr">${esc(d.nr)}</span> ${esc(d.name)} <span class="badge fire">${esc(d.fire)}</span></span><span class="t2">${loc(d.floor,d.room)}</span><span class="t2">${hasZul(d)?'Zulassung liegt vor':'<span class="late">Zulassung fehlt</span>'}${d.lastService?` · letzte Wartung ${fmtDate(d.lastService)}`:''}${done?` · <span class="okc">geprüft am ${fmtDate(done.date)}</span>`:''}</span></button>${done?'':`<button class="btn" data-act="workEntry" data-id="${d.id}" aria-label="${esc(d.nr)} prüfen">${ICON.wrench}<span class="hide-s">Prüfen</span></button>`}</div>`;}).join('')}`:'<div class="pempty">Kein offener Prüfauftrag.</div>');
}
function workBody(){
  const all=viewProjects('work').map(workData),sum=f=>all.reduce((n,o)=>n+f(o),0),f=ui.wf,show=k=>!f||f===k,max=f?ui.shown:4;
  const full=all.some(o=>o.scope==='full'),N={req:sum(o=>o.reqs.length+o.bad.length),late:sum(o=>o.late.length),soon:sum(o=>o.soon.length),later:sum(o=>o.later.length)};
  const cls={req:'alert',late:'alert',soon:'warn',later:'ok'};
  const seg=all.length>1?`<div class="seg oseg" role="group" aria-label="Darstellung">${[['proj','Nach Projekten'],['total','Gesamt']].map(([k,l])=>`<button data-act="overMode" data-k="${k}" aria-pressed="${ui.omode===k}">${l}</button>`).join('')}</div>`:'';
  const head=(full?`<div class="kpis">${WF.map(([k,l])=>[k,l,N[k],cls[k]]).map(kpiBtn('workFilter',f)).join('')}</div>`:'')+seg;
  const none='<div class="pempty">Nichts offen.</div>';
  const h4=(t,n)=>`<h4>${t}<span class="cnt num">${n||''}</span></h4>`;
  if(ui.omode==='total'&&all.length>1){
    const items=[...all.flatMap(o=>o.reqs).map(r=>reqLine(r)),...all.flatMap(o=>o.bad).map(d=>badRow(d,true))],due=k=>all.flatMap(o=>o[k].map(x=>({...x,p:o.p}))).sort((a,b)=>a.n.next-b.n.next);
    const pan=(k,t,l,row)=>show(k)?`<section class="panel"><h3>${t}<span class="cnt num">${l.length||''}</span></h3>${l.length?cut(l,f?ui.shown:6,row,k):none}</section>`:'';
    return head+`<div class="dprojs">${pan('req',WF[0][1],items,x=>x)}${full?['late','soon','later'].map((k,i)=>pan(k,WF[i+1][1],due(k),x=>workRow(x,x.p))).join(''):''}</div>`;
  }
  return head+`<div class="dprojs">${all.map(o=>{
    const p=o.p,use=p.phase==='nutzung',ask=o.scope==='full'&&use&&!can('firm',p)&&can('add',p)&&o.late.length+o.soon.length;
    let b='';
    if(o.scope==='audit')b=auditHtml(o);
    else{
      const issues=[...o.reqs.map(r=>reqLine(r)),...o.bad.map(d=>badRow(d))];
      if(show('req'))b+=h4(o.scope==='own'?'Mängel an deinen Türen':WF[0][1],issues.length)+(issues.length?cut(issues,max,x=>x,'req'):none);
      if(o.scope==='full'&&use){
        if(show('late'))b+=h4('Überfällig',o.late.length)+(o.late.length?cut(o.late,max,x=>workRow(x,p),'late'):none);
        if(show('soon'))b+=h4('Nächste 30 Tage',o.soon.length)+(o.soon.length?cut(o.soon,max,x=>workRow(x,p),'soon'):none);
        if(f==='later')b+=h4('Später',o.later.length)+(o.later.length?cut(o.later,max,x=>workRow(x,p)):none);
        if(!f)b+=h4('Vorschau, zwölf Monate')+monthsBar([...o.late,...o.soon,...o.later]);
      }else if(o.scope==='full'&&!f)b+=p.phase==='bau'?handoverHtml(o):'<div class="pempty">Noch in Planung. Fristen beginnen mit der Nutzung.</div>';
    }
    return `<section class="panel dproj"><div class="dphead"><span class="projicon">${esc(initials(p.name))}</span><div class="dpt"><b>${esc(p.name)}</b><span class="r2">${loc(p.place,plural(o.doors.length,'Tür','Türen'))}</span></div><span class="tag ph-${p.phase}">${PHASES[p.phase]}</span></div>${b}
      ${ask?`<div class="btnrow wask"><button class="btn primary" data-act="workAsk" data-id="${p.id}">${ICON.inbox}Wartung anfragen</button></div>`:''}<button class="more dpopen" data-act="goProject" data-id="${p.id}">Projekt öffnen</button></section>`;}).join('')}</div>`;
}

/* ---------- Türliste (Planung) und Montage: ein Projekt, oben umschaltbar ---------- */
function projChips(k){const l=viewProjects(k);return l.length>1?`<div class="chips" role="group" aria-label="Projekt">${l.map(p=>`<button class="chip" data-act="startProj" data-id="${p.id}" aria-pressed="${p===proj()}">${esc(p.name)}</button>`).join('')}</div>`:`<div class="r2"><b>${esc(proj().name)}</b> · ${PHASES[phase()]}</div>`;}
const quick=(...l)=>`<div class="btnrow">${l.map(([k,t,i])=>`<button class="btn" data-act="goPane" data-k="${k}">${ICON[i]}${t}</button>`).join('')}<button class="btn" data-act="importList">${ICON.upload}Türliste laden</button></div>`;
const planGaps=d=>{const m=completeness(d).missing.slice();if(needsZul(d)&&!hasZul(d))m.push('Zulassung');return m;};
function planBody(){
  const p=proj(),ds=doorsOf().slice().sort(byNr),talks=S.talks.filter(t=>t.projectId===p.id&&t.state!=='frei'),ch=changesIn(p),chd=new Set(ch.map(c=>c.d.id)),rq=S.reqs.filter(r=>r.projectId===p.id&&r.state!=='erledigt'&&r.kind!=='wartung');
  const T={gap:d=>completeness(d).missing.length>0,zul:d=>needsZul(d)&&!hasZul(d),talk:d=>talks.some(t=>t.doorIds.includes(d.id)),chg:d=>chd.has(d.id)},f=ui.pf,l=f?ds.filter(T[f]):ds;
  const k=[['gap','Angaben fehlen',ds.filter(T.gap).length,'warn'],['zul','Nachweis fehlt',ds.filter(T.zul).length,'alert'],['talk','Offene Absprachen',talks.length,'warn'],['chg','Türen geändert',chd.size,'warn']];
  const max=f?ui.shown:Math.min(ui.shown,25),marks=d=>`${chd.has(d.id)?'<span class="badge soon">geändert</span>':''}${T.talk(d)?'<span class="badge">Absprache offen</span>':''}${openReqs(d).length?`<span class="badge due">${plural(openReqs(d).length,'Meldung','Meldungen')}</span>`:''}`;
  const size=d=>d.width&&d.height?`${esc(d.width)} × ${esc(d.height)}`:'–';
  const rows=isWide()?`<div class="ptwrap"><table class="ptab"><thead><tr><th>Tür</th><th>Raum</th><th>Türtyp</th><th>Maß (mm)</th><th>Brandschutz</th><th>Fehlt noch</th></tr></thead><tbody>${l.slice(0,max).map(d=>{const g=planGaps(d);return `<tr data-act="openAny" data-id="${d.id}" tabindex="0"><td><span class="nr">${esc(d.nr)}</span><br><span class="r2">${esc(d.name||'')}</span></td><td>${loc(d.floor,d.room)}</td><td>${esc(d.type)}</td><td class="num">${size(d)}</td><td>${needsZul(d)?`<span class="badge fire">${esc(d.fire)}</span>`:'–'}</td><td>${g.length?`<span class="late">${esc(g.join(', '))}</span>`:'<span class="okc">vollständig</span>'}<div class="badges">${marks(d)}</div></td></tr>`;}).join('')}</tbody></table></div>`
    :l.slice(0,max).map(d=>{const g=planGaps(d);return `<button class="ditem" data-act="openAny" data-id="${d.id}"><span class="t1"><span class="nr">${esc(d.nr)}</span>${esc(d.name||'')}</span><span class="side">${needsZul(d)?`<span class="badge fire">${esc(d.fire)}</span>`:''}</span><span class="t2">${loc(d.floor,d.room,d.width&&d.height?size(d):'')}</span><span class="t2">${g.length?`<span class="late">Fehlt: ${esc(g.join(', '))}</span>`:'<span class="okc">vollständig</span>'}</span><span class="badges">${marks(d)}</span></button>`;}).join('');
  const pl=plansOf()[0];
  return `${projChips('plan')}<div class="kpis">${k.map(kpiBtn('planFilter',f)).join('')}</div>${quick(['table','Tabelle bearbeiten','table'],['plan','Plan','plan'],['docs','Dokumente','docs'])}
    <div class="pcols"><section class="panel"><h3>${f?k.find(x=>x[0]===f)[1]:'Türliste'}<span class="cnt num">${l.length}</span></h3>${l.length?rows:'<div class="pempty">Keine Tür in dieser Auswahl.</div>'}${l.length>max?`<button class="more dpopen" data-act="showStart">+ ${l.length-max} weitere</button>`:''}</section>
    <div class="pside">${pl?`<section class="panel"><button class="pthumb" data-act="goPane" data-k="plan" aria-label="Plan öffnen"><img src="${pl.src}" alt=""></button><h3 class="ptn">Plan ${esc(pl.name)}</h3></section>`:''}
      <section class="panel"><h3>Offene Absprachen<span class="cnt num">${talks.length||''}</span></h3>${talks.slice(0,6).map(t=>{const d=door(t.doorIds[0]);return d?`<button class="ditem" data-act="openAny" data-tab="absprachen" data-id="${d.id}"><span class="t1">${esc(t.title)}</span><span class="t2">${esc(d.nr)}${t.doorIds.length>1?` und ${t.doorIds.length-1} weitere`:''} · ${esc(t.people||'')}</span></button>`:'';}).join('')||'<div class="pempty">Alles abgestimmt.</div>'}</section>
      ${rq.length?`<section class="panel"><h3>Fragen und Mängel<span class="cnt num">${rq.length}</span></h3>${rq.slice(0,6).map(r=>reqLine(r)).join('')}</section>`:''}
      <section class="panel"><h3>Seit deinem letzten Besuch<span class="cnt num">${ch.length||''}</span></h3>${ch.slice(0,6).map(({d,h})=>`<button class="ditem" data-act="openAny" data-tab="verlauf" data-id="${d.id}"><span class="t1"><span class="nr">${esc(d.nr)}</span>${esc(h.text)}</span><span class="t2">${esc(fmtDateTime(h.ts))} · ${esc(h.user)}</span></button>`).join('')||'<div class="pempty">Keine Änderungen von anderen.</div>'}</section></div></div>`;
}
function buildBody(){
  const p=proj(),ds=doorsOf().slice().sort(byNr),parts=ds.flatMap(d=>d.parts.map(x=>({d,x}))),open=parts.filter(o=>o.x.state!=='montiert');
  const ready=open.filter(o=>o.x.state==='geliefert'&&!partsBefore(o.d,o.x).length),miss=open.filter(o=>o.x.state!=='geliefert'),def=S.reqs.filter(r=>r.projectId===p.id&&r.kind==='mangel'&&r.state!=='erledigt'),done=ds.filter(d=>d.parts.length&&d.parts.every(x=>x.state==='montiert'));
  const f=ui.pf,show=k=>!f||f===k,max=f?ui.shown:8;
  const k=[['ready','Jetzt montierbar',ready.length,'ok'],['miss','Teile fehlen noch',miss.length,'warn'],['def','Offene Mängel',def.length,'alert'],['done',`von ${ds.length} Türen fertig`,done.length,'ok']];
  const group=l=>{const m=new Map();l.forEach(o=>(m.get(o.d)||m.set(o.d,[]).get(o.d)).push(o.x));return [...m];};
  const row=([d,xs])=>`<div class="brow"><button class="mt" data-act="openAny" data-tab="teile" data-id="${d.id}"><span class="t1"><span class="nr">${esc(d.nr)}</span> ${esc(d.name||'')}</span><span class="t2">${loc(d.floor,d.room)}${d.task&&isOpen(d)?` · ${esc(d.task)}`:''}</span></button><div class="bparts">${xs.map(x=>`<div class="part"><span class="pn">${esc(partLabel(x))}${waitNote(d,x)}</span><button class="tag pt-${x.state}" data-act="partCycle" data-door="${d.id}" data-id="${x.id}" title="Status weiterschalten">${PART_STATE[x.state]}</button></div>`).join('')}</div></div>`;
  const panel=(key,t,l,e)=>show(key)?`<section class="panel"><h3>${t}<span class="cnt num">${l.length||''}</span></h3>${l.length?cut(group(l),max,row,key):`<div class="pempty">${e}</div>`}</section>`:'';
  const floors=[...new Set(ds.map(d=>d.floor))].map(fl=>{const fd=ds.filter(d=>d.floor===fl);return `<h4>${esc(fl||'Ohne Geschoss')}<span class="cnt num">${fd.filter(d=>done.includes(d)).length} von ${fd.length} fertig</span></h4>${cut(f==='done'?fd.filter(d=>done.includes(d)):fd,f?ui.shown:12,d=>{const m=d.parts.filter(x=>x.state==='montiert').length;return `<button class="ditem" data-act="openAny" data-tab="teile" data-id="${d.id}"><span class="t1"><span class="nr">${esc(d.nr)}</span>${esc(d.name||'')}</span><span class="side num">${m}/${d.parts.length}</span><span class="t2">${esc(d.room||'')}</span><span class="bar bspan"><i style="width:${d.parts.length?Math.round(m/d.parts.length*100):0}%"></i></span></button>`;})}`;}).join('');
  return `${projChips('build')}<div class="kpis">${k.map(kpiBtn('planFilter',f)).join('')}</div>${quick(['plan','Plan','plan'],['parts','Alle Teile','parts'],['docs','Dokumente','docs'])}
    <div class="dprojs">${panel('ready','Jetzt montierbar',ready,'Gerade ist nichts geliefert und an der Reihe.')}${show('def')?`<section class="panel"><h3>Mängel<span class="cnt num">${def.length||''}</span></h3>${def.map(r=>reqLine(r)).join('')||'<div class="pempty">Keine offenen Mängel.</div>'}</section>`:''}${panel('miss','Noch nicht geliefert',miss,'Alle Teile sind da.')}${show('done')?`<section class="panel dproj"><h3>Stand nach Geschoss</h3>${floors}</section>`:''}</div>`;
}

/* ---------- Überblick: zusätzliche Hinweise je Projekt ---------- */
function projFlags(p){
  const n=S.reqs.filter(r=>r.projectId===p.id&&r.state==='neu').length,t=S.talks.filter(x=>x.projectId===p.id&&x.state!=='frei').length;
  return [n?`<span class="badge due">${plural(n,'neue Meldung','neue Meldungen')}</span>`:'',t?`<span class="badge soon">${plural(t,'Entscheidung wartet','Entscheidungen warten')}</span>`:''];
}

/* ---------- Aktionen ---------- */
const keepScroll=fn=>{const t=$('#dashScroll')?.scrollTop||0;fn();const s=$('#dashScroll');if(s)s.scrollTop=t;};
Object.assign(A,{
  moreViews(){moreSheet();},
  dashViewSheet(el){closeSheet();A.dashView(el);},
  overMode(el){ui.omode=el.dataset.k;lsSet('dk.omode',ui.omode);keepScroll(render);},
  workFilter(el){ui.wf=ui.wf===el.dataset.k?'':el.dataset.k;ui.shown=60;keepScroll(render);},
  planFilter(el){ui.pf=ui.pf===el.dataset.k?'':el.dataset.k;ui.shown=60;keepScroll(render);},
  showStart(el){const k=el.dataset.k,v=ui.dview==='work'?'wf':'pf';if(k&&!ui[v])ui[v]=k;else ui.shown+=100;keepScroll(render);},
  startProj(el){S.currentProjectId=el.dataset.id;const k=ui.dview;resetView();ui.dview=k;ui.pf='';save();render();},
  goPane(el){ui.tab=ui.pane=el.dataset.k;render();},
  reportMode(){ui.report=!ui.report;render();if(ui.report)$('#fq')?.focus();},
  reportDoor(el){const d=door(el.dataset.id),p=d&&idx().project.get(d.projectId);if(!d)return;if(!can('report',p)){toast(`Als ${roleLabel(p)} kannst du in diesem Projekt nichts melden.`,3200);return;}reqSheet([d.id]);},
  workEntry(el){const d=door(el.dataset.id);if(!d)return;S.currentProjectId=d.projectId;A.newEntry(el);},
  workAsk(el){S.currentProjectId=el.dataset.id;A.askService();},
});
