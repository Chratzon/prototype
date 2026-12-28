'use strict';
/* doorku: Türakte, Prüfbuch, Vorgänge, Rollen, QR-Code und Kurzseite. Baut auf js/app.js auf. */

Object.assign(ICON,{
  qr:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4z"/><path d="M14 14h2v2h-2zM18 14h2M14 18v2M18 18h2v2h-2z"/></svg>',
  inbox:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M4 13 6.5 5h11L20 13v6H4z"/><path d="M4 13h4.5l1.5 2.5h4L15.5 13H20"/></svg>',
  camera:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M4 8h3.5L9 5.5h6L16.5 8H20v11H4z"/><circle cx="12" cy="13" r="3.4"/></svg>',
  talk:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M4 5h16v11H11l-4 4v-4H4z"/></svg>',
  swap:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h14m-4-4 4 4-4 4M20 16H6m4-4-4 4 4 4"/></svg>',
  alert:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4 2.8 20h18.4zM12 10v4.5M12 17.4v.1"/></svg>',
  box:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M4 8h16v12H4zM3 4h18v4H3zM10 12h4"/></svg>',
  team:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="9" cy="8" r="3.2"/><path d="M3.5 19c.4-3.4 2.6-5 5.5-5s5.100 1.600 5.500 5M15.500 5.200a3 3 0 0 1 0 5.600M17 14.300c2 .6 3.200 2.200 3.500 4.700"/></svg>',
  print:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M7 8V4h10v4M7 17H4V9h16v8h-3M7 14h10v6H7z"/></svg>',
});

/* ---------- Index: schnelle Zugriffe, auch bei 3.000 Türen ---------- */
let IX=null;
const touch=()=>{IX=null;};
function idx(){
  if(IX)return IX;
  const m=()=>new Map(),x=IX={door:m(),byProject:m(),items:m(),itemDocs:m(),docs:m(),reqs:m(),talks:m(),project:m(),urg:m(),text:m(),duties:m()};
  const add=(map,k,v)=>{const l=map.get(k);l?l.push(v):map.set(k,[v]);};
  S.projects.forEach(p=>x.project.set(p.id,p));
  S.doors.forEach(d=>{x.door.set(d.id,d);if(!d.archived)add(x.byProject,d.projectId,d);});
  S.items.forEach(i=>{if(!i.archived)i.doorIds.forEach(id=>add(x.items,id,i));});
  S.docs.forEach(o=>{if(o.archived)return;o.doorIds.forEach(id=>add(x.docs,id,o));o.itemIds.forEach(id=>add(x.itemDocs,id,o));});
  S.reqs.forEach(r=>r.doorIds.forEach(id=>add(x.reqs,id,r)));
  S.talks.forEach(t=>t.doorIds.forEach(id=>add(x.talks,id,t)));
  return x;
}
function docsOfDoor(d){
  const x=idx(),out=(x.docs.get(d.id)||[]).map(doc=>({doc,via:null})),seen=new Set(out.map(o=>o.doc));
  (x.items.get(d.id)||[]).forEach(i=>(x.itemDocs.get(i.id)||[]).forEach(doc=>{if(!seen.has(doc)){seen.add(doc);out.push({doc,via:i});}}));
  return out.sort((a,b)=>DOC_ORDER.indexOf(a.doc.cat)-DOC_ORDER.indexOf(b.doc.cat)||a.doc.name.localeCompare(b.doc.name,'de'));
}
function doorText(d){
  const c=idx().text;let t=c.get(d.id);
  if(!t){t=[d.nr,d.code,d.name,d.room,d.floor,d.type,d.fire,d.maker,d.model,d.task,...(idx().items.get(d.id)||[]).flatMap(i=>[i.name,i.artnr]),...Object.values(d.extra||{})].join(' ').toLowerCase();c.set(d.id,t);}
  return t;
}
const today=()=>{const n=new Date();return `${n.getFullYear()}-${String(n.getMonth()+1).padStart(2,'0')}-${String(n.getDate()).padStart(2,'0')}`;};
const plural=(n,a,b)=>`${n} ${n===1?a:b}`;
const nowIso=()=>new Date().toISOString();
function log(d,kind,text){d.history.unshift({ts:nowIso(),user:me().name,kind,text});}

/* ---------- Speichern: jede Datei genau einmal, getrennt vom Rest ---------- */
const media=new Map();   // Inhalt -> Schlüssel
const isBig=v=>typeof v==='string'&&v.length>1500;
function mapMedia(st,fn){
  const one=(o,ks)=>{let r=o;ks.forEach(k=>{const v=o[k];if(typeof v==='string'){const n=fn(v);if(n!==v){if(r===o)r={...o};r[k]=n;}}});return r;};
  const list=(l,f)=>{let ch=false;const n=(l||[]).map(o=>{const r=f(o);if(r!==o)ch=true;return r;});return ch?n:l;};
  const ver=(o,ks)=>{const r=one(o,ks),v=list(o.versions,x=>one(x,ks));return v===o.versions?r:{...r,versions:v};};
  return {...st,
    docs:list(st.docs,x=>ver(x,['src','thumb'])),
    plans:list(st.plans,x=>ver(x,['src'])),
    reqs:list(st.reqs,x=>one(x,['photo'])),
    doors:list(st.doors,d=>{const ph=list(d.photos,p=>one(p,['src'])),bk=list(d.book,b=>{const r=one(b,['sign']),p=list(b.photos,q=>one(q,['src']));return p===b.photos?r:{...r,photos:p};});return ph===d.photos&&bk===d.book?d:{...d,photos:ph,book:bk};}),
  };
}
let saveTimer=null;
function save(){touch();clearTimeout(saveTimer);saveTimer=setTimeout(writeState,300);}
async function writeState(){
  const fresh=[];
  const packed=mapMedia(S,v=>{if(!isBig(v))return v;let k=media.get(v);if(!k){k='m:'+uid();media.set(v,k);fresh.push([k,v]);}return k;});
  for(const [k,v] of fresh)await store.set(k,v);
  const ok=await store.set('state',packed);
  if(!ok&&store.db)toast('Speichern hat nicht geklappt. Der Gerätespeicher ist möglicherweise voll.',5000);
}
async function loadState(){
  const st=await store.get('state');if(!st||!Array.isArray(st.doors))return null;
  const keys=(await store.keys()).filter(k=>String(k).startsWith('m:')),vals=await Promise.all(keys.map(k=>store.get(k))),back=new Map(keys.map((k,i)=>[k,vals[i]])),used=new Set();
  const full=mapMedia({docs:[],plans:[],reqs:[],talks:[],...st},v=>{if(!v.startsWith('m:')||!back.has(v))return v;used.add(v);const c=back.get(v);media.set(c,v);return c;});
  store.del(keys.filter(k=>!used.has(k)));
  return full;
}

/* ---------- Prüfsumme (SHA-256) und kurzer Türcode ---------- */
function sha256(str){
  const K=sha256.K||(sha256.K=(()=>{const k=[];let n=2;const fr=x=>((x-Math.floor(x))*4294967296)|0;while(k.length<64){let p=true;for(let i=2;i*i<=n;i++)if(n%i===0){p=false;break;}if(p)k.push(fr(Math.cbrt(n)));n++;}return k;})());
  const h=[0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19].map(x=>x|0);
  const b=new TextEncoder().encode(str),len=b.length,N=((len+8)>>6)+1,buf=new Uint8Array(N*64);buf.set(b);buf[len]=0x80;
  const dv=new DataView(buf.buffer);dv.setUint32(N*64-8,Math.floor(len/536870912));dv.setUint32(N*64-4,(len<<3)>>>0);
  const w=new Int32Array(64),r=(x,n)=>(x>>>n)|(x<<(32-n));
  for(let o=0;o<N*64;o+=64){
    for(let i=0;i<16;i++)w[i]=dv.getInt32(o+i*4);
    for(let i=16;i<64;i++){const a=w[i-15],c=w[i-2];w[i]=(w[i-16]+(r(a,7)^r(a,18)^(a>>>3))+w[i-7]+(r(c,17)^r(c,19)^(c>>>10)))|0;}
    let [a,c,d,e,f,g,i2,j]=h;
    for(let i=0;i<64;i++){const t1=(j+(r(f,6)^r(f,11)^r(f,25))+((f&g)^(~f&i2))+K[i]+w[i])|0,t2=((r(a,2)^r(a,13)^r(a,22))+((a&c)^(a&d)^(c&d)))|0;j=i2;i2=g;g=f;f=(e+t1)|0;e=d;d=c;c=a;a=(t1+t2)|0;}
    [a,c,d,e,f,g,i2,j].forEach((v,i)=>h[i]=(h[i]+v)|0);
  }
  return h.map(x=>(x>>>0).toString(16).padStart(8,'0')).join('');
}
const CODE_ABC='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function makeCode(seedStr,taken){
  for(let n=0;;n++){const h=sha256(seedStr+(n||''));let c='';for(let i=0;i<6;i++)c+=CODE_ABC[parseInt(h.slice(i*2,i*2+2),16)%32];if(!taken.has(c)){taken.add(c);return c;}}
}
const doorByCode=c=>{const k=String(c||'').toUpperCase().replace(/[^A-Z0-9]/g,'');return k?S.doors.find(d=>d.code===k):null;};
const HOSTED='https://chratzon.github.io/prototype/';
const framed=window.top!==window;
const baseUrl=()=>!framed&&location.protocol==='https:'?location.href.split('#')[0].replace(/index\.html$/,''):HOSTED;
const doorUrl=d=>`${baseUrl()}#t-${d.code}`;
function qrSvg(text,size=160){const q=qrcode(0,'M');q.addData(text);q.make();const n=q.getModuleCount();let p='';for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))p+=`M${x+3} ${y+3}h1v1h-1z`;return `<svg class="qr" viewBox="0 0 ${n+6} ${n+6}" width="${size}" height="${size}" role="img" aria-label="QR-Code"><rect width="${n+6}" height="${n+6}" fill="#fff"/><path d="${p}" fill="#000" shape-rendering="crispEdges"/></svg>`;}

/* ---------- Rollen und Rechte ---------- */
// edit: Stammdaten ändern (true oder Liste der Projektphasen), add: ergänzen, sign: erlaubte Prüfbuch-Einträge, team: Beteiligte verwalten, firm: Vorgänge bearbeiten
const ROLES={
  leitung:{l:'Projektleitung',edit:true,add:true,sign:['sicht'],team:true,firm:true,hint:'Darf alles außer Wartungen unterschreiben'},
  bauherr:{l:'Bauherr / Eigentümer',edit:false,add:true,sign:['sicht'],team:true,firm:false,hint:'Sieht alles, ergänzt, vergibt Zugänge'},
  fm:{l:'Facility Management',edit:true,add:true,sign:['sicht'],team:true,firm:false,hint:'Pflegt die Akte im Betrieb'},
  planer:{l:'Architekt / Planer',edit:['planung','bau'],add:true,sign:[],team:false,firm:false,hint:'Ändert Angaben bis zur Übergabe'},
  bauleitung:{l:'Bauleitung',edit:['planung','bau'],add:true,sign:[],team:false,firm:false,hint:'Ändert Angaben bis zur Übergabe'},
  firma:{l:'Ausführende Firma',edit:['bau'],add:true,sign:['inbetriebnahme','reparatur'],team:false,firm:true,hint:'Einbau, Inbetriebnahme, Meldungen'},
  technik:{l:'Wartungsfirma',edit:false,add:true,sign:['sicht','wartung','inbetriebnahme','reparatur'],team:false,firm:true,hint:'Wartet, unterschreibt, bearbeitet Meldungen'},
  hausmeister:{l:'Hausmeister',edit:false,add:true,sign:['sicht'],team:false,firm:false,hint:'Sichtprüfung, Mängel melden, Fotos'},
  lesen:{l:'Nur lesen',edit:false,add:false,sign:[],team:false,firm:false,hint:'Sieht die Akte, ändert nichts'},
};
const RIGHTS=[['edit','Angaben ändern'],['add','Ergänzen'],['sign','Prüfbuch unterschreiben'],['team','Zugänge vergeben']];
const member=(p=proj(),u=me())=>p?.members?.find(m=>m.id===u.id)||null;
const roleLabel=(p,u)=>ROLES[member(p,u)?.role]?.l||'kein Zugang';
const myProjects=()=>S.projects.filter(p=>member(p));
function can(r,p=proj()){
  const m=member(p);if(!m)return false;
  const R=ROLES[m.role]||ROLES.lesen;
  if(r==='firm')return R.firm;
  if(m[r]!=null)return m[r];
  const v=R[r];return Array.isArray(v)?(r==='sign'?v.length>0:v.includes(p.phase)):!!v;
}
const signTypes=()=>{if(!can('sign'))return [];const t=ROLES[member().role].sign;return t.length?t:['sicht'];};
const NEED={
  edit:['edit','placeExisting','movePin','startPlacing','newDoorList','upload','planMenu','gridAdd','archiveDoor','askDelDoc','doDelDoc','unlinkItem','unlinkDoc','pickItems','pickDocs','bulkDocs','bulkItems','importList','toGrid','newItem','partRemove','partsDefault','partsDefaultFor','newVersion','pick','pickAll','newDocForItem','archiveItem','newPlanVersion','reviveDoor'],
  add:['addPhoto','newDoc','newDocFor','newTalk','partCycle','partUndo','partReopen','setCond','cycle','swapPart','newReq','newChange','settings','fixReq','addDrawing','toggleTalk'],
  sign:['newEntry'],
  team:['setPhase','newMember','memberRole','memberRight','memberOut','serviceContact'],
};
const NEED_BY=Object.fromEntries(Object.entries(NEED).flatMap(([r,l])=>l.map(a=>[a,r])));
const SOFT=new Set(['partCycle','setCond','cycle','pick','setPhase','toggleTalk','memberRight']);
const FORM_RIGHT={editForm:'edit',newDoor:'edit',docForm:'edit',itemForm:'edit',newItemForm:'edit',renamePlan:'edit',newDocForm:'add',noteForm:'add',partForm:'edit',talkForm:'add',entryForm:'sign',swapForm:'add',settingsForm:'add',changeForm:'add',memberForm:'team',serviceForm:'team'};
const allowed=a=>ui.pub||!NEED_BY[a]||can(NEED_BY[a]);
const denyText=()=>`Als ${roleLabel()} hast du dafür in diesem Projekt keine Berechtigung.`;
function applyRights(root){
  if(ui.pub||!root)return;
  root.querySelectorAll('[data-act]').forEach(el=>{const a=el.dataset.act;if(allowed(a))return;if(SOFT.has(a)){el.disabled=true;el.classList.add('ro');}else el.hidden=true;});
  root.querySelectorAll('form').forEach(f=>{const r=FORM_RIGHT[f.id];if(r&&!can(r)){f.querySelectorAll('input,select,textarea').forEach(i=>i.disabled=true);f.querySelectorAll('button[type=submit]').forEach(b=>b.hidden=true);if(['noteForm','partForm'].includes(f.id))f.hidden=true;}});
  if(!can('edit'))root.querySelectorAll('.grid input:not([type=checkbox]),.grid select,#addCol').forEach(i=>i.disabled=true);
}
function usersSheet(){
  const rows=S.users.map(u=>{const m=member(proj(),u);return `<button class="row" data-act="switchUser" data-id="${u.id}" role="radio" aria-checked="${u.id===me().id}"><span class="avatar">${esc(initials(u.name))}</span><span class="rt"><span class="r1">${esc(u.name)}</span><br><span class="r2">${esc([u.firm,m?ROLES[m.role].l:plural(S.projects.filter(p=>member(p,u)).length,'anderes Projekt','andere Projekte')].filter(Boolean).join(' · '))}</span></span>${u.id===me().id?ICON.check:''}</button>`;}).join('');
  openSheet(`<h2>Ansicht wechseln</h2><p class="sub">Zum Vorführen: So sieht die App für die einzelnen Beteiligten aus. Später ersetzt das die persönliche Anmeldung.</p><div class="rowlist" role="radiogroup">${rows}</div>`,'Ansicht wechseln');
}
function teamSheet(){
  const p=proj(),t=can('team');
  const rows=p.members.map(m=>{const u=S.users.find(x=>x.id===m.id);if(!u)return '';const R=ROLES[m.role];
    const val=r=>m[r]!=null?m[r]:Array.isArray(R[r])?(r==='sign'?R[r].length>0:R[r].includes(p.phase)):!!R[r];
    return `<div class="panel member"><div class="mhead"><span class="avatar">${esc(initials(u.name))}</span><span class="rt"><b>${esc(u.name)}</b><br><span class="r2">${esc(u.firm||'')}</span></span>${t?`<select data-member="${u.id}" aria-label="Rolle von ${esc(u.name)}">${Object.entries(ROLES).map(([k,x])=>`<option value="${k}" ${k===m.role?'selected':''}>${x.l}</option>`).join('')}</select>`:`<span class="badge">${R.l}</span>`}</div>
      <div class="chips wrap">${RIGHTS.map(([k,l])=>`<button class="chip" data-act="memberRight" data-id="${u.id}" data-k="${k}" aria-pressed="${val(k)}">${l}</button>`).join('')}${u.id!==me().id?`<button class="chip add" data-act="memberOut" data-id="${u.id}">Zugang entziehen</button>`:''}</div></div>`;}).join('');
  openSheet(`<h2>Beteiligte und Rechte</h2><p class="sub">${esc(p.name)} · Phase ${PHASES[p.phase]}. Einträge bleiben erhalten, auch wenn ein Zugang endet.</p><div class="rowlist">${rows}</div>
    ${t?`<h3>Person hinzufügen</h3><form id="memberForm" class="form" autocomplete="off"><div class="field"><label for="mb_name">Name</label><input id="mb_name" required></div><div class="field"><label for="mb_firm">Firma</label><input id="mb_firm"></div><div class="field"><label for="mb_role">Rolle</label><select id="mb_role">${Object.entries(ROLES).map(([k,x])=>`<option value="${k}">${x.l}: ${x.hint}</option>`).join('')}</select></div><div class="formbar" style="grid-column:1/-1;margin-top:0"><button class="btn primary" type="submit">${ICON.plus}Hinzufügen</button></div></form><p class="note" style="margin-top:12px">In der Vorführversion wird keine Einladung verschickt.</p>`:''}`,'Beteiligte und Rechte');
}
function contactSheet(){
  const s=proj().service||{};
  openSheet(`<h2>Zuständige Firma</h2><p class="sub">Meldungen aus diesem Projekt gehen an diese Firma. Wechselt sie, bleibt die Türakte beim Eigentümer.</p><form id="serviceForm" class="form" autocomplete="off"><div class="field"><label for="sf_firm">Firma</label><input id="sf_firm" value="${esc(s.firm||'')}" required></div><div class="field"><label for="sf_phone">Telefon</label><input id="sf_phone" type="tel" value="${esc(s.phone||'')}"></div><div class="field"><label for="sf_mail">E-Mail</label><input id="sf_mail" type="email" value="${esc(s.mail||'')}"></div><div class="formbar" style="grid-column:1/-1"><button class="btn primary" type="submit">Speichern</button></div></form>`,'Zuständige Firma');
}
function projectTools(){
  const p=proj(),s=p.service||{};
  return `<h3>${esc(p.name)}</h3><div class="btnrow"><button class="btn" data-act="team">${ICON.team}Beteiligte und Rechte</button><button class="btn" data-act="importList">${ICON.upload}Türliste laden</button><button class="btn" data-act="labels">${ICON.qr}QR-Etiketten</button><button class="btn" data-act="handover">${ICON.box}Übergabepaket</button><button class="btn" data-act="serviceContact">${ICON.inbox}Zuständige Firma${s.firm?': '+esc(s.firm):''}</button></div>
    <h3>Zum Vorführen</h3><div class="btnrow"><button class="btn" data-act="bigDemo">Großprojekt mit 2.500 Türen laden</button></div>`;
}

/* ---------- Fristen je Bauteil ---------- */
const hasCat=(d,c)=>(idx().items.get(d.id)||[]).some(i=>i.cat===c);
const lastBook=(d,types)=>{const l=(d.book||[]).filter(b=>types.includes(b.type)).map(b=>b.date).sort();return l[l.length-1]||'';};
function duties(d){
  const c=idx().duties;let r=c.get(d.id);if(r)return r;r=[];
  const full=[d.lastService||'',lastBook(d,['wartung','inbetriebnahme'])].sort().pop(),any=[full,lastBook(d,['sicht'])].sort().pop();
  const add=(k,l,months,last,src)=>{let next=null;if(last&&months){const [y,m,day]=last.split('-').map(Number);const t=new Date(y,m-1+Number(months),1,12);t.setDate(Math.min(day,new Date(t.getFullYear(),t.getMonth()+1,0).getDate()));next=t;}r.push({k,l,months,last,src,next});};
  if(d.interval)add('tuer',needsZul(d)?'Wartung des Feuer- oder Rauchschutzabschlusses':'Wartung der Tür',d.interval,full,needsZul(d)?'Zulassung und Herstellerangabe':'Herstellerangabe');
  if(hasCat(d,'Feststellanlage')){add('fsaJ','Feststellanlage: jährliche Wartung',12,full,'ASR A1.7, Nr. 10 und DIN 14677');add('fsaM','Feststellanlage: Funktionsprüfung durch den Betreiber',1,any,'ASR A1.7, Nr. 10');}
  if(d.type==='Schiebetür'&&hasCat(d,'Türantrieb')||d.type==='Tor')add('kraft','Kraftbetätigte Anlage: Prüfung durch Sachkundige',12,full,'ASR A1.7, Nr. 10');
  c.set(d.id,r);return r;
}
if(!ITEM_CATS.includes('Türantrieb'))ITEM_CATS.splice(8,0,'Türantrieb');
if(!ITEM_CATS.includes('Türblatt'))ITEM_CATS.unshift('Türblatt','Zarge');
function nextDuty(d){return duties(d).filter(x=>x.next).sort((a,b)=>a.next-b.next)[0]||null;}
function nextService(d){return nextDuty(d)?.next||null;}
function dueBadge(t){const n=daysUntil(t);return n<0?'<span class="badge due">überfällig</span>':n<=30?`<span class="badge soon">${relDays(n)}</span>`:'';}

/* ---------- Datenmodell: neue Felder, Übernahme alter Stände ---------- */
function newItem(o){return Object.assign({id:uid(),projectId:o.projectId||proj().id,cat:'Sonstiges',name:'',maker:'',artnr:'',variant:'',source:'',subst:'',note:'',doorIds:[]},o);}
function blankDoor(){return {code:'',nr:'',name:'',floor:'',room:'',type:TYPES[0],fire:'ohne',task:'',prio:'Normal',due:'',status:'geplant',condition:'',parts:[],oldParts:[],photos:[],book:[],changes:[],settings:[],install:{},extra:{},maker:'',model:'',serial:'',sound:'',surface:'',frame:'',width:'',height:'',outW:'',outH:'',clearW:'',clearH:'',wall:'',maul:'',spiegel:'',gap:'',hand:'',dorn:'',pz:'',handleH:'',cyl:'',hinge:'',year:'',hardware:'',interval:12,lastService:'',planId:null,x:null,y:null,history:[]};}
let codesTaken=null;
function newDoorObj(o){
  if(!codesTaken||codesTaken.size<S.doors.length)codesTaken=new Set(S.doors.map(d=>d.code));
  const id=uid();return Object.assign(blankDoor(),{id,projectId:proj().id,code:makeCode(id,codesTaken)},o);
}
const partName=x=>{const i=x.itemId&&itemById(x.itemId);return i?i.name:x.name;};
/* Montagefolge: Ein Teil ist erst montierbar, wenn die Teile davor an derselben Tür montiert sind.
   Fehlt eine Teilart in der Teileliste der Tür, gelten stattdessen deren Voraussetzungen. */
const MOUNT_AFTER={
  Zarge:[],'Bänder':['Zarge'],'Türblatt':['Zarge','Bänder'],
  Schloss:['Türblatt'],Panikbeschlag:['Schloss'],'Drückergarnitur':['Schloss'],Profilzylinder:['Schloss'],
  'E-Öffner':['Zarge'],'Obentürschließer':['Türblatt'],Feststellanlage:['Türblatt'],
  'Schließfolgeregler':['Türblatt','Obentürschließer','Feststellanlage'],Bodendichtung:['Türblatt'],Griffmuschel:['Türblatt'],
};
const MOUNT_NAMES=[[/zargen?\b/i,'Zarge'],[/blatt\b|blätter\b|flügel\b/i,'Türblatt'],[/bänder\b|\bband\b/i,'Bänder'],[/zylinder\b/i,'Profilzylinder'],[/panik|griffstange/i,'Panikbeschlag'],[/drücker|garnitur/i,'Drückergarnitur'],[/schließfolge/i,'Schließfolgeregler'],[/feststell/i,'Feststellanlage'],[/schließer\b/i,'Obentürschließer'],[/öffner\b/i,'E-Öffner'],[/bodendichtung/i,'Bodendichtung'],[/griffmuschel/i,'Griffmuschel'],[/schloss\b/i,'Schloss']];
const mountKind=x=>{const c=partCat(x);return MOUNT_AFTER[c]?c:c?'':MOUNT_NAMES.find(([re])=>re.test(x.name))?.[1]||'';};
function mountNeeds(d,x){
  const kinds=new Map();d.parts.forEach(p=>{const k=mountKind(p);if(k)kinds.set(k,[...(kinds.get(k)||[]),p]);});
  const out=new Set(),walk=k=>(MOUNT_AFTER[k]||[]).forEach(n=>{if(kinds.has(n))kinds.get(n).forEach(p=>out.add(p));else walk(n);});
  walk(mountKind(x));out.delete(x);return [...out];
}
const partsBefore=(d,x)=>mountNeeds(d,x).filter(p=>p.state!=='montiert');
const partsAfter=(d,x)=>d.parts.filter(p=>p!==x&&p.state==='montiert'&&mountNeeds(d,p).includes(x));
/* Alle montierten Teile, die direkt oder über andere Teile auf x aufbauen */
function partsOnTop(d,x,set=new Set()){partsAfter(d,x).forEach(p=>{if(!set.has(p)){set.add(p);partsOnTop(d,p,set);}});return [...set];}
const partLabel=x=>{const k=mountKind(x),n=partName(x);return !k||n.toLowerCase().includes(k.toLowerCase())?n:`${k} (${n})`;};
const shortKind=x=>mountKind(x)||partName(x);
function waitNote(d,x){
  const b=partsBefore(d,x);if(!b.length)return '';const l=[...new Set(b.map(shortKind))].join(' und ');
  return x.state==='montiert'?inUse(d)?'':`<span class="waits bad">Reihenfolge prüfen: ${esc(l)} noch nicht montiert</span>`:`<span class="waits">erst nach ${esc(l)}</span>`;
}
function orderSheet(d,x){
  const line=p=>`<div class="linkrow"><span class="lt"><span class="t1">${esc(partLabel(p))}</span></span><span class="tag pt-${p.state}">${PART_STATE[p.state]}</span></div>`,ids=`data-door="${d.id}" data-id="${x.id}"`;
  if(x.state==='montiert'){
    const l=partsOnTop(d,x);
    openSheet(`<h2>${esc(partLabel(x))} zurücksetzen?</h2><p class="sub">An ${esc(d.nr)} sind schon Teile montiert, die darauf aufbauen.</p><div class="links">${l.map(line).join('')}</div>
      <div class="formbar"><button class="btn ghost" data-act="closeSheet">Abbrechen</button><button class="btn primary" data-act="partUndo" ${ids}>Alle auf „Geliefert“ setzen</button></div>`,'Montagefolge');return;
  }
  openSheet(`<h2>${esc(partLabel(x))} ist noch nicht montierbar</h2><p class="sub">An ${esc(d.nr)} muss vorher montiert sein:</p><div class="links">${partsBefore(d,x).map(line).join('')}</div>
    <div class="formbar"><button class="btn ghost" data-act="partReopen" ${ids}>Zurück auf „Offen“</button><button class="btn primary" data-act="closeSheet">Verstanden</button></div>`,'Montagefolge');
}
const partCat=x=>{const i=x.itemId&&itemById(x.itemId);return i?i.cat:'';};
function linkItemDoor(i,d,on){
  if(i.doorIds.includes(d.id)===on)return false;
  i.doorIds=on?[...i.doorIds,d.id]:i.doorIds.filter(id=>id!==d.id);
  if(on){const free=d.parts.find(x=>!x.itemId&&x.name===i.cat);if(free)free.itemId=i.id;else d.parts.push({id:uid(),itemId:i.id,name:i.cat,qty:1,state:inUse(d)?'montiert':'offen',date:''});}
  else d.parts=d.parts.filter(x=>x.itemId!==i.id);
  touch();log(d,'change',`Anbauteil „${i.name}“ (${i.cat}) ${on?'zugeordnet':'entfernt'}`);return true;
}
function linkDocDoor(x,d,on){
  if(x.doorIds.includes(d.id)===on)return false;
  x.doorIds=on?[...x.doorIds,d.id]:x.doorIds.filter(id=>id!==d.id);
  touch();log(d,'change',`${DOC_CAT[x.cat]} „${x.name}“ ${on?'zugeordnet':'gelöst'}`);return true;
}
function linkDocItem(x,i,on){
  if(x.itemIds.includes(i.id)===on)return false;
  x.itemIds=on?[...x.itemIds,i.id]:x.itemIds.filter(id=>id!==i.id);touch();return true;
}
function completeness(d){
  const missing=PLAN_KEYS.filter(k=>d[k]===''||d[k]==null).map(k=>FIELDS.find(f=>f.k===k).l);
  return {n:PLAN_KEYS.length-missing.length,of:PLAN_KEYS.length,missing};
}
function migrate(st){
  const arr=(o,...k)=>k.forEach(n=>{if(!Array.isArray(o[n]))o[n]=[];});
  arr(st,'docs','items','talks','reqs','plans','users');
  const old=(st.v||0)<6;
  st.projects.forEach(p=>{
    if(!PHASES[p.phase])p.phase='nutzung';arr(p,'gridCols');if(!p.service)p.service={};
    if(!Array.isArray(p.members))p.members=st.users.map((u,i)=>({id:u.id,role:i===0?'leitung':/techni/i.test(u.role||'')?'technik':/plan/i.test(u.role||'')?'planer':'leitung'}));
  });
  const taken=new Set(st.doors.map(d=>d.code).filter(Boolean));
  st.docs.forEach(x=>{arr(x,'doorIds','itemIds','versions');if(!DOC_CAT[x.cat])x.cat='sonstiges';if(x.pub==null)x.pub=['zulassung','ue','anleitung','datenblatt'].includes(x.cat);});
  st.items.forEach(i=>{arr(i,'doorIds');['maker','artnr','variant','source','subst','note'].forEach(k=>{if(i[k]==null)i[k]='';});});
  const itemsBy=new Map();st.items.forEach(i=>i.doorIds.forEach(id=>{const l=itemsBy.get(id);l?l.push(i):itemsBy.set(id,[i]);}));
  const blank=blankDoor();
  st.doors.forEach(d=>{
    for(const k in blank)if(d[k]==null&&!['planId','x','y'].includes(k))d[k]=Array.isArray(blank[k])?[]:blank[k]&&typeof blank[k]==='object'?{}:blank[k];
    if(!PRIOS.includes(d.prio))d.prio='Normal';
    if(!d.code)d.code=makeCode(d.id,taken);
    // Zeichnungen je Tür werden zu verknüpften Projektdokumenten, gleiche Dateien nur einmal
    (d.files||[]).forEach(f=>{let x=st.docs.find(y=>y.src===f.src&&y.projectId===d.projectId);if(!x){x={id:uid(),projectId:d.projectId,cat:'zeichnung',name:f.name,nr:'',valid:'',src:f.src,thumb:f.src,mime:'image/jpeg',fileName:slug(f.name)+'.jpg',pages:1,created:f.created,user:f.user||'',doorIds:[],itemIds:[],versions:[],pub:false};st.docs.push(x);}if(!x.doorIds.includes(d.id))x.doorIds.push(d.id);});
    delete d.files;
    if(old)(itemsBy.get(d.id)||[]).forEach(i=>{if(d.parts.some(x=>x.itemId===i.id))return;const free=d.parts.find(x=>!x.itemId&&x.name===i.cat);if(free)free.itemId=i.id;else d.parts.push({id:uid(),itemId:i.id,name:i.cat,qty:1,state:(st.projects.find(p=>p.id===d.projectId)?.phase||'nutzung')==='nutzung'?'montiert':'offen',date:''});});
  });
  // Ältere Vorführstände bekommen das neue Beispielprojekt dazu, vorhandene Projekte bleiben
  if(old&&st.v&&!st.projects.some(p=>p.id==='sh'))addShowcase(st);
  st.v=6;codesTaken=null;media.size;return st;
}

/* ---------- Prüfbuch ---------- */
const BOOK={inbetriebnahme:'Inbetriebnahme',wartung:'Wartung',sicht:'Sichtprüfung',reparatur:'Reparatur'};
function checklist(d,type){
  const g=[],add=(t,l)=>g.push([t,l]);
  if(type==='reparatur')return [['Nach der Arbeit',['Tür schließt und verriegelt selbstständig','Verwendetes Teil passt zu Zulassung und Herstellerangabe']]];
  add('Tür und Zarge',type==='sicht'?['Keine sichtbaren Schäden an Blatt und Zarge','Tür schließt vollständig','Durchgang ist frei, keine Keile']:['Türblatt und Zarge ohne Schäden','Bänder fest, Schrauben vollständig','Dichtungen vollständig und anliegend','Spaltmaße und Bodenluft in Ordnung','Schloss und Drücker leichtgängig']);
  if(needsZul(d)&&type!=='sicht')add('Brand- und Rauchschutz',['Kennzeichnungsschild vorhanden und lesbar','Tür schließt aus jeder Stellung selbstständig','Keine unzulässigen Änderungen erkennbar']);
  if(hasCat(d,'Obentürschließer')&&type!=='sicht')add('Obentürschließer',['Kein Ölaustritt, Befestigung fest','Schließgeschwindigkeit und Endschlag eingestellt']);
  if(hasCat(d,'Feststellanlage'))add('Feststellanlage',type==='sicht'?['Tür schließt nach Auslösen von Hand','Schließbereich ist frei']:['Rauchmelder löst aus','Handauslösung funktioniert','Schließbereich ist frei und gekennzeichnet']);
  if(hasCat(d,'Panikbeschlag'))add('Fluchtweg',['Tür öffnet mit einem Griff, ohne Schlüssel']);
  if(hasCat(d,'Schließfolgeregler')&&type!=='sicht')add('Schließfolge',['Standflügel schließt vor dem Gangflügel']);
  if(hasCat(d,'Türantrieb')&&type!=='sicht')add('Antrieb',['Sicherheitssensoren schalten ab','Not-Auf funktioniert']);
  return g;
}
const MEASURE={'Obentürschließer':['Schließkraft (EN-Größe)','Schließzeit aus 90° (s)'],'Türantrieb':['Öffnungszeit (s)','Schließkraft (N)'],Panikbeschlag:['Betätigungskraft (N)']};
function sealEntry(d,b){const last=d.book[d.book.length-1];b.no=d.book.length+1;b.prev=last?last.hash:'';delete b.hash;b.hash=sha256(JSON.stringify(b));d.book.push(b);return b;}
function verifyBook(d){let prev='';for(const b of d.book){const {hash,...rest}=b;if(rest.prev!==prev||sha256(JSON.stringify(rest))!==hash)return b.no;prev=hash;}return 0;}
function entrySheet(d,type){
  const types=signTypes();type=types.includes(type)?type:types.includes('wartung')?'wartung':types[0];
  sheetState={photos:[],door:d.id};
  const cl=checklist(d,type),meas=type==='sicht'?[]:Object.entries(MEASURE).filter(([c])=>hasCat(d,c)).flatMap(([,l])=>l);let n=0;
  openSheet(`<h2>Prüfbuch-Eintrag</h2><p class="sub"><span class="nr">${esc(d.nr)}</span> · ${esc([d.name,d.floor,d.room].filter(Boolean).join(' · '))}</p>
    <div class="chips wrap" role="group" aria-label="Art">${types.map(t=>`<button class="chip" data-act="entryType" data-k="${t}" aria-pressed="${t===type}">${BOOK[t]}</button>`).join('')}</div>
    <form id="entryForm" autocomplete="off" data-id="${d.id}" data-type="${type}">
    ${cl.map(([t,l])=>`<h3>${t}</h3><div class="checks">${l.map(x=>{const i=n++;return `<div class="chk" data-t="${esc(x)}" data-g="${esc(t)}"><span>${x}</span><span class="tri">${[['ok','i. O.'],['mangel','Mangel'],['na','entfällt']].map(([v,lb])=>`<label class="t-${v}"><input type="radio" name="c${i}" value="${v}" required><span>${lb}</span></label>`).join('')}</span></div>`;}).join('')}</div>`).join('')}
    ${meas.length?`<h3>Messwerte und Einstellung</h3><div class="form">${meas.map((x,i)=>`<div class="field"><label for="mv${i}">${x}</label><input id="mv${i}" data-meas="${esc(x)}"></div>`).join('')}</div>`:''}
    <h3>Ergebnis</h3><div class="form"><div class="field"><label for="en_date">Datum der Prüfung</label><input id="en_date" type="date" value="${today()}" max="${today()}" required></div><div class="field"><label for="en_cond">Zustand</label><select id="en_cond">${CONDS.map(c=>`<option ${c===(d.condition||'Gut')?'selected':''}>${c}</option>`).join('')}</select></div>
    <div class="field" style="grid-column:1/-1"><label for="en_note">${type==='reparatur'?'Was wurde gemacht?':'Bemerkung'}</label><textarea id="en_note" ${type==='reparatur'?'required':''}></textarea></div></div>
    <div class="files" id="enPhotos">${photoAdd('entry')}</div>
    <h3>Unterschrift</h3><div class="signwrap"><canvas id="signPad" width="900" height="300" aria-label="Unterschriftsfeld"></canvas><button type="button" class="btn ghost" data-act="signClear">Löschen</button></div>
    <p class="note">${esc(me().name)}, ${esc(roleLabel())}${me().firm?', '+esc(me().firm):''}. Nach dem Speichern lässt sich der Eintrag nicht mehr ändern, Korrekturen kommen als neuer Eintrag dazu.</p>
    <div class="formbar"><button type="button" class="btn ghost" data-act="closeSheet">Abbrechen</button><button class="btn primary" type="submit">Unterschreiben und speichern</button></div></form>`,'Prüfbuch-Eintrag');
  signSetup();
}
function signSetup(){
  const c=$('#signPad');if(!c)return;const x=c.getContext('2d');x.lineWidth=5;x.lineCap=x.lineJoin='round';x.strokeStyle='#1E2422';let on=false;sheetState.signed=0;
  const at=e=>{const r=c.getBoundingClientRect();return [(e.clientX-r.left)*c.width/r.width,(e.clientY-r.top)*c.height/r.height];};
  c.addEventListener('pointerdown',e=>{on=true;c.setPointerCapture(e.pointerId);x.beginPath();x.moveTo(...at(e));e.preventDefault();});
  c.addEventListener('pointermove',e=>{if(!on)return;x.lineTo(...at(e));x.stroke();sheetState.signed++;});
  ['pointerup','pointercancel'].forEach(t=>c.addEventListener(t,()=>{on=false;}));
}
function signLines(b){return `<div class="signed"><img src="${b.sign}" alt="Unterschrift ${esc(b.user)}"><span>${esc(b.user)}<br><small>${esc([b.role,b.firm].filter(Boolean).join(', '))}<br>${esc(fmtDateTime(b.ts))}</small></span></div>`;}
function entryBody(b){
  const lab={ok:'i. O.',mangel:'Mangel',na:'entfällt'};
  const groups=[...new Set(b.checks.map(c=>c.g))];
  return `${groups.map(g=>`<h3>${esc(g)}</h3><div class="checks">${b.checks.filter(c=>c.g===g).map(c=>`<div class="chk"><span>${esc(c.t)}</span><b class="v-${c.v}">${lab[c.v]}</b></div>`).join('')}</div>`).join('')}
    ${b.values.length?`<h3>Messwerte</h3><dl class="params">${b.values.map(v=>`<div class="param"><dt>${esc(v.k)}</dt><dd class="num">${esc(v.v)}</dd></div>`).join('')}</dl>`:''}
    ${b.note?`<h3>Bemerkung</h3><p style="margin:0">${esc(b.note)}</p>`:''}
    ${b.photos?.length?`<h3>Fotos</h3><div class="files">${b.photos.map(p=>`<span class="file"><img src="${p.src}" alt=""></span>`).join('')}</div>`:''}
    <h3>Unterschrift</h3>${signLines(b)}`;
}
function entryView(d,b){
  const bad=verifyBook(d);
  openSheet(`<h2>${BOOK[b.type]} vom ${fmtDate(b.date)}</h2><p class="sub">Eintrag ${b.no} im Prüfbuch von <span class="nr">${esc(d.nr)}</span> · Zustand: ${esc(b.cond)}</p>${entryBody(b)}
    <p class="note" style="margin-top:14px">${bad?`<b>Achtung:</b> Ab Eintrag ${bad} stimmt die Prüfsumme nicht mehr.`:`Prüfsumme stimmt, das Prüfbuch wurde seit der Unterschrift nicht verändert.`}<br><span class="mono">${b.hash.slice(0,32)}</span></p>
    <div class="formbar"><button class="btn" data-act="printBook" data-id="${d.id}">${ICON.print}Prüfbuch drucken</button><button class="btn primary" data-act="closeSheet">Schließen</button></div>`,'Prüfbuch-Eintrag');
}

/* ---------- Fotos ---------- */
const photoAdd=(kind,label)=>`<button type="button" class="file add" data-act="${kind==='entry'?'entryPhoto':'addPhoto'}" data-k="${kind}">${ICON.camera}<span>${label||'Foto hinzufügen'}</span></button>`;
let photoTarget=null;
const photoInput=Object.assign(document.createElement('input'),{type:'file',accept:'image/*',multiple:true,hidden:true,id:'photoFile'});document.body.appendChild(photoInput);
function pickPhoto(fn,multi=true){photoTarget=fn;photoInput.multiple=multi;photoInput.click();}
async function shrink(file,max=1600){
  const src=await readDataUrl(file),img=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=src;});
  const s=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight)),c=document.createElement('canvas');c.width=Math.round(img.naturalWidth*s);c.height=Math.round(img.naturalHeight*s);
  const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(img,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.82);
}
photoInput.addEventListener('change',async()=>{
  const fs=[...photoInput.files],fn=photoTarget;photoInput.value='';const out=[];
  for(const f of fs){try{out.push(await shrink(f));}catch(e){toast(`„${f.name}“ ist kein lesbares Bild`,4000);}}
  if(out.length&&fn)fn(out);
});

/* ---------- Türakte ---------- */
const ATABS=[['blick','Überblick'],['masse','Maße'],['teile','Teile'],['nachweise','Nachweise'],['absprachen','Absprachen'],['einbau','Einbau'],['pruefbuch','Prüfbuch'],['verlauf','Verlauf']];
const reqsOf=d=>(idx().reqs.get(d.id)||[]).slice().sort((a,b)=>a.ts<b.ts?1:-1);
const openReqs=d=>reqsOf(d).filter(r=>r.state!=='erledigt');
const talksOf=d=>(idx().talks.get(d.id)||[]).slice().sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:0);
const fact=(l,v,cls='')=>`<div class="param ${cls}"><dt>${l}</dt><dd class="${v===''||v==null?'empty-val':''}">${v===''||v==null?'nicht erfasst':v}</dd></div>`;
const fval=(d,k)=>{const f=FIELDS.find(x=>x.k===k),v=d[k];return v===''||v==null?'':f.t==='date'?fmtDate(v):esc(v)+(f.u?` ${f.u}`:'');};
function detailView(){
  const d=door(ui.doorId);
  if(!d||d.projectId!==proj().id)return `<div class="empty" style="padding-top:80px"><h3>Keine Tür ausgewählt</h3>Wähle eine Tür aus der Liste oder tippe im Plan auf einen Pin.</div>`;
  const p=plan(d.planId),tab=ui.atab,cnt={teile:d.parts.length,nachweise:docsOfDoor(d).length,absprachen:talksOf(d).length,einbau:d.photos.length,pruefbuch:d.book.length};
  const head=`<div class="dhead ahead">${isWide()?'':`<button class="iconbtn" data-act="back" aria-label="Zurück">${ICON.back}</button>`}
    <div style="min-width:0;flex:1"><div class="nr">${esc(d.nr)}</div><h2>${esc(d.name||'Ohne Bezeichnung')}</h2><div class="meta">${esc([d.floor,d.room].filter(Boolean).join(' · '))}</div></div>
    ${needsZul(d)?`<span class="firetag">${esc(d.fire)}</span>`:''}</div>
    ${d.archived?`<p class="warnbar">Stillgelegt am ${fmtDate(d.archived.ts)}: ${esc(d.archived.reason)} <button class="linkbtn" data-act="reviveDoor">Wieder in Betrieb nehmen</button></p>`:''}`;
  if(ui.editing){
    const G=[['kopf','Bezeichnung und Ort'],['art','Ausführung'],['mass','Maße'],['beschlag','Beschlagmaße'],['wart','Wartung'],['task','Aufgabe']];
    return `<div class="detail">${head}<form class="block" id="editForm" autocomplete="off"><p class="editing-note" style="margin-top:0">Der alte Wert bleibt im Verlauf stehen, mit Datum und „${esc(me().name)}“.</p>
      ${G.map(([g,l])=>`<h3 style="margin-top:18px">${l}</h3><div class="form">${FIELDS.filter(f=>f.g===g).map(f=>fieldHtml({...f,l:f.u?`${f.l} (${f.u})`:f.l},d[f.k],'f_')).join('')}</div>`).join('')}
      <div class="formbar sticky"><button type="button" class="btn ghost" data-act="cancelEdit">Abbrechen</button><button type="submit" class="btn primary">Änderungen speichern</button></div></form></div>`;
  }
  const actions=`<div class="actions">
    ${phase()==='nutzung'?`<button class="btn primary" data-act="newEntry">${ICON.wrench}Prüfen</button>`:''}
    <button class="btn" data-act="newReq" data-id="${d.id}">${ICON.alert}Melden</button>
    ${p?`<button class="btn" data-act="showOnPlan">${ICON.pin}Plan</button>`:`<button class="btn" data-act="placeExisting">${ICON.pin}In Plan setzen</button>`}
    <button class="btn" data-act="qr">${ICON.qr}QR-Code</button></div>`;
  const tabs=`<div class="atabs" role="tablist">${ATABS.map(([k,l])=>`<button role="tab" data-act="atab" data-k="${k}" aria-selected="${tab===k}">${l}${cnt[k]?` <span class="num">${cnt[k]}</span>`:''}</button>`).join('')}</div>`;
  const body={blick:tabBlick,masse:tabMasse,teile:tabTeile,nachweise:tabNachweise,absprachen:tabAbsprachen,einbau:tabEinbau,pruefbuch:tabPruefbuch,verlauf:tabVerlauf}[tab](d);
  return `<div class="detail">${head}${actions}${tabs}${body}</div>`;
}
function reqLine(r,noDoor){
  const d=door(r.doorIds[0]);
  return `<button class="ditem" data-act="openReq" data-id="${r.id}"><span class="t1">${noDoor?'':`<span class="nr">${esc(d?.nr||'')}</span>`}${esc(r.text)}</span><span class="side"><span class="tag rq-${r.state}">${REQ_STATE[r.state]}</span></span><span class="t2">${REQ_KIND[r.kind]} · ${esc(r.by)} · ${fmtDate(r.ts)}${r.date?` · Termin ${fmtDate(r.date)}`:''}</span></button>`;
}
function tabBlick(d){
  const nd=nextDuty(d),ph=phase(),rq=openReqs(d),docs=docsOfDoor(d),last=d.book[d.book.length-1],c=completeness(d),warns=[];
  if(needsZul(d)&&!docs.some(o=>o.doc.cat==='zulassung'))warns.push(`Für ${esc(d.fire)} ist keine Zulassung hinterlegt.`);
  docs.forEach(o=>{if(o.doc.valid&&daysUntil(o.doc.valid)<0)warns.push(`„${esc(o.doc.name)}“ ist seit ${fmtDate(o.doc.valid)} abgelaufen. Für bereits eingebaute Türen bitte fachlich klären.`);});
  if(ph==='planung'&&c.missing.length)warns.push(`Es fehlen noch: ${esc(c.missing.join(', '))}.`);
  const pic=d.photos.find(p=>p.kind==='gesamt');
  const mounted=d.parts.filter(x=>x.state==='montiert').length;
  const facts=`<dl class="params">${fact('Türtyp',esc(d.type))}${fact('Brandschutz',esc(d.fire))}${fact('Hersteller',esc([d.maker,d.model].filter(Boolean).join(' ')))}${fact('Baurichtmaß',d.width&&d.height?`${esc(d.width)} × ${esc(d.height)} mm`:'')}
    ${ph==='nutzung'?fact('Nächste Frist',nd?`${fmtDate(nd.next.toISOString())} ${dueBadge(nd.next)}`:'')+fact('Zuletzt geprüft',last?`${fmtDate(last.date)}, ${esc(last.user)}`:fval(d,'lastService')):ph==='bau'?fact('Montiert',d.parts.length?`${mounted} von ${d.parts.length} Teilen`:'')+fact('Übergabe',docs.length?plural(docs.length,'Nachweis','Nachweise'):''):fact('Angaben',`${c.n} von ${c.of} vollständig`)+fact('Abgestimmt',talksOf(d).length?plural(talksOf(d).length,'Absprache','Absprachen'):'')}</dl>`;
  return `${warns.length?`<div class="warnbox">${ICON.alert}<div>${warns.join('<br>')}</div></div>`:''}
    <div class="hero"><button class="heropic" data-act="atab" data-k="${pic?'einbau':'masse'}" aria-label="${pic?'Fotos':'Maße'} öffnen">${pic?`<img src="${pic.src}" alt="Foto der Tür">`:elevation(d)}</button><div>${facts}</div></div>
    ${rq.length?`<div class="block"><h3>Offene Meldungen <span class="cnt">${rq.length}</span></h3><div class="links">${rq.map(r=>reqLine(r,true)).join('')}</div></div>`:''}
    ${ph==='nutzung'?`<div class="block"><h3>Fristen je Bauteil</h3><div class="links">${duties(d).map(x=>`<div class="linkrow"><span class="lt"><span class="t1">${x.l}</span><span class="t2">alle ${plural(x.months,'Monat','Monate').replace('1 Monat','Monat').replace('alle Monat','jeden Monat')} · ${x.src}</span></span><span class="num" style="text-align:right">${x.next?`${fmtDate(x.next.toISOString())}<br>${dueBadge(x.next)}`:'Datum fehlt'}</span></div>`).join('')||'<div class="pempty" style="padding-top:12px">Kein Intervall hinterlegt.</div>'}</div></div>
    <div class="block"><h3>Zustand</h3><div class="conds" role="radiogroup" aria-label="Zustand">${CONDS.map(k=>`<button class="cond c-${slug(k)}" data-act="setCond" data-k="${k}" role="radio" aria-checked="${d.condition===k}">${k}</button>`).join('')}</div></div>`:''}
    <div class="block"><h3>Wichtigste Teile</h3>${partsMini(d)}</div>
    ${d.task||d.due?taskBlock(d):''}
    <div class="block foot"><button class="btn" data-act="edit">${ICON.edit}Angaben ändern</button><button class="btn ghost" data-act="cycle" title="Status weiterschalten">Status: <span class="tag s-${d.status}">${STATUS[d.status]}</span></button>${d.archived?'':`<button class="btn ghost danger" data-act="archiveDoor">Tür stilllegen</button>`}</div>`;
}
function partsMini(d){
  const l=d.parts.filter(x=>x.itemId).slice(0,5);
  if(!l.length)return `<p class="editing-note" style="margin:0">Noch keine Teile mit Artikelnummer. <button class="linkbtn" data-act="atab" data-k="teile">Zu den Teilen</button></p>`;
  return `<div class="links">${l.map(x=>{const i=itemById(x.itemId);return `<button class="linkrow" data-act="openPart" data-id="${x.id}"><span class="lt"><span class="t1">${esc(i.name)}</span><span class="t2">${esc(i.cat)}</span></span><span class="art">${esc(i.artnr||'ohne Art.-Nr.')}</span></button>`;}).join('')}</div>`;
}
function tabMasse(d){
  const grp=(g,t)=>`<div class="block"><h3>${t}</h3><dl class="params">${FIELDS.filter(f=>f.g===g).map(f=>fact(f.l,fval(d,f.k),phase()==='planung'&&PLAN_KEYS.includes(f.k)&&!d[f.k]?'miss':'')).join('')}</dl></div>`;
  const ex=Object.entries(d.extra||{}).filter(([,v])=>v!=='');
  return `<div class="drawings"><figure>${elevation(d)}<figcaption>Ansicht, aus den Maßen erzeugt</figcaption></figure><figure>${frameSection(d)}<figcaption>Schnitt durch die Zarge, nicht maßstäblich</figcaption></figure></div>
    ${grp('mass','Maße')}${grp('beschlag','Beschlagmaße')}${grp('art','Ausführung')}
    ${ex.length?`<div class="block"><h3>Weitere Angaben aus der Türliste</h3><dl class="params">${ex.map(([k,v])=>fact(esc(k),esc(v))).join('')}</dl></div>`:''}
    <div class="block foot"><button class="btn" data-act="edit">${ICON.edit}Angaben ändern</button></div>`;
}
function tabTeile(d){
  const bau=phase()==='bau',m=d.parts.filter(x=>x.state==='montiert').length;
  const rows=d.parts.map(x=>{const i=x.itemId&&itemById(x.itemId);return `<div class="partcard"><button class="lt" data-act="openPart" data-id="${x.id}"><span class="t2">${esc(i?i.cat:'Teil')}${x.qty>1?` · ${x.qty} Stück`:''}</span><span class="t1">${esc(partName(x))}</span>${i?`<span class="t2">${esc([i.maker,i.variant].filter(Boolean).join(' · '))}</span><span class="art">${i.artnr?'Art.-Nr. '+esc(i.artnr):'Artikelnummer fehlt'}</span>`:'<span class="t2">ohne Artikelnummer</span>'}${waitNote(d,x)}</button>
    ${bau||x.state!=='montiert'?`<button class="tag pt-${x.state}" data-act="partCycle" data-door="${d.id}" data-id="${x.id}" title="Status weiterschalten">${PART_STATE[x.state]}</button>`:''}</div>`;}).join('');
  return `<div class="block"><h3>Verbaute Teile <span class="cnt">${bau?`${m} von ${d.parts.length} montiert`:d.parts.length}</span></h3>${bau&&d.parts.length?`<div class="bar" style="margin-bottom:10px"><i style="width:${Math.round(m/d.parts.length*100)}%"></i></div>`:''}
    ${rows?`<div class="partgrid">${rows}</div>`:`<div class="note">Noch keine Teile erfasst.<div class="btnrow" style="margin-top:10px"><button class="btn primary" data-act="partsDefault">Übliche Teile anlegen</button></div></div>`}
    <div class="btnrow" style="margin-top:12px"><button class="btn" data-act="pickItems" data-id="${d.id}">${ICON.parts}Aus dem Teilekatalog</button></div>
    <form class="composer" id="partForm" style="margin-top:10px"><input id="partName" placeholder="Einfaches Teil ohne Katalog" aria-label="Teil" list="partSuggest"><input id="partQty" type="number" min="1" value="1" aria-label="Anzahl" style="flex:0 0 64px"><button class="btn" type="submit">Hinzufügen</button></form><datalist id="partSuggest">${PART_SUGGEST.map(x=>`<option value="${esc(x)}">`).join('')}</datalist></div>
    ${d.oldParts.length?`<div class="block"><h3>Früher verbaut</h3><div class="links">${d.oldParts.map(o=>`<div class="linkrow"><span class="lt"><span class="t1">${esc(o.name)} ${o.artnr?`<span class="art">${esc(o.artnr)}</span>`:''}</span><span class="t2">ausgebaut ${fmtDate(o.to)} von ${esc(o.user)} · ${esc(o.reason)}</span></span></div>`).join('')}</div></div>`:''}`;
}
const orderText=(d,x)=>{const i=itemById(x.itemId);return [`Ersatzteil für Tür ${d.nr} (${proj().name}, ${[d.floor,d.room].filter(Boolean).join(', ')})`,`${i.cat}: ${i.name}`,i.maker&&`Hersteller: ${i.maker}`,i.artnr&&`Artikelnummer: ${i.artnr}`,i.variant&&`Ausführung: ${i.variant}`,`Menge: ${x.qty||1}`,i.source&&`Ursprünglich bezogen bei: ${i.source}`].filter(Boolean).join('\n');};
function partSheet(d,x){
  const i=x.itemId&&itemById(x.itemId),docs=i?itemDocs(i):[];
  openSheet(`<p class="sub" style="margin:0">${esc(i?i.cat:'Teil')} an <span class="nr">${esc(d.nr)}</span></p><h2>${esc(partName(x))}</h2>
    ${i?`<div class="artbig"><span>Artikelnummer</span><b>${esc(i.artnr||'fehlt')}</b>${i.artnr?`<button class="btn" data-act="copy" data-v="${esc(i.artnr)}">Kopieren</button>`:''}</div>
    <dl class="params">${fact('Hersteller',esc(i.maker))}${fact('Ausführung',esc(i.variant))}${fact('Bezogen bei',esc(i.source))}${fact('Eingebaut',x.date?fmtDate(x.date):'')}${fact('Hinterlegter Ersatz',esc(i.subst))}${fact('Auch verbaut an',plural(i.doorIds.length-1,'weiteren Tür','weiteren Türen'))}</dl>
    ${docs.length?`<h3>Unterlagen</h3><div class="rowlist">${docs.map(o=>`<button class="docrow" data-act="viewDoc" data-id="${o.id}"><img class="docthumb sm" src="${o.thumb}" alt=""><span class="dt"><span class="t1">${esc(o.name)}</span><span class="t2">${DOC_CAT[o.cat]}</span></span></button>`).join('')}</div>`:''}`:''}
    <div class="btnrow" style="margin-top:16px">${i?`<button class="btn primary" data-act="reorder" data-id="${x.id}">Nachbestellen</button><button class="btn" data-act="swapPart" data-id="${x.id}">${ICON.swap}Teil tauschen</button><button class="btn" data-act="openItem" data-id="${i.id}">Im Katalog öffnen</button>`:''}<button class="btn ghost danger" data-act="partRemove" data-id="${x.id}">Von der Tür entfernen</button></div>`,'Teil');
}
function swapSheet(d,x){
  const i=itemById(x.itemId),z=docsOfDoor(d).filter(o=>o.doc.cat==='zulassung').map(o=>o.doc),alt=itemsOf().filter(y=>y.cat===i.cat&&y!==i);
  openSheet(`<h2>${esc(i.name)} tauschen</h2><p class="sub">Das alte Teil bleibt in der Akte unter „Früher verbaut“.</p>
    ${needsZul(d)?`<div class="warnbox" style="margin:0 0 14px">${ICON.alert}<div><b>${esc(d.fire)}-Tür: Passt das neue Teil zur Zulassung?</b><br>Ein ungeeignetes Teil kann dazu führen, dass diese Tür ihrem Nachweis nicht mehr entspricht. Entscheiden muss das eine Fachperson.${i.subst?`<br>Hinterlegter Ersatz: ${esc(i.subst)}`:''}</div></div>${z.length?`<div class="rowlist">${z.map(o=>`<button class="docrow" data-act="viewDoc" data-id="${o.id}"><img class="docthumb sm" src="${o.thumb}" alt=""><span class="dt"><span class="t1">${esc(o.name)}</span><span class="t2">${esc(o.nr)}</span></span></button>`).join('')}</div>`:'<p class="note">Es ist keine Zulassung hinterlegt.</p>'}`:''}
    <form id="swapForm" class="form" autocomplete="off" data-id="${x.id}" style="margin-top:14px">
      <div class="field" style="grid-column:1/-1"><label for="sw_pick">Neues Teil</label><select id="sw_pick"><option value="same">Gleiches Teil: ${esc(i.name)}</option>${alt.map(y=>`<option value="${y.id}">${esc(y.name)}${y.artnr?` (${esc(y.artnr)})`:''}</option>`).join('')}${can('edit')||can('add')?'<option value="new">Anderes Teil eintragen</option>':''}</select></div>
      <div class="field sw-new" hidden><label for="sw_name">Hersteller und Modell</label><input id="sw_name"></div><div class="field sw-new" hidden><label for="sw_art">Artikelnummer</label><input id="sw_art"></div>
      <div class="field" style="grid-column:1/-1"><label for="sw_why">Grund</label><input id="sw_why" required placeholder="z. B. Gestänge verkratzt"></div>
      ${needsZul(d)?`<div class="field" style="grid-column:1/-1"><label for="sw_ok">Wer hat die Eignung geprüft?</label><input id="sw_ok" required placeholder="Name und Grundlage"></div>`:''}
      <div class="formbar" style="grid-column:1/-1"><button type="button" class="btn ghost" data-act="closeSheet">Abbrechen</button><button class="btn primary" type="submit">Tausch eintragen</button></div></form>`,'Teil tauschen');
}
function itemSheet(i){
  const docs=docsOf().sort((a,b)=>DOC_ORDER.indexOf(a.cat)-DOC_ORDER.indexOf(b.cat)||a.name.localeCompare(b.name,'de'));
  const docRows=docs.map(x=>pickRow('docItem',x.id,i.id,x.itemIds.includes(i.id),`<span class="r1">${esc(x.name)}</span><br><span class="r2">${esc([DOC_CAT[x.cat],x.nr].filter(Boolean).join(' · '))}</span>`,(x.name+' '+x.nr+' '+DOC_CAT[x.cat]).toLowerCase())).join('');
  const F=[['name','Produkt / Modell'],['maker','Hersteller'],['artnr','Artikelnummer'],['variant','Ausführung'],['source','Bezogen bei'],['subst','Hinterlegter Ersatz'],['note','Bemerkung']];
  openSheet(`<div class="dochead"><span class="projicon" style="width:56px;height:56px">${ICON.parts}</span><div style="min-width:0"><span class="badge">${esc(i.cat)}</span><h2>${esc(i.name)}</h2><p class="sub" style="margin-bottom:0">Einmal im Katalog, verbaut an ${plural(i.doorIds.length,'Tür','Türen')}. Eine Änderung hier gilt für alle.</p></div></div>
    <h3>Angaben</h3><form id="itemForm" class="form" autocomplete="off" data-id="${i.id}"><div class="field"><label for="it_cat">Kategorie</label><select id="it_cat">${ITEM_CATS.map(c=>`<option ${i.cat===c?'selected':''}>${esc(c)}</option>`).join('')}</select></div>${F.map(([k,l])=>`<div class="field"><label for="it_${k}">${l}</label><input id="it_${k}" data-k="${k}" value="${esc(i[k]||'')}" ${k==='name'?'required':''}></div>`).join('')}<div class="formbar" style="grid-column:1/-1;margin-top:0"><button type="button" class="btn ghost danger" data-act="archiveItem" data-id="${i.id}">Archivieren</button><span class="spacer"></span><button type="submit" class="btn primary">Speichern</button></div></form>
    <h3>Unterlagen <span class="cnt" data-cnt-for="pickDocsOfItem"></span></h3><div class="rowlist scrollbox" id="pickDocsOfItem">${docRows||'<div class="note">Noch keine Dokumente.</div>'}</div><div class="btnrow" style="margin-top:8px"><button class="btn" data-act="newDocForItem" data-id="${i.id}">${ICON.upload}Datenblatt hochladen</button></div>
    <h3>Verbaut an</h3><div class="chips wrap">${i.doorIds.map(door).filter(d=>d&&!d.archived).sort(byNr).slice(0,60).map(d=>`<button class="chip" data-act="open" data-id="${d.id}">${esc(d.nr)}</button>`).join('')}${i.doorIds.length>60?`<span class="muted">und ${i.doorIds.length-60} weitere</span>`:''}</div>`,'Anbauteil');
  updatePickCounts();
}
function tabNachweise(d){
  const dd=docsOfDoor(d),grp=DOC_ORDER.map(c=>[c,dd.filter(o=>o.doc.cat===c)]).filter(([,l])=>l.length);
  const miss=needsZul(d)?['zulassung','ue'].filter(c=>!dd.some(o=>o.doc.cat===c)):[];
  return `${miss.length?`<div class="warnbox">${ICON.alert}<div>Es fehlt: ${miss.map(c=>DOC_CAT[c]).join(' und ')}</div></div>`:''}<div class="block">${grp.map(([c,l])=>`<h3>${DOC_CAT_PL[c]}</h3><div class="rowlist" style="margin-bottom:16px">${l.map(({doc:x,via})=>{const n=doorsOfDoc(x).length;return `<div class="docrow"><button class="docopen" data-act="viewDoc" data-id="${x.id}"><img class="docthumb" src="${x.thumb}" alt="" loading="lazy"><span class="dt"><span class="t1">${esc(x.name)}</span><span class="t2">${esc([x.nr,x.valid?'gültig bis '+fmtDate(x.valid):'',via?`über ${via.cat}`:''].filter(Boolean).join(' · '))}</span><span class="badges"><span class="badge">1 Datei für ${plural(n,'Tür','Türen')}</span>${x.pub?'<span class="badge dc-zulassung">Kurzseite</span>':''}${x.valid&&daysUntil(x.valid)<0?'<span class="badge due">abgelaufen</span>':''}</span></span></button>${via?'':`<button class="iconbtn sm" data-act="unlinkDoc" data-doc="${x.id}" data-door="${d.id}" aria-label="Verknüpfung lösen">${ICON.close}</button>`}</div>`;}).join('')}</div>`).join('')||'<p class="editing-note" style="margin:0 0 12px">Noch keine Unterlagen verknüpft.</p>'}
    <div class="btnrow"><button class="btn" data-act="pickDocs" data-id="${d.id}">${ICON.docs}Vorhandene verknüpfen</button><button class="btn" data-act="newDocFor" data-ids="${d.id}">${ICON.upload}Hochladen</button></div></div>`;
}
function tabAbsprachen(d){
  const l=talksOf(d);
  return `<div class="block"><div class="btnrow" style="margin-bottom:14px"><button class="btn primary" data-act="newTalk">${ICON.plus}Absprache festhalten</button></div>
    ${l.map(t=>{const x=t.docId&&docById(t.docId);return `<article class="talk"><header><b>${esc(t.title)}</b><button class="tag ${t.state==='frei'?'s-erledigt':'s-pruefung'}" data-act="toggleTalk" data-id="${t.id}">${t.state==='frei'?'Freigegeben':'Offen'}</button></header><p>${esc(t.text)}</p>${x?`<button class="linkbtn" data-act="viewDoc" data-id="${x.id}">${esc(x.name)}</button>`:''}<footer>${fmtDate(t.date)} · ${esc(t.people)}${t.doorIds.length>1?` · gilt für ${t.doorIds.length} Türen`:''}<br>festgehalten von ${esc(t.user)}</footer></article>`;}).join('')||'<p class="editing-note" style="margin:0">Noch nichts festgehalten. Hier steht später, wer was wann mit Architekt, Planer oder Bauherr vereinbart hat.</p>'}</div>`;
}
function talkSheet(d){
  const same=doorsOf().filter(x=>x!==d),n1=same.filter(x=>x.type===d.type&&x.fire===d.fire).length,n2=same.filter(x=>x.floor===d.floor).length;
  openSheet(`<h2>Absprache festhalten</h2><p class="sub"><span class="nr">${esc(d.nr)}</span> · ${esc(d.name)}</p><form id="talkForm" class="form" autocomplete="off">
    <div class="field" style="grid-column:1/-1"><label for="tk_title">Thema</label><input id="tk_title" required placeholder="z. B. Freilauf am Türschließer"></div>
    <div class="field" style="grid-column:1/-1"><label for="tk_text">Was wurde vereinbart?</label><textarea id="tk_text" required></textarea></div>
    <div class="field"><label for="tk_people">Mit wem?</label><input id="tk_people" required placeholder="z. B. Architektin, Bauherr"></div><div class="field"><label for="tk_date">Datum</label><input id="tk_date" type="date" value="${today()}" required></div>
    <div class="field"><label for="tk_state">Stand</label><select id="tk_state"><option value="frei">Freigegeben</option><option value="offen">Noch offen</option></select></div>
    <div class="field"><label for="tk_scope">Gilt für</label><select id="tk_scope"><option value="one">nur diese Tür</option>${n1?`<option value="type">alle ${esc(d.fire==='ohne'?d.type:d.fire+' '+d.type)} (${n1+1})</option>`:''}${n2?`<option value="floor">alle im ${esc(d.floor)} (${n2+1})</option>`:''}</select></div>
    <div class="field" style="grid-column:1/-1"><label for="tk_doc">Unterlage dazu</label><select id="tk_doc"><option value="">keine</option>${docsOf().map(x=>`<option value="${x.id}">${esc(DOC_CAT[x.cat]+': '+x.name)}</option>`).join('')}</select></div>
    <div class="formbar" style="grid-column:1/-1"><button type="button" class="btn ghost" data-act="closeSheet">Abbrechen</button><button class="btn primary" type="submit">Festhalten</button></div></form>`,'Absprache');
}
const PHOTO_KIND={einbau:'Einbau',gesamt:'Gesamtansicht',zustand:'Zustand',schaden:'Schaden',aenderung:'Änderung'};
function tabEinbau(d){
  const I=d.install||{};
  return `<div class="block"><h3>Fotos</h3><div class="files big">${d.photos.map(p=>`<button class="file" data-act="viewPhoto" data-id="${p.id}"><img src="${p.src}" alt="" loading="lazy"><span><b>${PHOTO_KIND[p.kind]||''}</b> · ${esc(p.text||fmtDate(p.ts))}</span></button>`).join('')}${photoAdd('einbau')}</div></div>
    <div class="block"><h3>Montage</h3><dl class="params">${fact('Eingebaut am',I.date?fmtDate(I.date):'')}${fact('Eingebaut von',esc([I.fitter,I.firm].filter(Boolean).join(', ')))}${fact('Befestigung',esc(I.fixing))}${fact('Hinterfüllung',esc(I.fill))}${fact('Bodenanschluss',esc(I.floor))}</dl></div>
    <div class="block"><h3>Einstellwerte</h3>${d.settings.length?`<dl class="params">${d.settings.map(s=>fact(esc(s.k),`${esc(s.v)}<br><small class="muted">${fmtDate(s.ts)}, ${esc(s.user)}</small>`)).join('')}</dl>`:'<p class="editing-note" style="margin:0">Noch keine Werte, z. B. Schließkraft und Schließgeschwindigkeit des Türschließers.</p>'}<div class="btnrow" style="margin-top:10px"><button class="btn" data-act="settings">${ICON.edit}Montage und Einstellwerte</button></div></div>
    <div class="block"><h3>Änderungen an der Tür</h3>${d.changes.length?`<div class="links">${d.changes.map(c=>`<div class="linkrow"><span class="lt"><span class="t1">${esc(c.text)}</span><span class="t2">${fmtDate(c.date)} · ${esc(c.user)}${c.ok?` · Eignung: ${esc(c.ok)}`:''}</span></span></div>`).join('')}</div>`:'<p class="editing-note" style="margin:0">Keine Änderungen. Hier gehört zum Beispiel hin, wenn das Türblatt gekürzt wurde.</p>'}<div class="btnrow" style="margin-top:10px"><button class="btn" data-act="newChange">${ICON.plus}Änderung festhalten</button></div></div>`;
}
function tabPruefbuch(d){
  const bad=d.book.length?verifyBook(d):0;
  return `<div class="block"><div class="btnrow" style="margin-bottom:14px"><button class="btn primary" data-act="newEntry">${ICON.wrench}Neuer Eintrag</button>${d.book.length?`<button class="btn" data-act="printBook" data-id="${d.id}">${ICON.print}Drucken / PDF</button>`:''}</div>
    ${d.book.length?`<p class="seal ${bad?'bad':''}">${bad?`Prüfsumme ab Eintrag ${bad} verletzt`:'Prüfbuch unverändert seit der letzten Unterschrift'}</p>`:'<p class="editing-note" style="margin:0">Noch keine Einträge. Den Anfang macht die Inbetriebnahme.</p>'}
    <div class="rowlist">${d.book.slice().reverse().map(b=>{const mg=b.checks.filter(c=>c.v==='mangel').length;return `<button class="bookrow" data-act="viewEntry" data-no="${b.no}"><span class="bn num">${b.no}</span><span class="rt"><b>${BOOK[b.type]}</b> · ${fmtDate(b.date)}<br><span class="r2">${esc(b.user)}, ${esc(b.firm||b.role)}${b.note?`<br>${esc(b.note)}`:''}</span><span class="badges">${mg?`<span class="badge due">${plural(mg,'Mangel','Mängel')}</span>`:'<span class="badge dc-zulassung">ohne Mangel</span>'}</span></span><img src="${b.sign}" alt="Unterschrift"></button>`;}).join('')}</div></div>`;
}
function tabVerlauf(d){
  const rq=reqsOf(d);
  return `<div class="block"><form class="composer" id="noteForm"><input id="noteInput" placeholder="Notiz hinzufügen …" aria-label="Notiz"><button class="btn primary" type="submit">Hinzufügen</button></form>
    ${rq.length?`<h3>Meldungen</h3><div class="links" style="margin-bottom:18px">${rq.map(r=>reqLine(r,true)).join('')}</div>`:''}
    <h3>Alle Einträge</h3><ol class="timeline">${d.history.map(h=>`<li class="tl"><span class="dot ${h.kind}"></span><div><div class="tt">${esc(h.text)}</div><div class="tm">${esc(fmtDateTime(h.ts))} · ${esc(h.user)}</div></div></li>`).join('')}</ol></div>`;
}

/* ---------- Zeichnungen aus den Maßen ---------- */
function elevation(d){
  const W=Number(d.width)||1010,H=Number(d.height)||2135,k=230/Math.max(H,W*1.1),w=W*k,h=H*k,x=170-w/2,y=40,t=Math.max(5,(Number(d.spiegel)||30)*k*1.4),two=/2-flg/.test(d.type),slide=/Schiebe/.test(d.type),glass=/Rohrrahmen/.test(d.type),left=d.hand!=='DIN rechts';
  const col=glass?'#DDE9E6':'#E9E4D8',ink='#1E2422',mu='#6B7570';let s='';
  const leaf=(lx,lw,hl)=>{const hh=(Number(d.handleH)||1050)*k,hy=y+h-hh,hx=hl?lx+lw-9:lx+9;let o=`<rect x="${lx}" y="${y+t}" width="${lw}" height="${h-t-2}" fill="${col}" stroke="${ink}" stroke-width="1.2"/>`;
    if(glass)o+=`<rect x="${lx+10}" y="${y+t+10}" width="${lw-20}" height="${h-t-34}" fill="#F3FAF8" stroke="${ink}" stroke-width=".8"/><path d="M${lx+16} ${y+t+50}l${Math.min(24,lw-34)} -28M${lx+16} ${y+t+66}l${Math.min(32,lw-34)} -38" stroke="#BFD6D0" stroke-width="1.4"/>`;
    if(!slide)[.12,.5,.86].forEach(f=>{o+=`<rect x="${hl?lx-2.500:lx+lw-1.500}" y="${y+h*f}" width="4" height="13" fill="${ink}"/>`;});
    return o+`<rect x="${hx-3}" y="${hy-8}" width="6" height="24" rx="2" fill="${ink}"/>${slide?'':`<rect x="${hl?hx-16:hx}" y="${hy-4}" width="16" height="3.500" rx="1.500" fill="${ink}"/>`}`;};
  s+=`<rect x="20" y="${y-22}" width="300" height="${h+22}" fill="url(#hx${d.id})"/><rect x="${x-3}" y="${y-3}" width="${w+6}" height="${h+3}" fill="#fff"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#C9CFCB" stroke="${ink}" stroke-width="1.200"/>`;
  const iw=w-2*t;s+=two?leaf(x+t,iw/2,true)+leaf(x+t+iw/2,iw/2,false):leaf(x+t,iw,left);
  if(typeof S!=='undefined'&&S&&idx().items.has(d.id)&&(hasCat(d,'Obentürschließer')||hasCat(d,'Feststellanlage')))(two?[x+t+6,x+w-t-42]:[left?x+t+6:x+w-t-42]).forEach(cx=>{s+=`<rect x="${cx}" y="${y+t+3}" width="36" height="8" rx="1.500" fill="#0E6E5C"/>`;});
  s+=`<path d="M10 ${y+h}H330" stroke="${ink}" stroke-width="2"/>`;
  const dim=(x1,y1,x2,y2,txt,rot)=>`<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${mu}" stroke-width=".9"/>${[[x1,y1],[x2,y2]].map(([a,b])=>`<path d="M${a-3} ${b+3}l6 -6" stroke="${ink}" stroke-width="1.200"/>`).join('')}<text x="${(x1+x2)/2+(rot?-5:0)}" y="${(y1+y2)/2+(rot?0:-4)}" ${rot?`transform="rotate(-90 ${(x1+x2)/2-5} ${(y1+y2)/2})"`:''} text-anchor="middle" font-size="12" font-weight="600" fill="${ink}" stroke="#fff" stroke-width="3" paint-order="stroke">${txt}</text>`;
  s+=dim(x,y+h+22,x+w,y+h+22,d.width||'?')+dim(x+w+22,y,x+w+22,y+h,d.height||'?',true);
  if(d.handleH)s+=dim(x-16,y+h-d.handleH*k,x-16,y+h,d.handleH,true);
  return `<svg class="draw" viewBox="0 0 340 ${Math.round(y+h+34)}" role="img" aria-label="Ansicht der Tür"><defs><pattern id="hx${d.id}" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="7" fill="#F4F2EC"/><path d="M0 0V7" stroke="#DAD6CB" stroke-width="1.500"/></pattern></defs><rect width="340" height="400" fill="#fff"/>${s}</svg>`;
}
function frameSection(d){
  const ink='#1E2422',t=(x,y,s,a='middle')=>`<text x="${x}" y="${y}" text-anchor="${a}" font-size="12" font-weight="600" fill="${ink}">${s}</text>`,v=x=>x||'?';
  return `<svg class="draw" viewBox="0 0 340 264" role="img" aria-label="Schnitt durch die Zarge"><rect width="340" height="264" fill="#fff"/><rect x="20" y="80" width="120" height="100" fill="#EDE9DE" stroke="${ink}"/><path d="${Array.from({length:11},(_,i)=>`M${22+i*11} 178l12 -96`).join('')}" stroke="#D3CDBD" stroke-width="1.200"/>
    <rect x="140" y="80" width="26" height="100" fill="#F6E7C8"/><path d="${Array.from({length:8},(_,i)=>`M142 ${88+i*12}q6 -6 11 0t11 0`).join('')}" stroke="#D9B66B" fill="none"/>
    <path d="M118 88V74H172V102H196V134H172V186H118V172" fill="none" stroke="${ink}" stroke-width="4"/><rect x="176" y="106" width="140" height="0" /><rect x="180" y="76" width="140" height="24" fill="#E4F3EF" stroke="${ink}"/><rect x="172" y="98" width="8" height="8" rx="3" fill="#1E2422"/>
    <path d="M118 58H172M118 53v10M172 53v10" stroke="${ink}"/>${t(145,48,`Spiegel ${v(d.spiegel)}`)}
    <path d="M100 80V180" stroke="${ink}" stroke-width="0"/><path d="M212 76V186M207 76h10M207 186h10" stroke="${ink}"/>${t(222,150,`Maulweite ${v(d.maul)}`,'start')}
    <path d="M10 80V180M5 80h10M5 180h10" stroke="${ink}"/>${t(20,206,`Wand ${v(d.wall)}`,'start')}${t(250,92,'Türblatt')}${t(153,232,'Hinterfüllung')}<path d="M153 220V176" stroke="${ink}" stroke-dasharray="3 2"/></svg>`;
}

/* ---------- Vorgänge: Kunde meldet an der Tür, Firma bearbeitet ---------- */
const REQ_KIND={mangel:'Mangel',wartung:'Wartungsanfrage',frage:'Frage'},REQ_STATE={neu:'Gemeldet',arbeit:'In Bearbeitung',erledigt:'Erledigt'},REQ_NEXT={neu:'arbeit',arbeit:'erledigt'};
function addReq(o){
  const r=Object.assign({id:uid(),projectId:proj().id,kind:'mangel',text:'',by:me().name,byRole:roleLabel(),contact:'',ts:nowIso(),state:'neu',date:'',photo:'',notes:[],doorIds:[]},o);
  r.no=1+Math.max(0,...S.reqs.map(x=>x.no||0));S.reqs.push(r);
  r.doorIds.forEach(id=>{const d=door(id);if(!d)return;d.history.unshift({ts:r.ts,user:r.by,kind:r.kind==='mangel'?'change':'note',text:`${REQ_KIND[r.kind]} gemeldet: ${r.text}`});});
  touch();return r;
}
function reqSheet(ids,kind){
  const ds=ids.map(door).filter(Boolean),d=ds[0],s=idx().project.get(d.projectId)?.service||{};sheetState={photos:[],ids};kind=kind||'mangel';
  openSheet(`<h2>${ds.length>1?`Wartung für ${ds.length} Türen anfragen`:'Zu dieser Tür melden'}</h2><p class="sub">${ds.length>1?esc(ds.slice(0,8).map(x=>x.nr).join(', '))+(ds.length>8?' …':''):`<span class="nr">${esc(d.nr)}</span> · ${esc([d.name,d.floor,d.room].filter(Boolean).join(' · '))}`}${s.firm?`<br>Geht an ${esc(s.firm)}${s.phone?`, Tel. ${esc(s.phone)}`:''}`:''}</p>
    <form id="reqForm" class="form" autocomplete="off"><div class="kinds" style="grid-column:1/-1">${Object.entries(REQ_KIND).map(([k,l])=>`<label><input type="radio" name="rk" value="${k}" ${k===kind?'checked':''}><span>${l}</span></label>`).join('')}</div>
    <div class="field" style="grid-column:1/-1"><label for="rq_text">Worum geht es?</label><textarea id="rq_text" required placeholder="z. B. Tür fällt nicht mehr ins Schloss">${kind==='wartung'?'Bitte Wartung einplanen.':''}</textarea></div>
    ${ui.pub?`<div class="field"><label for="rq_by">Dein Name</label><input id="rq_by" required></div><div class="field"><label for="rq_contact">Telefon oder E-Mail für Rückfragen</label><input id="rq_contact"></div>`:`<div class="field"><label for="rq_date">Wunschtermin</label><input id="rq_date" type="date" min="${today()}"></div>`}
    <div class="files" id="enPhotos" style="grid-column:1/-1">${photoAdd('entry')}</div>
    <div class="formbar" style="grid-column:1/-1"><button type="button" class="btn ghost" data-act="closeSheet">Abbrechen</button><button class="btn primary" type="submit">Meldung eintragen</button></div></form><p class="note" style="margin-top:12px">Vorführversion: Die Meldung erscheint in den Vorgängen auf diesem Gerät, es wird nichts verschickt.</p>`,'Melden');
}
function reqDetail(r){
  const p=idx().project.get(r.projectId),firm=can('firm',p),ds=r.doorIds.map(door).filter(Boolean),d=ds[0],notes=r.notes.filter(n=>firm||!n.intern);
  const its=d?itemsOfDoor(d).slice(0,4):[],z=d?docsOfDoor(d).find(o=>o.doc.cat==='zulassung')?.doc:null;
  openSheet(`<p class="sub" style="margin:0">Vorgang ${r.no} · ${esc(p?.name||'')}</p><h2>${esc(r.text)}</h2>
    <ol class="steps">${Object.entries(REQ_STATE).map(([k,l])=>{const o=Object.keys(REQ_STATE),n=o.indexOf(r.state),i=o.indexOf(k);return `<li class="${i<n||r.state==='erledigt'?'done':i===n?'now':''}">${l}</li>`;}).join('')}</ol>
    <dl class="params">${fact('Art',REQ_KIND[r.kind])}${fact('Gemeldet von',`${esc(r.by)}${r.contact?`<br>${esc(r.contact)}`:''}`)}${fact('Am',fmtDateTime(r.ts))}${fact(r.state==='neu'?'Wunschtermin':'Termin',r.date?fmtDate(r.date):'')}</dl>
    ${r.photo?`<div class="fileview" style="margin-top:12px"><img src="${r.photo}" alt="Foto zur Meldung"></div>`:''}
    <h3>${ds.length>1?plural(ds.length,'Tür','Türen'):'Tür'}</h3><div class="rowlist">${ds.slice(0,12).map(x=>`<button class="row" data-act="openAny" data-id="${x.id}"><span class="rt">${doorLabel(x)}</span><span class="linkbtn">Akte</span></button>`).join('')}</div>
    ${ds.length===1&&(its.length||z)?`<h3>${firm?'Zum Mitnehmen':'Teile an dieser Tür'}</h3><div class="links">${its.map(i=>`<div class="linkrow"><span class="lt"><span class="t1">${esc(i.name)}</span><span class="t2">${esc(i.cat)}</span></span><span class="art">${esc(i.artnr||'')}</span></div>`).join('')}${z?`<button class="linkrow" data-act="viewDoc" data-id="${z.id}"><span class="lt"><span class="t1">${esc(z.name)}</span><span class="t2">Zulassung ${esc(z.nr)}</span></span></button>`:''}</div>`:''}
    <h3>Verlauf</h3>${notes.map(n=>`<div class="rnote ${n.intern?'intern':''}"><p>${esc(n.text)}</p><small>${esc(n.user)} · ${fmtDateTime(n.ts)}${n.intern?' · nur für die Firma sichtbar':''}</small></div>`).join('')||'<p class="editing-note" style="margin:0">Noch keine Antwort.</p>'}
    <form id="reqNote" data-id="${r.id}" autocomplete="off" style="margin-top:12px"><div class="field"><label for="rn_text">Antwort oder Notiz</label><textarea id="rn_text" required></textarea></div><div class="formbar" style="margin-top:8px">${firm?'<label class="tick"><input type="checkbox" id="rn_int"> interne Notiz</label><span class="spacer"></span>':''}<button class="btn" type="submit">Eintragen</button></div></form>
    ${firm&&r.state!=='erledigt'?`<h3>Bearbeiten</h3><div class="btnrow">${r.state==='neu'?`<input type="date" id="rq_termin" value="${r.date||''}" min="${today()}" aria-label="Termin"><button class="btn primary" data-act="reqStep" data-id="${r.id}">Annehmen</button>`:`<button class="btn primary" data-act="reqStep" data-id="${r.id}">Als erledigt melden</button>`}</div>`:''}`,'Vorgang');
}
function reqList(){const ps=new Set(myProjects().map(p=>p.id));return S.reqs.filter(r=>ps.has(r.projectId)).sort((a,b)=>a.ts<b.ts?1:-1);}
function reqView(){
  const all=reqList(),firm=myProjects().some(p=>can('firm',p)),cols=Object.keys(REQ_STATE);
  const card=r=>{const d=door(r.doorIds[0]),p=idx().project.get(r.projectId),its=d&&r.kind==='mangel'?itemsOfDoor(d).slice(0,2):[];return `<button class="rcard" data-act="openReq" data-id="${r.id}"><span class="rtop"><span class="badge ${r.kind==='mangel'?'due':r.kind==='wartung'?'dc-zulassung':''}">${REQ_KIND[r.kind]}</span><span class="r2 num">${fmtDate(r.ts)}</span></span><b>${esc(r.text)}</b><span class="r2"><span class="nr">${esc(d?.nr||'')}</span> ${r.doorIds.length>1?`und ${r.doorIds.length-1} weitere`:esc([d?.floor,d?.room].filter(Boolean).join(' · '))}</span><span class="r2">${esc(p?.name||'')} · ${esc(r.by)}${r.date?` · Termin ${fmtDate(r.date)}`:''}</span>${its.length?`<span class="r2 rparts">${its.map(i=>esc(i.name)).join(', ')}</span>`:''}</button>`;};
  return `<div class="dash" style="max-width:1180px"><div class="dshead"><div class="dtitle"><h2>Vorgänge</h2><div class="sub">${firm?'Alle Meldungen und Wartungsanfragen deiner Kunden':'Meldungen zu deinen Türen und ihr Stand'}</div></div>${homeSeg()}</div>
    <div class="board">${cols.map(k=>{const l=all.filter(r=>r.state===k);return `<section><h3><span class="tag rq-${k}">${REQ_STATE[k]}</span><span class="num muted">${l.length}</span></h3>${l.slice(0,30).map(card).join('')||'<p class="pempty">Nichts offen.</p>'}</section>`;}).join('')}</div></div>`;
}

/* ---------- Start: Tür finden ---------- */
const HOME=[['find','Tür finden','search'],['req','Vorgänge','inbox'],['proj','Nach Projekten','byproj'],['total','Gesamt','home']];
function homeSeg(){return `<div class="seg dviewseg" role="group" aria-label="Startseite">${HOME.map(([k,l])=>`<button data-act="dashView" data-k="${k}" aria-pressed="${ui.dview===k}">${l}</button>`).join('')}</div>`;}
function remember(id){let l=[];try{l=JSON.parse(lsGet('dk.recent')||'[]');}catch(e){}lsSet('dk.recent',JSON.stringify([id,...l.filter(x=>x!==id)].slice(0,8)));}
function findView(){
  return `<div class="find"><div class="fhead">${homeSeg()}<h2>Welche Tür brauchst du?</h2>
    <label class="search xl">${ICON.search}<input id="fq" type="search" placeholder="Tür-Nr., Raum, Türcode, Bauteil …" value="${esc(ui.fq)}" autocomplete="off" aria-label="Tür suchen"></label>
    <div class="fbtns"><button class="btn primary" data-act="scan">${ICON.qr}Code scannen</button></div></div><div id="findBody">${findBody()}</div></div>`;
}
function doorRowBtn(d,withP){const rq=openReqs(d).length,nd=nextDuty(d),late=nd&&inUse(d)&&daysUntil(nd.next)<0;return `<button class="frow" data-act="openAny" data-id="${d.id}"><span class="nr">${esc(d.nr)}</span><span class="rt"><b>${esc(d.name||'Ohne Bezeichnung')}</b><br><span class="r2">${esc([d.floor,d.room,withP?idx().project.get(d.projectId)?.name:''].filter(Boolean).join(' · '))}</span></span><span class="badges">${needsZul(d)?`<span class="badge fire">${esc(d.fire)}</span>`:''}${rq?`<span class="badge due">${plural(rq,'Meldung','Meldungen')}</span>`:late?'<span class="badge due">Prüfung fällig</span>':''}</span></button>`;}
function findBody(){
  const ps=myProjects(),ids=new Set(ps.map(p=>p.id)),q=ui.fq.trim().toLowerCase();
  if(!ps.length)return '<div class="empty"><h3>Kein Projekt freigegeben</h3>Die Projektleitung vergibt den Zugang.</div>';
  if(q){
    const w=q.split(/\s+/),hit=S.doors.filter(d=>!d.archived&&ids.has(d.projectId)&&w.every(x=>doorText(d).includes(x))).sort((a,b)=>(doorText(b).startsWith(q)-doorText(a).startsWith(q))||byNr(a,b));
    return `<section class="fsec"><h3>${plural(hit.length,'Tür','Türen')} gefunden</h3><div class="flist">${hit.slice(0,30).map(d=>doorRowBtn(d,true)).join('')||'<p class="pempty">Prüfe die Nummer oder suche nach dem Raum.</p>'}</div>${hit.length>30?`<p class="muted">Die ersten 30 werden gezeigt. Mehr Suchwörter grenzen ein, z. B. „T30 OG“.</p>`:''}</section>`;
  }
  let rec=[];try{rec=JSON.parse(lsGet('dk.recent')||'[]').map(door).filter(d=>d&&!d.archived&&ids.has(d.projectId)).slice(0,4);}catch(e){}
  const all=S.doors.filter(d=>!d.archived&&ids.has(d.projectId)&&inUse(d)),late=[],soon=[];all.forEach(d=>{const n=nextDuty(d);if(!n)return;const k=daysUntil(n.next);k<0?late.push(d):k<=30&&soon.push(d);});
  const nr=reqList().filter(r=>r.state==='neu');
  return `<section class="fsec"><h3>Projekte</h3><div class="pgrid">${ps.map(p=>{const n=(idx().byProject.get(p.id)||[]).length,pl=S.plans.filter(x=>x.projectId===p.id&&!x.archived);return `<article class="pcard2">${pl[0]?`<button class="pthumb" data-act="goPlan" data-id="${p.id}" aria-label="Plan von ${esc(p.name)}"><img src="${pl[0].src}" alt=""></button>`:`<span class="pthumb none">Noch kein Plan</span>`}<div class="pc"><b>${esc(p.name)}</b><span class="r2">${esc(p.place||'')}</span><span class="r2">${PHASES[p.phase]} · ${plural(n,'Tür','Türen')} · ${roleLabel(p)}</span><div class="btnrow"><button class="btn" data-act="goPlan" data-id="${p.id}">${ICON.plan}Plan</button><button class="btn" data-act="goList" data-id="${p.id}">${ICON.list}Türliste</button></div></div></article>`;}).join('')}</div></section>
    <section class="fsec duo"><div><h3>Steht an</h3><div class="flist"><button class="frow" data-act="dashView" data-k="req"><b class="big num">${nr.length}</b><span class="rt">neue Meldungen</span></button><button class="frow" data-act="dashView" data-k="total"><b class="big num ${late.length?'late':''}">${late.length}</b><span class="rt">Türen mit überfälliger Prüfung</span></button><button class="frow" data-act="dashView" data-k="total"><b class="big num">${soon.length}</b><span class="rt">Türen in den nächsten 30 Tagen</span></button></div></div>
    <div><h3>Zuletzt geöffnet</h3><div class="flist">${rec.map(d=>doorRowBtn(d,true)).join('')||'<p class="pempty">Noch keine.</p>'}</div></div></section>`;
}

/* ---------- Kopf, Navigation, Listen ---------- */
function firstView(){ui.tab=PHASE_VIEWS[phase()][0];ui.pane=PHASE_PANES[phase()][0];}
function fixView(){
  if(!proj()||!member()){const l=myProjects();if(l.length)S.currentProjectId=l[0].id;}
  if(ui.tab!=='home'&&!VIEWS[ui.tab])ui.tab=PHASE_VIEWS[phase()][0];
  if(!PHASE_PANES[phase()].includes(ui.pane))ui.pane=PHASE_PANES[phase()][0];
}
function renderHeader(){
  const p=proj(),u=me();
  $('#projBtn').innerHTML=ui.tab==='home'?`<span class="pn"><span>doorku</span>${ICON.chev}</span><span class="ps">${plural(myProjects().length,'Projekt','Projekte')}</span>`:`<span class="pn"><span>${esc(p.name)}</span>${ICON.chev}</span><span class="ps">${esc([p.place,PHASES[p.phase]].filter(Boolean).join(' · '))}</span>`;
  $('#userBtn').innerHTML=`<span class="avatar">${esc(initials(u.name))}</span><span class="un">${esc(u.name)}<small>${esc(ui.tab==='home'?(u.firm||u.role||''):roleLabel())}</small></span>`;
}
function renderBottom(){
  let h=installHint()||'';
  if(!isWide()){
    const nav=(items,l)=>`<nav class="bottomnav" aria-label="${l}" style="grid-template-columns:repeat(${items.length},1fr)">${items.map(([k,t,i,cur,act])=>`<button class="navbtn" data-act="${act}" data-k="${k}" ${cur?'aria-current="page"':''}><span class="ni">${ICON[i]}</span>${t}</button>`).join('')}</nav>`;
    h+=ui.tab==='home'?nav(HOME.map(([k,l,i])=>[k,k==='proj'?'Projekte':l,i,ui.dview===k,'dashView']),'Startseite'):nav([['home','Start','home',false,'home'],...PHASE_VIEWS[phase()].map(k=>[k,VIEWS[k],k,ui.tab===k&&!ui.phoneDetail,'tab'])],'Hauptnavigation');
  }
  $('#bottom').innerHTML=h;
}
function badgesHtml(d){
  const b=[],ph=phase(),rq=openReqs(d).length;
  if(needsZul(d))b.push(`<span class="badge fire">${esc(d.fire)}</span>`);
  if(rq&&ph!=='nutzung')b.push(`<span class="badge due">${plural(rq,'Meldung','Meldungen')}</span>`);
  if(ph==='planung'){const c=completeness(d);if(c.n<c.of)b.push(`<span class="badge soon">Angaben ${c.n}/${c.of}</span>`);}
  if(ph==='bau'){const m=d.parts.filter(x=>x.state==='montiert').length;if(d.parts.length)b.push(`<span class="badge ${m===d.parts.length?'dc-zulassung':'soon'}">${m}/${d.parts.length} montiert</span>`);}
  if(ph==='nutzung'){if(condBadge(d))b.push(condBadge(d));if(serviceState(d)==='due')b.push('<span class="badge due">Prüfung überfällig</span>');}
  if(!d.planId&&!d.archived)b.push('<span class="badge nopin">nicht im Plan</span>');
  return b.length?`<div class="badges">${b.join('')}</div>`:'';
}
function condBadge(d){return d.condition==='Mangelhaft'?'<span class="badge due">Mangelhaft</span>':d.condition==='Pflegebedürftig'?'<span class="badge soon">Pflegebedürftig</span>':'';}
function gridDocBtn(d){const n=docsOfDoor(d).length,miss=needsZul(d)&&!hasZul(d);return `<button class="btn ${miss?'danger':''}" data-act="pickDocs" data-id="${d.id}">${n} Dok.${miss?' · Zul. fehlt':''}</button>`;}
function partsView(){
  const all=doorsOf().flatMap(d=>d.parts.map(x=>({d,x}))),f=ui.partState,m=all.filter(o=>o.x.state==='montiert').length;
  const chips=['alle',...PART_STATES].map(k=>`<button class="chip" data-act="partFilter" data-k="${k}" aria-pressed="${f===k}">${k==='alle'?'Alle':PART_STATE[k]} <span class="cnt num">${k==='alle'?all.length:all.filter(o=>o.x.state===k).length}</span></button>`).join('');
  const ds=doorsOf().slice().sort(byNr).filter(d=>d.parts.some(x=>f==='alle'||x.state===f));
  return `<div class="toolbar"><div class="sortrow" style="font-size:13.5px;color:var(--ink)"><b>Teile nach Einbauort</b><span class="muted">${m} von ${all.length} montiert</span></div><div class="bar"><i style="width:${all.length?Math.round(m/all.length*100):0}%"></i></div><div class="chips">${chips}</div></div>
    <div class="cards">${ds.slice(0,ui.shown).map(d=>`<section class="panel pgroup"><div class="pghead"><button class="pgt" data-act="open" data-id="${d.id}"><span class="nr">${esc(d.nr)}</span> ${esc(d.name||'')}<span class="r2">${esc([d.floor,d.room].filter(Boolean).join(' · '))}</span></button>${d.planId?`<button class="btn" data-act="planDoor" data-id="${d.id}">${ICON.pin}Plan</button>`:''}</div><div class="parts">${d.parts.filter(x=>f==='alle'||x.state===f).map(x=>`<div class="part"><span class="pn">${esc(partName(x))}${x.qty>1?` <span class="qty num">× ${x.qty}</span>`:''}${partCat(x)?`<span class="r2">${esc(partCat(x))}${itemById(x.itemId).artnr?' · '+esc(itemById(x.itemId).artnr):''}</span>`:''}${waitNote(d,x)}</span><button class="tag pt-${x.state}" data-act="partCycle" data-door="${d.id}" data-id="${x.id}">${PART_STATE[x.state]}</button></div>`).join('')}</div></section>`).join('')||'<div class="empty"><h3>Keine Teile in diesem Filter</h3>Wähle einen anderen Status.</div>'}${ds.length>ui.shown?'<button class="btn" data-act="showMore" style="justify-content:center">Weitere anzeigen</button>':''}</div>`;
}
function docSaving(docs){
  const size=x=>x.size||Math.round((x.src?.length||0)*.75),one=docs.reduce((a,x)=>a+size(x),0),links=docs.reduce((a,x)=>a+Math.max(1,doorsOfDoc(x).length),0);
  return docs.length?`<p class="saving"><b class="num">${docs.length} Dateien</b> versorgen <b class="num">${links} Türverknüpfungen</b>. Einzeln in jeder Tür abgelegt wären es ${links} Kopien.</p>`:'';
}
function docVersions(x){return x.versions?.length?`<div style="grid-column:1/-1"><div class="sub2">Frühere Fassungen</div>${x.versions.map(v=>`<div class="r2">${fmtDate(v.created)} · ${esc(v.fileName||'')} · ersetzt von ${esc(v.by||'')}</div>`).join('')}</div>`:'';}

/* Wartung: Kalender und Sammelanfrage */
function maintView(){
  const ds=doorsOf(),rows=ds.map(d=>({d,n:nextDuty(d)})),late=[],soon=[],later=[],none=[];
  rows.forEach(o=>{if(!o.n){none.push(o);return;}o.k=daysUntil(o.n.next);(o.k<0?late:o.k<=60?soon:later).push(o);});
  [late,soon,later].forEach(l=>l.sort((a,b)=>a.n.next-b.n.next||byNr(a.d,b.d)));
  const now=new Date(),months=Array.from({length:12},(_,i)=>{const m=new Date(now.getFullYear(),now.getMonth()+i,1);return {m,n:rows.filter(o=>o.n&&(o.n.next.getFullYear()===m.getFullYear()&&o.n.next.getMonth()===m.getMonth()||i===0&&o.k<0)).length};}),mx=Math.max(1,...months.map(x=>x.n));
  const row=({d,n,k})=>`<div class="mrow"><button class="mt" data-act="open" data-id="${d.id}"><span class="t1"><span class="nr">${esc(d.nr)}</span> ${esc(d.name)}</span><span class="t2">${esc([d.floor,d.room].filter(Boolean).join(' · '))}</span><span class="t2">${n?`${n.l} · ${k<0?'überfällig '+relDays(k):relDays(k)}`:'kein Prüfdatum hinterlegt'}</span></button><button class="btn" data-act="newEntry" data-id="${d.id}">${ICON.wrench}<span class="hide-s">Prüfen</span></button></div>`;
  const grp=(t,l,e)=>l.length||e?`<section class="panel"><h3>${t}<span class="cnt num">${l.length||''}</span></h3>${l.slice(0,ui.shown).map(row).join('')||`<div class="pempty">${e}</div>`}${l.length>ui.shown?'<button class="more dpopen" data-act="showMore">Weitere anzeigen</button>':''}</section>`:'';
  const rq=S.reqs.filter(r=>r.projectId===proj().id&&r.kind==='wartung'&&r.state!=='erledigt');
  return `<div class="dash" style="max-width:900px;margin:0"><section class="panel cal"><h3>Fällige Prüfungen, nächste zwölf Monate</h3><div class="months">${months.map(x=>`<div><span class="num">${x.n||''}</span><i style="height:${Math.round(x.n/mx*64)+2}px" class="${x.m.getMonth()===now.getMonth()&&late.length?'late':''}"></i><small>${x.m.toLocaleDateString('de-DE',{month:'short'}).replace('.','')}</small></div>`).join('')}</div>
      <div class="btnrow" style="padding:0 14px 14px">${late.length+soon.length?`<button class="btn primary" data-act="askService">${ICON.inbox}Wartung für ${plural(late.length+soon.length,'Tür','Türen')} anfragen</button>`:''}<button class="btn" data-act="ics">Erinnerungen in Kalender</button></div></section>
    ${rq.length?`<section class="panel"><h3>Laufende Wartungsanfragen</h3>${rq.map(r=>reqLine(r)).join('')}</section>`:''}
    ${grp('Überfällig',late,'Keine Prüfung überfällig.')}${grp('In den nächsten 60 Tagen',soon,'Keine.')}${grp('Später',later)}${grp('Ohne Prüfdatum',none)}</div>`;
}

/* In der Nutzung zählt der Zustand der Tür, vorher der Bearbeitungsstand */
const USE_STATE={ok:['erledigt','in Ordnung'],meldung:['offen','Meldung offen'],faellig:['pruefung','Prüfung fällig'],ohne:['geplant','ohne Prüfdatum']};
const useState=d=>openReqs(d).length?'meldung':({due:'faellig',soon:'faellig',ok:'ok'})[serviceState(d)]||'ohne';
const stateKey=d=>inUse(d)?useState(d):d.status;
const stateOpts=()=>phase()==='nutzung'?Object.entries(USE_STATE).map(([k,v])=>[k,v[1]]):STATUS_ORDER.map(k=>[k,STATUS[k]]);
const stateTag=d=>inUse(d)?`<span class="tag s-${USE_STATE[useState(d)][0]}">${USE_STATE[useState(d)][1]}</span>`:`<span class="tag s-${d.status}">${STATUS[d.status]}</span>`;

/* Plan */
function pinState(d){
  if(openReqs(d).length)return ['#D9532A','offene Meldung'];
  const ph=phase();
  if(ph==='nutzung')return {ok:['#0E6E5C','in Ordnung'],faellig:['#C98A12','Prüfung fällig'],ohne:['#6B7570','ohne Prüfdatum']}[useState(d)];
  if(ph==='bau'){const m=d.parts.filter(x=>x.state==='montiert').length;return d.parts.length&&m===d.parts.length?['#0E6E5C','montiert']:m?['#C98A12','in Montage']:['#6B7570','noch nicht begonnen'];}
  return completeness(d).missing.length?['#C98A12','Angaben fehlen']:['#0E6E5C','vollständig'];
}
function pinHtml(d){return `<button class="pin" data-act="pin" data-id="${d.id}" style="left:${d.x}%;top:${d.y}%" ${ui.ticketId===d.id?'aria-current="true"':''} aria-label="${esc(d.nr)} ${esc(d.name)}">${pinSvg(pinState(d)[0])}<span class="pl">${esc(d.nr)}</span></button>`;}
function ticketHtml(d){
  const nd=nextDuty(d),[c,l]=pinState(d);
  return `<div class="ticket" role="dialog" aria-label="Tür ${esc(d.nr)}"><div class="th"><div><div class="nr">${esc(d.nr)}</div><h3>${esc(d.name||'Ohne Bezeichnung')}</h3><span class="r2 muted">${esc([d.room,d.type,needsZul(d)?d.fire:''].filter(Boolean).join(' · '))}</span></div><button class="iconbtn" data-act="closeTicket" aria-label="Schließen">${ICON.close}</button></div>
    <dl class="rows"><dt>Stand</dt><dd style="color:${c==='#6B7570'?'inherit':''}">${l}</dd>${phase()==='nutzung'&&nd?`<dt>Nächste Frist</dt><dd class="num">${fmtDate(nd.next.toISOString())}</dd>`:''}</dl>
    <div class="tb"><button class="btn primary" data-act="open" data-id="${d.id}">Türakte öffnen</button><button class="btn" data-act="newReq" data-id="${d.id}">Melden</button><button class="btn" data-act="movePin" data-id="${d.id}">Verschieben</button></div></div>`;
}
function planView(){
  const ps=plansOf(),p=currentPlan(),count=new Map();doorsOf().forEach(d=>{if(d.planId)count.set(d.planId,(count.get(d.planId)||0)+1);});
  const pick=ps.length>6?`<select id="planSel" aria-label="Plan wählen">${ps.map(x=>`<option value="${x.id}" ${p?.id===x.id?'selected':''}>${esc(x.name)} (${count.get(x.id)||0})</option>`).join('')}</select>`:ps.map(x=>`<button class="chip" data-act="plan" data-id="${x.id}" aria-pressed="${p?.id===x.id}">${esc(x.name)} <span class="cnt num">${count.get(x.id)||0}</span></button>`).join('');
  const bar=`<div class="planbar"><div class="chips">${pick}<button class="chip add" data-act="upload">${ICON.plus.replace('<svg','<svg width="14" height="14"')} Plan</button></div>${p?`<button class="iconbtn" data-act="planMenu" aria-label="Plan verwalten">${ICON.dots}</button>`:''}</div>`;
  if(!p)return `<div class="planview">${bar}<div class="stage"><div class="planempty"><div><h3>Noch kein Plan im Projekt</h3>Lade einen Grundriss als PDF oder Bild. Jede PDF-Seite wird ein eigener Plan.<br><button class="btn primary" data-act="upload">${ICON.upload}Plan hochladen</button></div></div></div></div>`;
  const on=doorsOf().filter(d=>d.planId===p.id&&d.x!=null).sort((a,b)=>a.y-b.y),leg=new Map(on.map(d=>pinState(d)).map(([c,l])=>[l,c]));
  const t=ui.ticketId&&door(ui.ticketId)?.planId===p.id?ticketHtml(door(ui.ticketId)):'',pd=ui.placing?.doorId&&door(ui.placing.doorId);
  return `<div class="planview">${bar}<div class="stage"><div class="vp" id="vp"><div class="canvas ${ui.placing?'placing':''} ${on.length>60?'dense':''}" id="canvas" style="width:calc(${ui.zoom*100}% - 32px)"><img src="${p.src}" alt="Plan ${esc(p.name)}" draggable="false">${on.map(pinHtml).join('')}${ui.pendingPos?.planId===p.id?`<div class="pin ghost" style="left:${ui.pendingPos.x}%;top:${ui.pendingPos.y}%">${pinSvg('#FF7A50')}</div>`:''}</div></div>
    <div class="legend">${[...leg].map(([l,c])=>`<span><i style="background:${c}"></i>${l}</span>`).join('')}</div>
    <div class="zoom"><button data-act="zoomIn" aria-label="Vergrößern">+</button><button data-act="zoomOut" aria-label="Verkleinern">−</button><button data-act="zoomFit" aria-label="Plan einpassen">${ICON.fit}</button></div>
    ${ui.placing?`<div class="banner"><span>${pd?`${esc(pd.nr)}: Tippe auf die Position im Plan`:'Tippe auf die Stelle der neuen Tür'}</span><button data-act="cancelPlacing">Abbrechen</button></div>`:''}${t}${ui.placing||t?'':`<button class="fab" data-act="startPlacing">${ICON.plus}<span>Tür setzen</span></button>`}</div></div>`;
}
function planMenuSheet(){
  const p=currentPlan();if(!p)return;
  openSheet(`<h2>Plan „${esc(p.name)}“</h2><p class="sub">Stand vom ${fmtDate(p.created)} · ${plural(doorsOf().filter(d=>d.planId===p.id).length,'Tür','Türen')} platziert</p>
    <form id="renamePlan" class="form" autocomplete="off"><div class="field" style="grid-column:1/-1"><label for="rp_name">Name des Plans</label><input id="rp_name" value="${esc(p.name)}" required></div><div class="formbar" style="grid-column:1/-1;margin-top:0"><button class="btn primary" type="submit">Umbenennen</button></div></form>
    <h3>Neuer Planstand</h3><p class="note">Der neue Plan ersetzt das Bild, die Türen bleiben an ihrer Stelle. Der alte Stand bleibt gespeichert.</p><div class="btnrow" style="margin-top:10px"><button class="btn" data-act="newPlanVersion">${ICON.upload}Neuen Stand hochladen</button></div>
    ${p.versions?.length?`<h3>Frühere Stände</h3>${p.versions.map(v=>`<div class="r2">${fmtDate(v.created)}, ersetzt am ${fmtDate(v.replaced)} von ${esc(v.by)}</div>`).join('')}`:''}`,'Plan');
}

/* ---------- QR-Code, Scan, Kurzseite ---------- */
const labelHtml=d=>`<div class="label">${qrSvg(doorUrl(d),110)}<div><b>${esc(d.nr)}</b><span>${esc(d.room||d.name)}</span>${needsZul(d)?`<span>${esc(d.fire)}</span>`:''}<code>${d.code}</code><small>doorku</small></div></div>`;
function qrSheet(d){
  openSheet(`<h2>QR-Code für <span class="nr" style="font-size:inherit">${esc(d.nr)}</span></h2><p class="sub">Der Code gehört dauerhaft zu dieser Tür. Ohne Anmeldung zeigt er nur die Kurzseite.</p>${labelHtml(d)}
    <p class="note" style="margin:14px 0">Der Türcode <b>${d.code}</b> lässt sich auch einstanzen und eintippen. Dieselbe Adresse passt auf einen NFC-Chip:<br><span class="mono">${esc(doorUrl(d))}</span></p>
    <div class="btnrow"><button class="btn primary" data-act="openPublic" data-id="${d.id}">Kurzseite ansehen</button><button class="btn" data-act="copy" data-v="${esc(doorUrl(d))}">Adresse kopieren</button><button class="btn" data-act="labels">Alle Etiketten</button></div>`,'QR-Code');
}
function labelsSheet(){
  const floors=[...new Set(doorsOf().map(d=>d.floor))].sort((a,b)=>a.localeCompare(b,'de',{numeric:true})),f=sheetState.floor??floors[0],ds=doorsOf().filter(d=>d.floor===f).sort(byNr);sheetState={floor:f,labels:ds.map(d=>d.id)};
  openSheet(`<h2>QR-Etiketten</h2><p class="sub">${esc(proj().name)}</p><div class="btnrow" style="margin-bottom:12px"><select id="lbFloor" aria-label="Geschoss">${floors.map(x=>`<option ${x===f?'selected':''}>${esc(x)}</option>`).join('')}</select><button class="btn primary" data-act="printLabels">${ICON.print}${plural(ds.length,'Etikett','Etiketten')} drucken</button></div><div class="labels">${ds.slice(0,8).map(labelHtml).join('')}</div>${ds.length>8?`<p class="muted">Vorschau der ersten 8.</p>`:''}`,'QR-Etiketten');
}
function printHtml(html,title){
  let a=$('#printArea');if(!a){a=document.createElement('div');a.id='printArea';document.body.appendChild(a);}a.innerHTML=html;
  if(framed){saveFile(slug(title)+'.html',`<!doctype html><html lang="de"><meta charset="utf-8"><title>${esc(title)}</title><style>${PRINT_CSS}</style><body>${html}</body></html>`,'text/html');return;}
  const t=document.title;document.title=title;setTimeout(()=>{window.print();document.title=t;},80);
}
const PRINT_CSS=`body{font:13px/1.45 Arial,Helvetica,sans-serif;color:#1E2422;margin:24px}h1{font-size:22px;margin:0 0 4px}h2{font-size:16px;margin:22px 0 6px;border-top:2px solid #0E6E5C;padding-top:10px}h3{font-size:12px;margin:12px 0 4px}.checks{display:grid}.chk{display:flex;justify-content:space-between;border-bottom:1px solid #ddd;padding:2px 0}.params{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:0}.param dt{color:#666;font-size:11px}.param dd{margin:0}.signed{display:flex;gap:16px;align-items:center}.signed img{height:60px}.files{display:flex;gap:8px;flex-wrap:wrap}.file img{height:110px}.labels{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.label{display:flex;gap:8px;border:1px solid #999;border-radius:6px;padding:6px;break-inside:avoid}.label div{display:grid;align-content:start}.label b{font-size:16px}.label code{font-size:15px;letter-spacing:.1em}.mono{font-family:monospace;font-size:10px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #ccc;padding:4px 6px;text-align:left;vertical-align:top}`;
const bookHtml=d=>`<h1>Prüfbuch ${esc(d.nr)}</h1><p>${esc([d.name,d.floor,d.room,proj().name].filter(Boolean).join(' · '))}<br>${esc([d.type,d.fire,d.maker,d.model].filter(Boolean).join(' · '))}<br>Erstellt am ${fmtDate(today())} aus doorku, Türcode ${d.code}</p>${d.book.map(b=>`<h2>${b.no}. ${BOOK[b.type]} am ${fmtDate(b.date)}, Zustand: ${esc(b.cond)}</h2>${entryBody(b)}<p class="mono">Prüfsumme ${b.hash}</p>`).join('')}`;
function publicUrlCode(){const m=/^#t-([A-Z0-9]{4,8})$/i.exec(location.hash);return m?m[1].toUpperCase():null;}
function renderPublic(){
  touch();$('#app').classList.add('ispub');const d=doorByCode(ui.pub),main=$('#main');$('#bottom').innerHTML='';
  if(!d){main.innerHTML=`<div class="view"><div class="empty" style="padding-top:80px"><h3>Türcode ${esc(ui.pub)} nicht gefunden</h3>Prüfe den Code am Türelement.<br><button class="btn" data-act="leavePublic" style="margin-top:14px">Zur App</button></div></div>`;return;}
  const p=idx().project.get(d.projectId),docs=docsOfDoor(d).map(o=>o.doc).filter(x=>x.pub),grp=[['anleitung','So geht es'],['zulassung','Zulassung'],['ue','Übereinstimmungserklärung'],['datenblatt','Datenblätter'],['sonstiges','Weiteres']].map(([c,l])=>[l,docs.filter(x=>x.cat===c)]).filter(([,l])=>l.length),s=p.service||{};
  main.innerHTML=`<div class="view"><div class="public"><header><svg class="logo" viewBox="0 0 100 100" aria-hidden="true"><rect x="4" y="4" width="92" height="92" rx="22" fill="#FFFFFF"/><path d="M31.5 22.1H68.4a3.6 3.6 0 0 1 3.6 3.6V74.3a3.6 3.6 0 0 1-3.6 3.6H31.5Z" fill="#FF7A50"/><path d="M30.65 23 53.15 17.6V82.4L30.65 77Z" fill="#0E6E5C" stroke="#0E6E5C" stroke-width="5.4" stroke-linejoin="round"/><circle cx="48" cy="50.5" r="3.7" fill="#FFFFFF"/></svg><div><h1>${esc(d.nr)}</h1><p>${esc([d.name,d.floor,d.room].filter(Boolean).join(' · '))}<br>${esc(p.name)}</p></div>${needsZul(d)?`<span class="firetag">${esc(d.fire)}</span>`:''}</header>
    <div class="pubact"><button class="btn accent" data-act="pubReq" data-id="${d.id}" data-k="mangel">${ICON.alert}Mangel melden</button><button class="btn" data-act="pubReq" data-id="${d.id}" data-k="wartung">${ICON.wrench}Wartung anfragen</button></div>
    ${s.firm?`<p class="pubfirm">Zuständig: <b>${esc(s.firm)}</b>${s.phone?`, ${esc(s.phone)}`:''}</p>`:''}
    <div class="block"><h3>Das Element</h3><dl class="params">${fact('Türtyp',esc(d.type))}${fact('Hersteller',esc([d.maker,d.model].filter(Boolean).join(' ')))}${fact('Baurichtmaß',d.width?`${esc(d.width)} × ${esc(d.height)} mm`:'')}${fact('Kennzeichen',esc(d.serial))}</dl></div>
    <div class="block"><h3>Teile</h3><div class="links">${d.parts.filter(x=>x.itemId).map(x=>{const i=itemById(x.itemId);return `<div class="linkrow"><span class="lt"><span class="t1">${esc(i.name)}</span><span class="t2">${esc([i.cat,i.variant].filter(Boolean).join(' · '))}</span></span><span class="art">${esc(i.artnr)}</span></div>`;}).join('')||'<div class="pempty" style="padding-top:12px">Keine Teile freigegeben.</div>'}</div></div>
    ${grp.map(([l,x])=>`<div class="block"><h3>${l}</h3><div class="rowlist">${x.map(o=>`<button class="docrow" data-act="viewDoc" data-id="${o.id}"><img class="docthumb sm" src="${o.thumb}" alt=""><span class="dt"><span class="t1">${esc(o.name)}</span><span class="t2">${esc(o.nr||DOC_CAT[o.cat])}</span></span></button>`).join('')}</div></div>`).join('')}
    <div class="block foot"><p class="note">Prüfbuch, Absprachen, Fotos und Namen sind nur mit Zugang sichtbar.</p><button class="btn" data-act="openAny" data-id="${d.id}">Mit Zugang öffnen</button></div></div></div>`;
}
let scanStream=null;
function stopScan(){scanStream?.getTracks().forEach(t=>t.stop());scanStream=null;}
function loadScript(src,test){if(test())return Promise.resolve();return new Promise((res,rej)=>{const s=document.createElement('script');s.src=src;s.onload=()=>res();s.onerror=()=>rej(new Error(src));document.head.appendChild(s);});}
function codeFromText(t){const m=/#t-([A-Z0-9]{4,8})/i.exec(t);return m?m[1]:/^[A-Z0-9]{6}$/i.test(t.trim())?t.trim():null;}
function readQr(cv){const x=cv.getContext('2d',{willReadFrequently:true}).getImageData(0,0,cv.width,cv.height);return jsQR(x.data,cv.width,cv.height)?.data||null;}
function scanned(text){const c=codeFromText(text),d=c&&doorByCode(c);if(!d){toast('Dieser Code gehört zu keiner Tür in doorku',3000);return false;}stopScan();closeSheet();if(member(idx().project.get(d.projectId)))A.openAny({dataset:{id:d.id}});else{ui.pub=d.code;render();}return true;}
function scanSheet(){
  openSheet(`<h2>Tür scannen</h2><p class="sub">Kamera auf den QR-Code am Türelement halten.</p><div class="scanbox" id="scanBox"><p>Kamera startet …</p></div>
    <form id="codeForm" class="composer" autocomplete="off" style="margin-top:14px"><input id="codeInput" placeholder="Oder Türcode eintippen" aria-label="Türcode" autocapitalize="characters" maxlength="8"><button class="btn primary" type="submit">Öffnen</button></form><div class="btnrow"><button class="btn" data-act="scanPhoto">${ICON.camera}Foto vom Code wählen</button></div>`,'Tür scannen');
  (async()=>{
    const box=$('#scanBox');
    try{
      await loadScript('vendor/jsQR.js',()=>window.jsQR);
      if(!navigator.mediaDevices?.getUserMedia)throw new Error('keine Kamera');
      const st=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});
      if(!box.isConnected){st.getTracks().forEach(t=>t.stop());return;}
      scanStream=st;const v=document.createElement('video');v.playsInline=true;v.muted=true;v.srcObject=st;box.replaceChildren(v);await v.play();
      const cv=document.createElement('canvas');let last=0;
      const tick=t=>{if(!box.isConnected||!scanStream){stopScan();return;}if(t-last>180&&v.videoWidth){last=t;const s=Math.min(1,640/v.videoWidth);cv.width=v.videoWidth*s;cv.height=v.videoHeight*s;cv.getContext('2d',{willReadFrequently:true}).drawImage(v,0,0,cv.width,cv.height);const r=readQr(cv);if(r&&r!==tick.bad){if(scanned(r))return;tick.bad=r;}}requestAnimationFrame(tick);};requestAnimationFrame(tick);
    }catch(e){if(box.isConnected)box.innerHTML='<p>Die Kamera ist hier nicht verfügbar. Tippe den Türcode ein oder wähle ein Foto vom Code.</p>';}
  })();
}

/* ---------- Dateien ausgeben ---------- */
async function saveFile(name,content,type){
  const blob=content instanceof Blob?content:new Blob([content],{type:type||'application/octet-stream'});
  try{
    if(window.claude?.use){const d=await window.claude.use('downloads');if(d){await d.save({filename:name,data:blob});return;}}
    const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),8000);toast(`${name} wird gespeichert`);
  }catch(e){toast('Speichern ist hier nicht möglich oder wurde abgelehnt');}
}
function download(c,n,t){saveFile(n,c,t);}
function dataBytes(src){const i=src.indexOf(','),h=src.slice(0,i),b=src.slice(i+1);if(!/base64/.test(h))return new TextEncoder().encode(decodeURIComponent(b));const s=atob(b),u=new Uint8Array(s.length);for(let k=0;k<s.length;k++)u[k]=s.charCodeAt(k);return u;}
const extOf=src=>/^data:application\/pdf/.test(src)?'pdf':/^data:image\/svg/.test(src)?'svg':/^data:image\/png/.test(src)?'png':'jpg';
async function copyText(t){try{await navigator.clipboard.writeText(t);toast('Kopiert');}catch(e){toast(`Kopieren nicht möglich: ${t}`,5000);}}

/* ---------- Aktionen ---------- */
const curDoor=el=>door(el?.dataset?.id&&door(el.dataset.id)?el.dataset.id:ui.doorId);
Object.assign(A,{
  atab(el){ui.atab=el.dataset.k;render();const s=document.querySelector('.atabs [aria-selected=true]');s?.scrollIntoView({block:'nearest',inline:'center'});},
  showMore(){ui.shown+=100;const v=document.querySelector('#listScroll')?.scrollTop;if(ui.tab==='list'||isWide())refreshList();if($('#pane')||ui.tab==='maint'||ui.tab==='parts'){const sc=document.querySelector('#pane .view, main > .view'),t=sc?.scrollTop;render();const n=document.querySelector('#pane .view, main > .view');if(n)n.scrollTop=t||0;}const l=$('#listScroll');if(l&&v)l.scrollTop=v;},
  moreRows(){ui.shown+=100;refreshTable();},
  gpage(el){ui.gpage+=Number(el.dataset.k);render();},
  goPlan(el){S.currentProjectId=el.dataset.id;resetView();ui.tab='plan';ui.pane='plan';save();render();},
  goList(el){S.currentProjectId=el.dataset.id;resetView();ui.tab='list';ui.pane='detail';if(isWide())ui.doorId=doorsOf().slice().sort(byNr)[0]?.id||null;save();render();},
  team(){sheetState={};teamSheet();},
  memberRight(el){const m=proj().members.find(x=>x.id===el.dataset.id);if(!m)return;if(m.id===me().id&&el.dataset.k==='team'){toast('Das eigene Recht, Zugänge zu vergeben, bleibt bestehen');return;}m[el.dataset.k]=el.getAttribute('aria-pressed')!=='true';sheetState.dirty=true;save();teamSheet();sheetState.dirty=true;},
  memberOut(el){const p=proj();p.members=p.members.filter(x=>x.id!==el.dataset.id);save();teamSheet();sheetState.dirty=true;toast('Zugang entzogen, die Einträge bleiben');},
  serviceContact(){contactSheet();},
  newEntry(el){const d=curDoor(el);if(d)entrySheet(d);},
  entryType(el){const d=door(sheetState.door);if(d)entrySheet(d,el.dataset.k);},
  signClear(){const c=$('#signPad');c.getContext('2d').clearRect(0,0,c.width,c.height);sheetState.signed=0;},
  viewEntry(el){const d=door(ui.doorId),b=d?.book.find(x=>x.no===Number(el.dataset.no));if(b)entryView(d,b);},
  printBook(el){const d=door(el.dataset.id);if(d)printHtml(bookHtml(d),`Prüfbuch ${d.nr}`);},
  entryPhoto(){pickPhoto(l=>{sheetState.photos=[...(sheetState.photos||[]),...l];const b=$('#enPhotos');if(b)b.innerHTML=sheetState.photos.map(s=>`<span class="file"><img src="${s}" alt=""></span>`).join('')+photoAdd('entry');});},
  addPhoto(){const d=door(ui.doorId);if(!d)return;pickPhoto(l=>{l.forEach(src=>{d.photos.push({id:uid(),src,kind:phase()==='bau'?'einbau':'zustand',text:'',ts:nowIso(),user:me().name});});log(d,'note',plural(l.length,'Foto','Fotos')+' hinzugefügt');save();render();const p=d.photos[d.photos.length-1];A.viewPhoto({dataset:{id:p.id}});});},
  viewPhoto(el){const d=door(ui.doorId),p=d?.photos.find(x=>x.id===el.dataset.id);if(!p)return;openSheet(`<h2>${PHOTO_KIND[p.kind]||'Foto'}</h2><p class="sub">${esc(d.nr)} · ${fmtDateTime(p.ts)} · ${esc(p.user)}${p.demo?' · gezeichnetes Beispielbild':''}</p><div class="fileview"><img src="${p.src}" alt="${esc(p.text)}"></div><form id="photoForm" data-id="${p.id}" class="form" style="margin-top:12px" autocomplete="off"><div class="field"><label for="ph_kind">Art</label><select id="ph_kind">${Object.entries(PHOTO_KIND).map(([k,l])=>`<option value="${k}" ${k===p.kind?'selected':''}>${l}</option>`).join('')}</select></div><div class="field"><label for="ph_text">Beschreibung</label><input id="ph_text" value="${esc(p.text)}"></div><div class="formbar" style="grid-column:1/-1;margin-top:0"><button class="btn primary" type="submit">Speichern</button></div></form>`,'Foto');},
  newTalk(){const d=door(ui.doorId);if(d)talkSheet(d);},
  toggleTalk(el){const t=S.talks.find(x=>x.id===el.dataset.id);if(!t)return;t.state=t.state==='frei'?'offen':'frei';t.doorIds.map(door).filter(Boolean).forEach(d=>log(d,'status',`Absprache „${t.title}“: ${t.state==='frei'?'freigegeben':'wieder offen'}`));save();render();},
  settings(){const d=door(ui.doorId),I=d.install||{},v=k=>esc(d.settings.find(s=>s.k===k)?.v||''),K=[...new Set([...(hasCat(d,'Obentürschließer')||hasCat(d,'Feststellanlage')?['Schließkraft (EN-Größe)','Schließgeschwindigkeit','Endschlag','Öffnungsdämpfung']:[]),...(hasCat(d,'Türantrieb')?['Öffnungszeit','Offenhaltezeit']:[]),...d.settings.map(s=>s.k)])];
    openSheet(`<h2>Montage und Einstellwerte</h2><p class="sub">${esc(d.nr)}. Frühere Werte bleiben im Verlauf.</p><form id="settingsForm" class="form" autocomplete="off">${[['date','Eingebaut am','date'],['firm','Firma'],['fitter','Monteur'],['fixing','Befestigung'],['fill','Hinterfüllung'],['floor','Bodenanschluss']].map(([k,l,t])=>`<div class="field"><label for="in_${k}">${l}</label><input id="in_${k}" data-in="${k}" type="${t||'text'}" value="${esc(I[k]||'')}"></div>`).join('')}${K.map((k,i)=>`<div class="field"><label for="se_${i}">${esc(k)}</label><input id="se_${i}" data-se="${esc(k)}" value="${v(k)}"></div>`).join('')}<div class="field"><label for="se_nk">Weiterer Wert: Name</label><input id="se_nk"></div><div class="field"><label for="se_nv">Weiterer Wert: Einstellung</label><input id="se_nv"></div><div class="formbar" style="grid-column:1/-1"><button class="btn primary" type="submit">Speichern</button></div></form>`,'Einstellwerte');},
  newChange(){const d=door(ui.doorId);openSheet(`<h2>Änderung an der Tür</h2><p class="sub">${esc(d.nr)}</p>${needsZul(d)?`<div class="warnbox" style="margin:0 0 14px">${ICON.alert}<div>Bei ${esc(d.fire)} sind Änderungen nur im Rahmen der Zulassung möglich. Bitte von einer Fachperson prüfen lassen.</div></div>`:''}<form id="changeForm" class="form" autocomplete="off"><div class="field" style="grid-column:1/-1"><label for="ch_text">Was wurde geändert?</label><textarea id="ch_text" required placeholder="z. B. Türblatt unten um 8 mm gekürzt"></textarea></div><div class="field"><label for="ch_date">Datum</label><input id="ch_date" type="date" value="${today()}" required></div><div class="field"><label for="ch_ok">Wer hat die Eignung geprüft?</label><input id="ch_ok" ${needsZul(d)?'required':''}></div><div class="formbar" style="grid-column:1/-1"><button class="btn primary" type="submit">Festhalten</button></div></form>`,'Änderung');},
  openPart(el){const d=door(ui.doorId),x=d?.parts.find(p=>p.id===el.dataset.id);if(x)partSheet(d,x);},
  reorder(el){const d=door(ui.doorId),x=d.parts.find(p=>p.id===el.dataset.id),t=orderText(d,x);openSheet(`<h2>Nachbestellen</h2><p class="sub">Text für die Bestellung oder Anfrage beim Händler.</p><pre class="order">${esc(t)}</pre><div class="btnrow" style="margin-top:12px"><button class="btn primary" data-act="copy" data-v="${esc(t)}">Text kopieren</button><button class="btn" data-act="closeSheet">Schließen</button></div>`,'Nachbestellen');},
  swapPart(el){const d=door(ui.doorId),x=d.parts.find(p=>p.id===el.dataset.id);if(x)swapSheet(d,x);},
  partRemove(el){const d=door(ui.doorId),x=d.parts.find(p=>p.id===el.dataset.id);if(!x)return;const i=x.itemId&&itemById(x.itemId);d.oldParts.unshift({name:partName(x),artnr:i?.artnr||'',to:today(),user:me().name,reason:'von der Tür entfernt'});if(i){linkItemDoor(i,d,false);}else{d.parts=d.parts.filter(p=>p!==x);log(d,'change',`Teil „${x.name}“ entfernt`);}save();closeSheet();render();toast('Entfernt, steht weiter unter „Früher verbaut“');},
  archiveItem(el){const i=itemById(el.dataset.id);if(i.doorIds.some(id=>door(id)&&!door(id).archived)){toast('Dieses Teil ist noch verbaut und bleibt im Katalog',3200);return;}i.archived=true;save();closeSheet();render();toast('Teil archiviert');},
  copy(el){copyText(el.dataset.v);},
  archiveDoor(){const d=door(ui.doorId);openSheet(`<h2>${esc(d.nr)} stilllegen</h2><p class="sub">Die Tür verschwindet aus Liste und Plan. Akte und Prüfbuch bleiben erhalten und lassen sich unter „Stillgelegt“ öffnen.</p><form id="archiveForm" class="form"><div class="field" style="grid-column:1/-1"><label for="ar_why">Grund</label><input id="ar_why" required placeholder="z. B. Umbau, Tür ersetzt durch T-EG-14"></div><div class="formbar" style="grid-column:1/-1"><button type="button" class="btn ghost" data-act="closeSheet">Abbrechen</button><button class="btn primary" type="submit">Stilllegen</button></div></form>`,'Stilllegen');},
  reviveDoor(){const d=door(ui.doorId);d.archived=null;log(d,'status','Wieder in Betrieb genommen');save();render();},
  newReq(el){const d=curDoor(el);if(d)reqSheet([d.id]);},
  pubReq(el){reqSheet([el.dataset.id],el.dataset.k);},
  askService(){const ids=doorsOf().filter(d=>{const n=nextDuty(d);return n&&daysUntil(n.next)<=60;}).map(d=>d.id);reqSheet(ids,'wartung');},
  openReq(el){const r=S.reqs.find(x=>x.id===el.dataset.id);if(r)reqDetail(r);},
  partUndo(el){const d=door(el.dataset.door),x=d?.parts.find(p=>p.id===el.dataset.id);if(!x)return;[...partsOnTop(d,x),x].forEach(p=>{p.state='geliefert';p.date='';log(d,'change',`Teil „${partName(p)}“: Montiert → Geliefert`);});save();closeSheet();render();toast('Auf „Geliefert“ gesetzt');},
  partReopen(el){const d=door(el.dataset.door),x=d?.parts.find(p=>p.id===el.dataset.id);if(!x)return;log(d,'change',`Teil „${partName(x)}“: ${PART_STATE[x.state]} → Offen`);x.state='offen';save();closeSheet();render();},
  reqStep(el){const r=S.reqs.find(x=>x.id===el.dataset.id);if(!r)return;const t=$('#rq_termin')?.value;if(t)r.date=t;r.state=REQ_NEXT[r.state];const text=r.state==='arbeit'?`Angenommen${r.date?`, Termin am ${fmtDate(r.date)}`:''}`:'Als erledigt gemeldet';r.notes.push({ts:nowIso(),user:me().name,text});r.doorIds.map(door).filter(Boolean).forEach(d=>log(d,'status',`Vorgang ${r.no}: ${text}`));save();render();reqDetail(r);toast(`Vorgang ${r.no}: ${REQ_STATE[r.state]}`);},
  qr(){const d=door(ui.doorId);if(d)qrSheet(d);},
  labels(){sheetState={};labelsSheet();},
  printLabels(){printHtml(`<div class="labels">${(sheetState.labels||[]).map(id=>labelHtml(door(id))).join('')}</div>`,`QR-Etiketten ${proj().name}`);},
  scan(){scanSheet();},
  async scanPhoto(){photoTarget=async([src])=>{try{await loadScript('vendor/jsQR.js',()=>window.jsQR);const i=new Image();await new Promise((r,j)=>{i.onload=r;i.onerror=j;i.src=src;});const c=document.createElement('canvas');c.width=i.naturalWidth;c.height=i.naturalHeight;c.getContext('2d').drawImage(i,0,0);const t=readQr(c);t?scanned(t):toast('Auf dem Foto ist kein QR-Code zu erkennen',3000);}catch(e){toast('Das Foto konnte nicht gelesen werden');}};photoInput.multiple=false;photoInput.click();},
  openPublic(el){const d=door(el.dataset.id);closeSheet();ui.pub=d.code;render();},
  leavePublic(){ui.pub=null;ui.tab='home';if(location.hash)history.replaceState(null,'',location.pathname+location.search);render();},
  dlDoc(el){const x=docById(el.dataset.id);if(x)saveFile(x.fileName||`${slug(x.name)}.${extOf(x.src)}`,new Blob([dataBytes(x.src)],{type:x.mime}));},
  newVersion(el){const x=docById(el.dataset.id),i=document.createElement('input');i.type='file';i.accept='application/pdf,image/*';i.onchange=async()=>{const f=i.files[0];if(!f)return;try{const src=await readDataUrl(f),{thumb,pages}=await makeThumb(f,src);x.versions=[{src:x.src,thumb:x.thumb,created:x.created,fileName:x.fileName,by:me().name},...(x.versions||[])];Object.assign(x,{src,thumb,pages,mime:isPdfFile(f)?'application/pdf':f.type,fileName:f.name,size:f.size,created:nowIso(),user:me().name,demo:false});const ds=doorsOfDoc(x);ds.map(door).forEach(d=>log(d,'change',`${DOC_CAT[x.cat]} „${x.name}“: neue Fassung`));save();render();docSheet(x);toast(`Neue Fassung gilt für ${plural(ds.length,'Tür','Türen')}`);}catch(e){toast('Diese Datei konnte nicht gelesen werden',4000);}};i.click();},
  newPlanVersion(){const p=currentPlan(),i=document.createElement('input');i.type='file';i.accept='application/pdf,image/*';i.onchange=async()=>{const f=i.files[0];if(!f)return;try{const [n]=isPdfFile(f)?await pdfToPlans(f):await imageToPlan(f);p.versions=[{src:p.src,created:p.created,replaced:nowIso(),by:me().name},...(p.versions||[])];p.src=n.src;p.w=n.w;p.h=n.h;p.created=nowIso();save();closeSheet();render();toast('Neuer Planstand übernommen, die Türen sind an ihrer Stelle geblieben',3600);}catch(e){toast('Dieser Plan konnte nicht gelesen werden',4000);}};i.click();},
  ics(){
    const e=[],esc2=s=>s.replace(/([,;\\])/g,'\\$1'),m=new Map();doorsOf().forEach(d=>duties(d).forEach(x=>{if(!x.next||x.months<3)return;const k=`${x.next.getFullYear()}-${x.next.getMonth()}`;(m.get(k)||m.set(k,[]).get(k)).push([d,x]);}));
    m.forEach((l,k)=>{const f=l.map(o=>o[1].next).sort((a,b)=>a-b)[0],s=`${f.getFullYear()}${String(f.getMonth()+1).padStart(2,'0')}${String(f.getDate()).padStart(2,'0')}`;e.push(`BEGIN:VEVENT\r\nUID:doorku-${proj().id}-${k}\r\nDTSTAMP:${nowIso().replace(/[-:]|\.\d+/g,'')}\r\nDTSTART;VALUE=DATE:${s}\r\nSUMMARY:${esc2(`Türwartung ${proj().name}: ${plural(new Set(l.map(o=>o[0])).size,'Tür','Türen')}`)}\r\nDESCRIPTION:${esc2([...new Set(l.map(o=>o[0].nr))].slice(0,40).join(', '))}\r\nBEGIN:VALARM\r\nACTION:DISPLAY\r\nDESCRIPTION:Wartung buchen\r\nTRIGGER:-P28D\r\nEND:VALARM\r\nEND:VEVENT`);});
    saveFile(`wartung-${slug(proj().name)}.ics`,`BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//doorku//DE\r\n${e.join('\r\n').replace(/[^\r\n]{61,}/g,l=>l.match(/.{1,60}/gu).join('\r\n '))}\r\nEND:VCALENDAR\r\n`,'text/calendar');
  },
});

/* ---------- Formulare ---------- */
const SUB={
  entryForm(f){
    const d=door(f.dataset.id);if(!d)return;if((sheetState.signed||0)<4){toast('Bitte erst unterschreiben');$('#signPad').scrollIntoView({block:'center'});return;}
    const checks=[...f.querySelectorAll('.chk')].map(c=>({g:c.dataset.g,t:c.dataset.t,v:c.querySelector('input:checked').value})),type=f.dataset.type,m=checks.filter(c=>c.v==='mangel');
    const b=sealEntry(d,{type,date:$('#en_date').value,ts:nowIso(),user:me().name,role:roleLabel(),firm:me().firm||'',checks,values:[...f.querySelectorAll('[data-meas]')].filter(i=>i.value.trim()).map(i=>({k:i.dataset.meas,v:i.value.trim()})),cond:$('#en_cond').value,note:$('#en_note').value.trim(),photos:(sheetState.photos||[]).map(src=>({src})),sign:$('#signPad').toDataURL('image/png')});
    d.condition=b.cond;if(type==='wartung'||type==='inbetriebnahme')d.lastService=b.date;
    log(d,'service',`${BOOK[type]} am ${fmtDate(b.date)} unterschrieben, Eintrag ${b.no}${m.length?`, ${plural(m.length,'Mangel','Mängel')}`:''}`);
    m.forEach(c=>addReq({projectId:d.projectId,doorIds:[d.id],text:`${c.g}: „${c.t}“ nicht in Ordnung`}));
    ui.atab='pruefbuch';ui.doorId=d.id;save();closeSheet();render();toast(m.length?`Gespeichert. ${plural(m.length,'Mangel','Mängel')} als Vorgang angelegt.`:'Unterschrieben und gespeichert',3200);
  },
  reqForm(f){const v=i=>$(i)?.value.trim()||'',d=door(sheetState.ids[0]);const r=addReq({projectId:d.projectId,doorIds:sheetState.ids,kind:f.elements.rk.value,text:v('#rq_text'),date:v('#rq_date'),photo:sheetState.photos?.[0]||'',...(ui.pub?{by:v('#rq_by'),byRole:'ohne Zugang',contact:v('#rq_contact')}:{})});save();closeSheet();render();toast(`Vorgang ${r.no} angelegt`,3000);},
  reqNote(f){const r=S.reqs.find(x=>x.id===f.dataset.id),intern=!!$('#rn_int')?.checked;r.notes.push({ts:nowIso(),user:me().name,text:$('#rn_text').value.trim(),intern});save();render();reqDetail(r);},
  talkForm(){const d=door(ui.doorId),s=$('#tk_scope').value,ds=s==='type'?doorsOf().filter(x=>x.type===d.type&&x.fire===d.fire):s==='floor'?doorsOf().filter(x=>x.floor===d.floor):[d];const t={id:uid(),projectId:proj().id,title:$('#tk_title').value.trim(),text:$('#tk_text').value.trim(),people:$('#tk_people').value.trim(),date:$('#tk_date').value,state:$('#tk_state').value,docId:$('#tk_doc').value,doorIds:ds.map(x=>x.id),user:me().name,ts:nowIso()};S.talks.push(t);ds.forEach(x=>log(x,'note',`Absprache: ${t.title}`));save();closeSheet();render();toast(`Absprache für ${plural(ds.length,'Tür','Türen')} festgehalten`);},
  swapForm(f){
    const d=door(ui.doorId),x=d.parts.find(p=>p.id===f.dataset.id),i=itemById(x.itemId),pick=$('#sw_pick').value,why=$('#sw_why').value.trim(),ok=$('#sw_ok')?.value.trim();let n=i;
    if(pick==='new'){const nm=$('#sw_name').value.trim();if(!nm){toast('Bitte das neue Teil benennen');return;}const art=$('#sw_art').value.trim();n=itemsOf().find(y=>y.cat===i.cat&&y.name===nm&&y.artnr===art);if(!n){n=newItem({cat:i.cat,name:nm,artnr:art});S.items.push(n);}}else if(pick!=='same')n=itemById(pick);
    d.oldParts.unshift({name:i.name,artnr:i.artnr,to:today(),user:me().name,reason:why+(ok?` · Eignung geprüft: ${ok}`:'')});
    if(n!==i){i.doorIds=i.doorIds.filter(id=>id!==d.id);if(!n.doorIds.includes(d.id))n.doorIds=[...n.doorIds,d.id];d.parts=d.parts.filter(p=>p===x||p.itemId!==n.id);x.itemId=n.id;x.name=n.cat;}x.date=today();x.state=x.state==='montiert'||!partsBefore(d,x).length?'montiert':'geliefert';
    log(d,'change',`Teil getauscht: „${i.name}“ → „${n.name}“${n.artnr?` (${n.artnr})`:''}. Grund: ${why}${ok?`. Eignung geprüft: ${ok}`:''}`);save();closeSheet();render();toast('Tausch eingetragen');
  },
  itemForm(f){const i=itemById(f.dataset.id);i.cat=$('#it_cat').value;f.querySelectorAll('[data-k]').forEach(e=>{const v=e.value.trim();if(e.dataset.k!=='name'||v)i[e.dataset.k]=v;});save();render();itemSheet(i);toast('Katalog gespeichert');},
  settingsForm(f){const d=door(ui.doorId);d.install={...d.install};f.querySelectorAll('[data-in]').forEach(e=>{const k=e.dataset.in,v=e.value.trim(),o=d.install[k]||'';if(v!==o){d.install[k]=v;log(d,'change',`${f.querySelector(`label[for=${e.id}]`).textContent}: „${o||'–'}“ → „${v||'–'}“`);}});
    const set=(k,v)=>{const o=d.settings.find(s=>s.k===k);if((o?.v||'')===v)return;d.settings=[...d.settings.filter(s=>s!==o),...(v?[{k,v,ts:nowIso(),user:me().name}]:[])];log(d,'change',`Einstellwert ${k}: „${o?.v||'–'}“ → „${v||'–'}“`);};
    f.querySelectorAll('[data-se]').forEach(e=>set(e.dataset.se,e.value.trim()));const nk=$('#se_nk').value.trim();if(nk)set(nk,$('#se_nv').value.trim());save();closeSheet();render();toast('Gespeichert');},
  changeForm(){const d=door(ui.doorId),c={text:$('#ch_text').value.trim(),date:$('#ch_date').value,ok:$('#ch_ok').value.trim(),user:me().name};d.changes.unshift(c);log(d,'change',`Änderung an der Tür: ${c.text}`);save();closeSheet();render();toast('Änderung festgehalten');},
  photoForm(f){const d=door(ui.doorId),p=d.photos.find(x=>x.id===f.dataset.id);p.kind=$('#ph_kind').value;p.text=$('#ph_text').value.trim();save();closeSheet();render();},
  archiveForm(){const d=door(ui.doorId);d.archived={ts:nowIso(),reason:$('#ar_why').value.trim(),user:me().name};log(d,'status',`Stillgelegt: ${d.archived.reason}`);ui.doorId=null;ui.phoneDetail=false;save();closeSheet();render();toast(`${d.nr} stillgelegt`);},
  memberForm(){const u={id:uid(),name:$('#mb_name').value.trim(),firm:$('#mb_firm').value.trim(),role:''};S.users.push(u);proj().members.push({id:u.id,role:$('#mb_role').value});save();teamSheet();sheetState.dirty=true;toast(`${u.name} hinzugefügt`);},
  serviceForm(){proj().service={firm:$('#sf_firm').value.trim(),phone:$('#sf_phone').value.trim(),mail:$('#sf_mail').value.trim()};save();closeSheet();render();toast('Zuständige Firma gespeichert');},
  codeForm(){const v=$('#codeInput').value.trim();if(v)scanned(v);},
};
document.addEventListener('change',e=>{
  const t=e.target;
  if(t.id==='planSel'){ui.planId=t.value;ui.ticketId=null;ui.zoom=1;render();}
  if(t.id==='lbFloor'){sheetState={floor:t.value};labelsSheet();}
  if(t.id==='sw_pick')document.querySelectorAll('.sw-new').forEach(x=>x.hidden=t.value!=='new');
  if(t.dataset?.member){const m=proj().members.find(x=>x.id===t.dataset.member);if(!m)return;if(m.id===me().id&&!ROLES[t.value].team){toast('Dir selbst kannst du das Verwalten der Zugänge nicht nehmen',3200);teamSheet();return;}m.role=t.value;RIGHTS.forEach(([k])=>delete m[k]);save();teamSheet();sheetState.dirty=true;}
});
