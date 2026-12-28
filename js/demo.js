'use strict';
/* doorku: Beispieldaten zum Vorführen. Gebäude, Personen, Nummern und Unterlagen sind erfunden. */

const svgUrl=s=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s);
const ago=n=>dateOnly(daysAgo(n));
const DEMO_FONT='font-family="Arial,Helvetica,sans-serif"';

/* Grundriss mit einem oder mehreren Fluren. Räume liegen oben und unten am Flur, die Türen in der Flurwand. */
function demoPlan(title,rows){
  const W=1400,x0=50,x1=1350,rh=rows.length>1?150:235,ch=rows.length>1?46:74,ink='#1E2422',pos=[];let y=50,s='';
  rows.forEach(([top,bot])=>{
    const y1=y+rh,y2=y1+ch,y3=y2+rh;
    s+=`<rect x="${x0}" y="${y1}" width="${x1-x0}" height="${ch}" fill="#E4F3EF"/>`;
    [[top,y,y1,-1],[bot,y2,y3,1]].forEach(([names,a,b,dir])=>{
      const w=(x1-x0)/names.length,wall=dir<0?y1:y2,small=w<90;
      names.forEach((n,i)=>{
        const l=x0+i*w,cx=l+w/2,wet=/WC|Dusche|Putz/.test(n),st=/Treppe/.test(n);
        s+=`<rect x="${l}" y="${a}" width="${w}" height="${b-a}" fill="${wet?'#EEF3F7':st?'#F4F2EC':'#fff'}" stroke="${ink}" stroke-width="5"/>`;
        if(st)for(let k=0;k<9;k++)s+=`<path d="M${l+w*.22} ${a+22+k*13}H${l+w*.78}" stroke="#9AA39F" stroke-width="1.500"/>`;
        const ty=dir<0?a+(b-a)*(st?.72:.42):a+(b-a)*(st?.86:.6);
        const [nm,no]=n.split('|');
        s+=`<text x="${cx}" y="${ty}" text-anchor="middle" ${DEMO_FONT} font-size="${small?12:17}" font-weight="700" fill="${ink}">${esc(small?no||nm:nm)}</text>${!small&&no?`<text x="${cx}" y="${ty+19}" text-anchor="middle" ${DEMO_FONT} font-size="14" fill="#6B7570">${esc(no)}</text>`:''}`;
        const g=small?14:24;
        s+=`<rect x="${cx-g}" y="${wall-6}" width="${g*2}" height="12" fill="#fff"/><path d="M${cx-g} ${wall}V${wall+dir*g*2}A${g*2} ${g*2} 0 0 ${dir<0?1:0} ${cx+g} ${wall}" fill="none" stroke="${ink}" stroke-width="1.500"/>`;
        pos.push({x:cx/W*100,yy:wall,room:nm,no:no||''});
      });
    });
    pos.push({x:x0/W*100,yy:(y1+y2)/2,room:'Flur',no:'',entry:true});
    s+=`<rect x="${x0-5}" y="${y1+8}" width="10" height="${ch-16}" fill="#fff"/><path d="M${x0} ${y1+8}h${ch-20}M${x0} ${y2-8}h${ch-20}" stroke="${ink}" stroke-width="2"/>`;
    y=y3+(rows.length>1?26:0);
  });
  const H=y+60;s+=`<rect x="${x1-330}" y="${H-48}" width="330" height="36" fill="#fff" stroke="${ink}"/><text x="${x1-318}" y="${H-25}" ${DEMO_FONT} font-size="15" font-weight="700" fill="${ink}">${esc(title)}</text>`;
  pos.forEach(p=>p.y=p.yy/H*100);
  return {src:svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="#fff"/>${s}</svg>`),w:W,h:H,pos};
}

/* Platzhalter für Unterlagen, deutlich als Beispiel gekennzeichnet */
function docMock(cat,title,nr){
  const col={zulassung:'#0E6E5C',datenblatt:'#1E2422',pruefbuch:'#83560A',ue:'#B8471F',anleitung:'#0A4F42',zeichnung:'#6B7570',sonstiges:'#6B7570'}[cat],L=[''];
  title.split(' ').forEach(w=>{const c=L[L.length-1];(c+' '+w).trim().length>27?L.push(w):L[L.length-1]=(c+' '+w).trim();});
  let s=`<rect width="420" height="594" fill="#fff"/><rect width="420" height="74" fill="${col}"/><text x="30" y="46" ${DEMO_FONT} font-size="19" font-weight="700" fill="#fff">${esc(DOC_CAT[cat])}</text>`;
  L.slice(0,3).forEach((l,i)=>{s+=`<text x="30" y="${116+i*25}" ${DEMO_FONT} font-size="19" font-weight="700" fill="#1E2422">${esc(l)}</text>`;});
  let y=112+Math.min(3,L.length)*25;if(nr){s+=`<text x="30" y="${y}" ${DEMO_FONT} font-size="14" fill="#6B7570">${esc(nr)}</text>`;y+=16;}
  if(cat==='anleitung')for(let i=0;i<4;i++){const a=y+16+i*88;s+=`<circle cx="46" cy="${a+14}" r="15" fill="#E4F3EF"/><text x="46" y="${a+20}" text-anchor="middle" ${DEMO_FONT} font-size="16" font-weight="700" fill="#0E6E5C">${i+1}</text><rect x="76" y="${a}" width="130" height="64" rx="4" fill="#F7F6F2" stroke="#D8DDD9"/><rect x="${96+i*8}" y="${a+24}" width="70" height="16" fill="#0E6E5C"/><path d="M${166+i*8} ${a+32}l${18-i*4} 22" stroke="#1E2422" stroke-width="4"/>${[0,1,2].map(k=>`<rect x="222" y="${a+8+k*18}" width="${160-k*30}" height="7" rx="3" fill="#E4E7E5"/>`).join('')}`;}
  else for(let i=0;i<15;i++)s+=`<rect x="30" y="${y+22+i*20}" width="${360-((i*53)%110)}" height="7" rx="3" fill="#E4E7E5"/>`;
  s+=`<text x="30" y="572" ${DEMO_FONT} font-size="13" font-weight="700" fill="#B8471F">Beispieldokument, keine echte Unterlage</text>`;
  return svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 594" width="420" height="594">${s}</svg>`);
}
/* Gezeichnete Beispielbilder an der Stelle späterer Baustellenfotos */
function demoPhoto(kind){
  const one=kind==='glass1';if(one)kind='glass';
  const wall='#E8E1D4',steel='#AEB6B2',dk='#59625E',B=(inner,bg)=>svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480" width="640" height="480"><defs><linearGradient id="l" x2="1" y2="1"><stop stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#000" stop-opacity=".12"/></linearGradient></defs><rect width="640" height="480" fill="${bg||wall}"/>${inner}<rect width="640" height="480" fill="url(#l)"/></svg>`);
  if(kind==='fill')return B(`<rect width="250" height="480" fill="#B9AFA0"/>${Array.from({length:12},(_,i)=>`<path d="M0 ${i*42}H250M${i%2?60:120} ${i*42}v42M${i%2?190:240} ${i*42}v42" stroke="#8E8576" stroke-width="4"/>`).join('')}<rect x="250" width="95" height="480" fill="#E3BE6C"/>${Array.from({length:30},(_,i)=>`<path d="M254 ${i*17}q22 -16 44 0t44 0" stroke="#C29A43" fill="none" stroke-width="3"/>`).join('')}<path d="M345 0H470V480H345z" fill="${steel}"/><path d="M345 0V480M400 0V480M470 0V480" stroke="${dk}" stroke-width="6"/><circle cx="372" cy="120" r="11" fill="${dk}"/><circle cx="372" cy="350" r="11" fill="${dk}"/><rect x="470" width="170" height="480" fill="#D9D5CA"/>`);
  if(kind==='anchor')return B(`<rect x="0" width="300" height="480" fill="#B9AFA0"/><rect x="300" width="150" height="480" fill="${steel}"/><path d="M300 0V480M450 0V480" stroke="${dk}" stroke-width="7"/><rect x="170" y="190" width="215" height="70" rx="6" fill="#8C9691" stroke="${dk}" stroke-width="5"/>${[205,250].map(x=>`<circle cx="${x}" cy="225" r="17" fill="${dk}"/><path d="M${x-9} 225h18M${x} 216v18" stroke="#fff" stroke-width="4"/>`).join('')}<path d="M170 300H385M170 292v16M385 292v16" stroke="#FF7A50" stroke-width="5"/><rect x="450" width="190" height="480" fill="#D9D5CA"/>`);
  if(kind==='closer'||kind==='scratch')return B(`<rect y="0" width="640" height="150" fill="${steel}"/><path d="M0 150H640" stroke="${dk}" stroke-width="7"/><rect y="154" width="640" height="326" fill="#D9D2C2"/><rect x="90" y="200" width="290" height="78" rx="9" fill="#C8CDCA" stroke="${dk}" stroke-width="5"/><rect x="105" y="215" width="70" height="12" rx="4" fill="#0E6E5C"/><circle cx="335" cy="239" r="17" fill="${dk}"/><path d="M335 239L540 118" stroke="#8C9691" stroke-width="24" stroke-linecap="round"/><path d="M335 239L540 118" stroke="#D5DAD7" stroke-width="12" stroke-linecap="round"/><rect x="390" y="98" width="230" height="26" rx="5" fill="#8C9691" stroke="${dk}" stroke-width="4"/>${kind==='scratch'?'<path d="M408 188l26 -4M420 195l38 -28M432 176l20 -22" stroke="#7A2E16" stroke-width="5" stroke-linecap="round"/><circle cx="433" cy="178" r="56" fill="none" stroke="#FF7A50" stroke-width="7"/>':''}`);
  const glass=kind==='glass',two=kind==='two'||glass&&!one;
  const leaf=(x,w,l)=>`<rect x="${x}" y="84" width="${w}" height="336" fill="${glass?'#4B5753':kind==='grey'?'#8C9691':'#C9A878'}" stroke="${dk}" stroke-width="3"/>${glass?`<rect x="${x+16}" y="102" width="${w-32}" height="272" fill="#CFE3DE"/><path d="M${x+28} 300l${w-62} -150M${x+28} 340l${w-62} -150" stroke="#fff" stroke-width="7" opacity=".6"/>`:kind==='grey'?'':[.25,.5,.75].map(f=>`<path d="M${x+w*f} 88q10 160 0 328" stroke="#B08D5C" fill="none"/>`).join('')}<rect x="${l?x+w-22:x+10}" y="238" width="12" height="48" rx="4" fill="#E9ECEA"/><rect x="${l?x+w-48:x+12}" y="248" width="36" height="9" rx="4" fill="#E9ECEA"/>`;
  const L=two?[leaf(180,140,true),leaf(320,140,false)]:[leaf(230,180,true)],a=two?180:230,b=two?460:410;
  return B(`<rect y="420" width="640" height="60" fill="#A8A297"/><path d="M0 420H640" stroke="#fff" stroke-width="6"/><rect x="${a-18}" y="66" width="${b-a+36}" height="354" fill="${steel}" stroke="${dk}" stroke-width="3"/>${L.join('')}<rect x="${a+10}" y="92" width="80" height="17" rx="3" fill="#D5DAD7" stroke="${dk}"/><rect x="${b+44}" y="190" width="78" height="50" rx="4" fill="#0E6E5C"/><rect x="${b+54}" y="202" width="46" height="7" fill="#fff"/><rect x="${b+54}" y="216" width="30" height="6" fill="#fff"/>${two?`<path d="M${a+30} 40h60" stroke="${dk}" stroke-width="12"/>`:''}`,'#EFEBE1');
}
function demoSign(seed){const r=n=>((seed*9301+n*49297)%233280)/233280;let x=60,p=`M60 ${120+r(1)*40}`;for(let i=2;i<11;i++){const nx=x+30+r(i)*36;p+=`C${x+12} ${30+r(i+20)*90} ${nx-14} ${120+r(i+40)*80} ${nx} ${80+r(i+60)*60}`;x=nx;}return svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 220" width="600" height="220"><path d="${p}" fill="none" stroke="#1E2422" stroke-width="6" stroke-linecap="round"/><path d="M80 176Q300 150 ${x} 168" fill="none" stroke="#1E2422" stroke-width="4"/></svg>`);}

const DEMO_USERS=[
  {id:'u1',name:'Thomas Huber',role:'Projektleitung',firm:'Huber Projektbau'},
  {id:'u2',name:'Mara Nowak',role:'Technikerin',firm:'Nowak Türtechnik'},
  {id:'u3',name:'Anna Vogel',role:'Planerin',firm:'Vogel Architektur'},
  {id:'u4',name:'Sabine Köhler',role:'Eigentümerin',firm:'Lindenhof Immobilien'},
  {id:'u5',name:'Jonas Brandl',role:'Hausmeister',firm:'Lindenhof Immobilien'},
  {id:'u6',name:'Peter Lang',role:'Monteur',firm:'Lang Türenbau'},
];
const DEMO_FIRM={firm:'Nowak Türtechnik',phone:'08031 000 000',mail:'service@beispiel.example'};
const MEMB=l=>l.map(([id,role])=>({id,role}));
// Maße für gängige Baurichtmaße, als Beispiel
function dims(w,h,wall,o={}){return {width:w,height:h,outW:w-10+(o.sp||30)*2-20,outH:h-5+(o.sp||30)-10,clearW:w-69,clearH:h-31,wall,maul:wall+20,spiegel:o.sp||30,gap:7,hand:o.hand||'DIN links',dorn:65,pz:72,handleH:1050,cyl:'35/45',hinge:'Standard, 3 Bänder',...o.extra};}

/* Katalog und Unterlagen eines Beispielprojekts */
function kit(st,pid){
  const I=(cat,maker,name,artnr,o={})=>{const i=newItem({id:`${pid}-i${st.items.length}`,projectId:pid,cat,maker,name,artnr,source:'Beschlaghandel Muster',...o});st.items.push(i);return i;};
  const D=(cat,name,nr,items=[],valid='')=>{const m=docMock(cat,name,nr),x={id:`${pid}-d${String(st.docs.length).padStart(4,'0')}`,projectId:pid,cat,name,nr,valid,src:m,thumb:m,mime:'image/svg+xml',fileName:slug(name)+'.svg',pages:1,demo:true,created:daysAgo(400),user:'Anna Vogel',doorIds:[],itemIds:items.map(i=>i.id),versions:[],pub:cat!=='pruefbuch'&&cat!=='zeichnung'};st.docs.push(x);return x;};
  const k={
    ots:I('Obentürschließer','GEZE','GEZE TS 5000','BSP-10241',{variant:'mit Gleitschiene, silberfarbig',subst:'nur gleiches Modell laut Beispiel-Zulassung'}),
    fsa:I('Feststellanlage','GEZE','GEZE TS 5000 R','BSP-10388',{variant:'Gleitschiene mit Rauchschalterzentrale',subst:'nur nach Prüfung durch Fachkraft für Feststellanlagen'}),
    sfr:I('Schließfolgeregler','GEZE','GEZE TS 5000 ISM','BSP-10402',{variant:'für zweiflügelige Türen'}),
    schloss:I('Schloss','BKS','BKS Einsteckschloss, Brandschutz','BSP-20117',{variant:'Dornmaß 65, Entfernung 72'}),
    schlossB:I('Schloss','BKS','BKS Einsteckschloss, Objekt','BSP-20103',{variant:'Dornmaß 65, Entfernung 72'}),
    garF:I('Drückergarnitur','FSB','FSB 1076, Feuerschutz','BSP-30551',{variant:'Edelstahl fein matt, 9 mm Vierkant',subst:'nur Garnitur mit Eignung für Feuerschutztüren'}),
    gar:I('Drückergarnitur','FSB','FSB 1076','BSP-30510',{variant:'Edelstahl fein matt, 8 mm Vierkant'}),
    pan:I('Panikbeschlag','dormakaba','dormakaba PHA 2000','BSP-41020',{variant:'Griffstange, zweiflügelig'}),
    zyl:I('Profilzylinder','ABUS','ABUS EC660','BSP-50210',{variant:'35/45, Schließanlage LH-01',source:'Schlüsseldienst Muster'}),
    band:I('Bänder','SIMONSWERK','SIMONSWERK VARIANT VN','BSP-60034',{variant:'3 Stück je Flügel'}),
    dicht:I('Bodendichtung','Athmer','Athmer Schall-Ex','BSP-70418',{variant:'absenkbar'}),
    antrieb:I('Türantrieb','GEZE','GEZE Slimdrive SL','BSP-80100',{variant:'Automatik-Schiebetür, zweiflügelig'}),
  };
  k.D={
    z30:D('zulassung','Feuerschutztür T30-1, Stahl','Beispiel-Nr. Z-00.00-0301'),z30rs:D('zulassung','Rohrrahmentür T30-1-RS','Beispiel-Nr. Z-00.00-0302'),z90:D('zulassung','Feuerschutztür T90-1, Stahl','Beispiel-Nr. Z-00.00-0901'),
    ue:D('ue','Übereinstimmungserklärung Feuer- und Rauchschutztüren','ÜE-2024-014'),
    aOts:D('anleitung','Türschließer einstellen: Schließkraft, Geschwindigkeit, Endschlag','',[k.ots,k.fsa]),aGar:D('anleitung','Drückergarnitur montieren','',[k.garF,k.gar]),aFsa:D('anleitung','Feststellanlage monatlich prüfen','',[k.fsa]),
    d1:D('datenblatt','Datenblatt GEZE TS 5000','',[k.ots]),d2:D('datenblatt','Datenblatt GEZE TS 5000 R','',[k.fsa]),d3:D('datenblatt','Datenblatt FSB 1076','',[k.gar,k.garF]),d4:D('datenblatt','Datenblatt BKS Einsteckschlösser','',[k.schloss,k.schlossB]),d5:D('datenblatt','Datenblatt ABUS EC660','',[k.zyl]),d6:D('datenblatt','Datenblatt dormakaba PHA 2000','',[k.pan]),d7:D('datenblatt','Datenblatt Slimdrive SL','',[k.antrieb]),
    zei:D('zeichnung','Detail Zargenanschluss Trockenbau','D-07'),zeiM:D('zeichnung','Detail Zargenanschluss Mauerwerk','D-08'),
  };
  return k;
}
// Türart je Raum bestimmen
function specFor(r){
  const n=r.room;
  if(r.entry&&r.main)return {name:'Haupteingang',type:'Schiebetür',fire:'ohne',w:2400,h:2500,wall:300,maker:'GEZE',model:'Slimdrive SL',items:['antrieb'],pic:'glass'};
  if(r.entry)return {name:'Flurtür',type:'Drehflügeltür 2-flg.',fire:'T30-RS',w:2010,h:2260,wall:240,maker:'Hörmann',model:'Beispiel RS-2',items:['fsa','sfr','schloss','garF','band','dicht'],pic:'glass'};
  if(/Treppe/.test(n))return {name:'Treppenhaustür',type:'Rohrrahmentür',fire:'T30-RS',w:1260,h:2260,wall:240,maker:'Hörmann',model:'Beispiel RS-1',items:['fsa','schloss','garF','band','dicht'],pic:'glass1'};
  if(/Technik|Heizung|Server|Elektro|Lüftung/.test(n))return {name:/Server/.test(n)?'Serverraum':'Technikraum',type:'Drehflügeltür 1-flg.',fire:'T90',w:1010,h:2135,wall:240,maker:'Teckentrup',model:'Beispiel 90-1',items:['ots','schloss','garF','zyl'],pic:'grey'};
  if(/Archiv|Lager|Müll|Keller/.test(n))return {name:n,type:'Drehflügeltür 1-flg.',fire:'T30',w:1010,h:2135,wall:175,maker:'Teckentrup',model:'Beispiel 30-1',items:['ots','schloss','garF','zyl'],pic:'grey'};
  if(/WC|Dusche|Putz/.test(n))return {name:'WC-Tür',type:'Drehflügeltür 1-flg.',fire:'ohne',w:885,h:2135,wall:125,maker:'Schörghuber',model:'Beispiel Nassraum',items:['schlossB','gar','band'],pic:'wood'};
  return {name:/Bespr|Konferenz/.test(n)?'Besprechungsraum':'Bürotür',type:'Drehflügeltür 1-flg.',fire:'ohne',w:1010,h:2135,wall:125,maker:'Schörghuber',model:'Beispiel Büro 40',items:['schlossB','gar','zyl','band'],pic:'wood',sound:'Rw 32 dB'};
}
function makeDoor(st,p,pl,r,nr,k,i){
  const s=specFor(r),fr=s.fire!=='ohne',id=`${p.id}-${nr}`,d={...blankDoor(),id,projectId:p.id,nr,name:s.name,floor:pl.name,room:[r.room,r.no].filter(Boolean).join(' '),type:s.type,fire:s.fire,maker:s.maker,model:s.model,sound:s.sound||'',surface:s.pic==='wood'?'Eiche furniert':s.pic==='grey'?'RAL 7040':'RAL 7016',frame:s.wall===125?'Umfassungszarge Trockenbau':'Umfassungszarge Mauerwerk',year:2024,...dims(s.w,s.h,s.wall,{hand:i%3?'DIN links':'DIN rechts',sp:s.pic==='glass'?35:30}),interval:fr||s.type==='Schiebetür'?12:24,planId:pl.id,x:r.x,y:r.y,status:'erledigt',condition:'Gut'};
  if(fr)d.serial=`BSP-KZ-${2400+i}`;
  if(s.type==='Schiebetür'){d.hand='';d.dorn=d.pz=d.handleH=d.cyl=d.hinge='';}
  s.items.forEach(x=>{const it=k[x];it.doorIds.push(id);d.parts.push({id:`${id}-${x}`,itemId:it.id,name:it.cat,qty:x==='band'?(/2-flg/.test(s.type)?6:3):x==='ots'?1:1,state:'montiert',date:''});});
  const L=k.D;if(s.fire==='T30')L.z30.doorIds.push(id);if(s.fire==='T30-RS')L.z30rs.doorIds.push(id);if(s.fire==='T90')L.z90.doorIds.push(id);if(fr)L.ue.doorIds.push(id);(s.wall===125?L.zei:L.zeiM).doorIds.push(id);
  d.pic=s.pic;return d;
}
const HI=(n,user,kind,text)=>({ts:daysAgo(n),user,kind,text});
function demoEntry(st,d,type,n,u,note,over={}){
  const keep=S;S=st;touch();
  const m=n+0,b={type,date:ago(m),ts:daysAgo(m),user:u.name,role:ROLES[{u2:'technik',u5:'hausmeister',u6:'firma'}[u.id]||'leitung'].l,firm:u.firm,checks:checklist(d,type).flatMap(([g,l])=>l.map(t=>({g,t,v:over[t]||'ok'}))),values:type==='sicht'?[]:hasCat(d,'Obentürschließer')||hasCat(d,'Feststellanlage')?[{k:'Schließkraft (EN-Größe)',v:'EN 4'},{k:'Schließzeit aus 90° (s)',v:'5'}].slice(0,hasCat(d,'Obentürschließer')?2:0):[],cond:over.cond||'Gut',note:note||'',photos:[],sign:demoSign(u.id.charCodeAt(1)*7)};
  sealEntry(d,b);if(type!=='sicht')d.lastService=b.date;d.history.unshift(HI(m,u.name,'service',`${BOOK[type]} unterschrieben, Eintrag ${b.no}`));S=keep;touch();
}

/* Hauptbeispiel: Bürohaus Lindenhof in der Nutzung */
function addShowcase(st){
  DEMO_USERS.forEach(u=>{const o=st.users.find(x=>x.id===u.id);o?Object.assign(o,{firm:o.firm||u.firm}):st.users.push({...u});});
  const [,mara,,,jonas,peter]=DEMO_USERS;
  const p={id:'sh',name:'Bürohaus Lindenhof',place:'Verwaltungsgebäude · Rosenheim',phase:'nutzung',gridCols:[],service:{...DEMO_FIRM},members:MEMB([['u1','leitung'],['u2','technik'],['u3','planer'],['u4','bauherr'],['u5','hausmeister'],['u6','firma']])};
  st.projects.unshift(p);const k=kit(st,'sh'),doors=[];
  const F=[['EG','EG',[['Empfang|0.01','Büro|0.02','Büro|0.03','Besprechung|0.04'],['Treppenhaus|TH 1','Technik|0.05','Archiv|0.06','WC Damen|0.07','WC Herren|0.08']]],['OG','1. OG',[['Büro|1.01','Büro|1.02','Büro|1.03','Konferenz|1.04'],['Treppenhaus|TH 1','Server|1.05','Lager|1.06','WC|1.07']]],['UG','UG',[['Heizung|U.01','Lüftung|U.02','Lager|U.03','Archiv|U.04'],['Treppenhaus|TH 1','Elektro|U.05','Müllraum|U.06','Putzraum|U.07']]]];
  F.forEach(([c,name,rows])=>{const g=demoPlan(`Bürohaus Lindenhof, ${name}`,[rows]),pl={id:`sh-p-${c}`,projectId:'sh',name,src:g.src,w:g.w,h:g.h,created:daysAgo(420),versions:[]};st.plans.push(pl);
    g.pos.sort((a,b)=>(b.entry?1:0)-(a.entry?1:0)).forEach((r,i)=>{if(r.entry&&c==='EG')r.main=true;if(r.entry&&c==='UG')return;doors.push(makeDoor(st,p,pl,r,`T-${c}-${String(i+(c==='UG'?0:1)).padStart(2,'0')}`,k,doors.length));});});
  st.doors.push(...doors);
  const D=(floor,t)=>doors.find(d=>d.floor===floor&&d.room.startsWith(t));
  const last={'EG|Archiv':352,'1. OG|Lager':372,'UG|Lager':318,'EG|Technik':343};
  doors.forEach((d,i)=>{
    const fr=needsZul(d)||d.type==='Schiebetür';
    d.install={date:ago(405-i),firm:peter.firm,fitter:peter.name,fixing:d.wall===125?'Klemmzarge, 6 Befestigungspunkte':'Maueranker, 8 Stück',fill:d.wall===125?'Mineralwolle, vollständig hinterfüllt':'Mörtel, vollständig hinterfüllt',floor:'Fertigfußboden, 7 mm Bodenluft'};
    d.parts.forEach(x=>x.date=d.install.date);
    d.photos=[{id:d.id+'a',src:demoPhoto(d.pic),kind:'gesamt',text:'nach der Übergabe',ts:daysAgo(396),user:peter.name,demo:true}];
    if(fr&&d.type!=='Schiebetür')d.photos.push({id:d.id+'b',src:demoPhoto('fill'),kind:'einbau',text:'Hinterfüllung Bandseite',ts:daysAgo(405-i),user:peter.name,demo:true},{id:d.id+'c',src:demoPhoto('anchor'),kind:'einbau',text:'Befestigung oben',ts:daysAgo(405-i),user:peter.name,demo:true});
    if(d.parts.some(x=>['Obentürschließer','Feststellanlage'].includes(x.name))){d.photos.push({id:d.id+'d',src:demoPhoto('closer'),kind:'einbau',text:'Türschließer eingestellt',ts:daysAgo(400),user:peter.name,demo:true});d.settings=[['Schließkraft (EN-Größe)','EN 4'],['Schließgeschwindigkeit','mittel, 5 s aus 90°'],['Endschlag','leicht'],['Öffnungsdämpfung','ab 80°']].map(([k2,v])=>({k:k2,v,ts:daysAgo(400),user:peter.name}));}
    d.history=[HI(430,'Anna Vogel','create','Türakte angelegt aus „Türliste Lindenhof.xlsx“')];
    demoEntry(st,d,'inbetriebnahme',398,peter,'');
    if(fr){const n=last[`${d.floor}|${d.room.split(' ')[0]}`]??(60+(i*17)%200);demoEntry(st,d,'wartung',n,mara,i%4===0?'Schließgeschwindigkeit nachgestellt.':'');if(d.parts.some(x=>x.name==='Feststellanlage'))demoEntry(st,d,'sicht',i%2?12:26,jonas,'');}
    delete d.pic;
  });
  // Die Tür für die Vorführung: Treppenhaus im EG
  const T=D('EG','Treppenhaus');T.condition='Gebrauchsspuren';
  T.photos.push({id:T.id+'e',src:demoPhoto('scratch'),kind:'schaden',text:'Gestänge verkratzt',ts:daysAgo(2),user:jonas.name,demo:true});
  T.changes=[{text:'Türblatt unten um 4 mm nachgearbeitet, Bodendichtung neu eingestellt',date:ago(210),ok:'Mara Nowak, nach Rückfrage beim Hersteller (Beispiel)',user:mara.name}];
  T.oldParts=[{name:'Athmer Schall-Ex',artnr:'BSP-70418',to:ago(210),user:mara.name,reason:'Dichtlippe beschädigt, gleiches Teil eingesetzt'}];
  T.history.unshift(HI(210,mara.name,'change','Teil getauscht: „Athmer Schall-Ex“ → „Athmer Schall-Ex“. Grund: Dichtlippe beschädigt'));
  const B=doors.filter(d=>/Büro/.test(d.room)),W=doors.filter(d=>d.type==='Rohrrahmentür');
  const talk=(title,text,people,n,ds,state='frei',docId='')=>{st.talks.push({id:uid(),projectId:'sh',title,text,people,date:ago(n),state,docId,doorIds:ds.map(d=>d.id),user:'Anna Vogel',ts:daysAgo(n)});ds.forEach(d=>d.history.push(HI(n,'Anna Vogel','note',`Absprache: ${title}`)));};
  talk('Offenhaltung im Treppenhaus','Türen sollen im Alltag offen stehen. Ausführung mit Feststellanlage und Rauchschalter, Handtaster neben der Tür.','Architektin Vogel, Bauherrin Köhler, Brandschutzplaner',470,W,'frei',k.D.aFsa.id);
  talk('Oberfläche und Farbton','Rahmen in RAL 7016 matt, Muster am Objekt freigegeben.','Architektin Vogel, Bauherrin Köhler',455,W);
  talk('Büro-Türen mit Schallschutz','Rw 32 dB im eingebauten Zustand, absenkbare Bodendichtung ist nicht vorgesehen.','Architektin Vogel, Bauleitung Huber',462,B);
  talk('Anschluss an Trockenbauwand','Zarge nach Detail D-07, Wandstärke 125 mm.','Bauleitung Huber, Trockenbauer',448,B,'frei',k.D.zei.id);
  doors.forEach(d=>d.history.sort((a,b)=>a.ts<b.ts?1:-1));
  const req=(d,kind,text,by,byRole,n,state,o={})=>st.reqs.push({id:uid(),no:st.reqs.length+1,projectId:'sh',doorIds:[].concat(d).map(x=>x.id),kind,text,by,byRole,contact:'',ts:daysAgo(n),state,date:'',photo:'',notes:[],...o});
  req(D('1. OG','WC'),'mangel','Drücker locker',jonas.name,'Hausmeister',74,'erledigt',{notes:[{ts:daysAgo(73),user:mara.name,text:'Angenommen, Termin kommt mit der nächsten Tour.'},{ts:daysAgo(70),user:mara.name,text:'Garnitur nachgezogen und gesichert. Als erledigt gemeldet.'}]});
  req(D('1. OG','Lager'),'wartung','Jährliche Wartung bitte einplanen','Sabine Köhler','Bauherr / Eigentümer',6,'arbeit',{date:ago(-9),notes:[{ts:daysAgo(5),user:mara.name,text:'Eingeplant, wir kommen vormittags.'},{ts:daysAgo(5),user:mara.name,text:'Ersatz-Dichtung mitnehmen.',intern:true}]});
  req(T,'mangel','Arm am Türschließer verkratzt und schwergängig',jonas.name,'Hausmeister',2,'neu',{photo:demoPhoto('scratch')});
  req(D('EG','Besprechung'),'frage','Kann hier ein Besetzt-Schild am Drücker ergänzt werden?','Sabine Köhler','Bauherr / Eigentümer',1,'neu');
  k.D.ue.versions=[{src:docMock('ue','Übereinstimmungserklärung, Entwurf','ÜE-2024-014 E'),thumb:docMock('ue','Übereinstimmungserklärung, Entwurf','ÜE-2024-014 E'),created:daysAgo(410),fileName:'entwurf.svg',by:'Anna Vogel'}];
  st.currentProjectId='sh';if(!st.users.some(u=>u.id===st.currentUserId))st.currentUserId='u1';
}
/* Bauphase */
function addBuild(st){
  const p={id:'p2',name:'Wohnanlage Rosenweg',place:'Haus A · Bad Aibling',phase:'bau',gridCols:[],service:{firm:'Lang Türenbau',phone:'08061 000 000',mail:''},members:MEMB([['u1','leitung'],['u3','planer'],['u6','firma'],['u2','technik']])};st.projects.push(p);
  const k=kit(st,'p2'),g=demoPlan('Haus A, Kellergeschoss',[[['Kellerraum|K.01','Kellerraum|K.02','Kellerraum|K.03','Kellerraum|K.04'],['Treppenhaus|TH A','Heizung|K.05','Lager|K.06']]]),pl={id:'p2-p1',projectId:'p2',name:'KG',src:g.src,w:g.w,h:g.h,created:daysAgo(60),versions:[]};st.plans.push(pl);
  const ds=g.pos.filter(r=>!r.entry).map((r,i)=>{const d=makeDoor(st,p,pl,r,`T-KG-${String(i+1).padStart(2,'0')}`,k,i);d.status=i<2?'erledigt':'offen';d.condition='';d.parts.unshift({id:d.id+'tb',itemId:'',name:'Türblatt',qty:1,state:'offen',date:''},{id:d.id+'za',itemId:'',name:'Zarge',qty:1,state:'offen',date:''});
    const order=Object.keys(MOUNT_AFTER);d.parts.sort((a,b)=>order.indexOf(a.name)-order.indexOf(b.name));
    d.parts.forEach((x,j)=>{x.state=PART_STATES[Math.max(0,Math.min(3,i<2?3:5-i-Math.floor(j/2)))];if(x.state==='montiert')x.date=ago(8);});
    if(i<3)d.photos=[{id:d.id+'b',src:demoPhoto('fill'),kind:'einbau',text:'Hinterfüllung',ts:daysAgo(8),user:'Peter Lang',demo:true}];
    d.history=[HI(50,'Anna Vogel','create','Türakte angelegt aus „Türliste Rosenweg.xlsx“')];delete d.pic;return d;});
  st.doors.push(...ds);ds[5].task='Zarge fehlt, Lieferung klären';ds[5].prio='Hoch';ds[5].due=ago(-6);
}
/* Planung */
function addPlanning(st){
  const p={id:'p3',name:'Klinikum Nord',place:'Bettenhaus B · Erding',phase:'planung',gridCols:[],service:{},members:MEMB([['u1','leitung'],['u3','planer']])};st.projects.push(p);const k=kit(st,'p3');
  const g=demoPlan('Bettenhaus B, EG',[[['Zimmer|0.11','Zimmer|0.12','Zimmer|0.13','Dienstraum|0.14'],['Treppenhaus|TH 2','Technik|0.15','Lager|0.16','WC|0.17']]]),pl={id:'p3-p1',projectId:'p3',name:'EG',src:g.src,w:g.w,h:g.h,created:daysAgo(12),versions:[]};st.plans.push(pl);
  g.pos.forEach((r,i)=>{const d=makeDoor(st,p,pl,r,`T-${String(i+1).padStart(2,'0')}`,k,i);d.condition='';d.year='';d.status=i%3?'geplant':'pruefung';d.serial='';d.parts.forEach(x=>x.state='offen');if(/Zimmer/.test(r.room)){d.name='Patientenzimmer';Object.assign(d,dims(1260,2135,150,{hand:d.hand}));}if(i===1){d.maul='';d.hand='';}if(i===5)d.wall=d.maul='';d.history=[HI(9,'Anna Vogel','create','Türakte angelegt aus „Türliste Klinikum.xlsx“')];delete d.pic;st.doors.push(d);});
  const f=st.doors.find(d=>d.projectId==='p3'&&d.type==='Drehflügeltür 2-flg.');st.talks.push({id:uid(),projectId:'p3',title:'Feststellanlage und Brandmeldeanlage',text:'Schnittstelle zur Brandmeldeanlage mit dem Elektroplaner klären.',people:'Architektin Vogel, Elektroplanung',date:ago(5),state:'offen',docId:'',doorIds:[f.id],user:'Anna Vogel',ts:daysAgo(5)});
}
/* Weitere Beteiligte, damit jede Startansicht mit einer Person vorführbar ist */
function addPeople(st){
  const has=id=>st.projects.find(p=>p.id===id),sh=has('sh'),p2=has('p2'),p3=has('p3');
  const add=(u,p,o)=>{if(!p||st.users.some(x=>x.id===u.id))return;st.users.push(u);p.members.push({id:u.id,...o});};
  add({id:'u7',name:'Katrin Sommer',role:'Facility Managerin',firm:'Lindenhof Immobilien'},sh,{role:'fm'});
  add({id:'u8',name:'Dr. Uwe Reiter',role:'Sachverständiger',firm:'Prüfbüro Reiter'},sh,{role:'pruefer'});
  add({id:'u9',name:'Lea Winkler',role:'Mieterin',firm:'Büro im 1. OG'},sh,{role:'nutzer'});
  add({id:'u10',name:'Emre Kaya',role:'Bauleiter',firm:'Vogel Architektur'},p2,{role:'bauleitung',role2:'planer'});
  const no=()=>1+Math.max(0,...st.reqs.map(r=>r.no||0)),of=id=>st.doors.filter(d=>d.projectId===id&&!d.archived);
  const req=(ds,o)=>{if(ds.length)st.reqs.push({id:uid(),no:no(),projectId:ds[0].projectId,doorIds:ds.map(d=>d.id),contact:'',date:'',photo:'',notes:[],state:'neu',...o});};
  if(sh){
    req(of('sh').filter(d=>d.fire&&d.fire!=='ohne').slice(0,4),{kind:'pruefung',to:'u8',text:'Brandschutztüren bitte prüfen',by:'Katrin Sommer',byRole:'Facility Management',ts:daysAgo(4),date:ago(-12)});
    req(of('sh').filter(d=>d.floor==='1. OG'&&/^Büro/.test(d.room)).slice(0,1),{kind:'mangel',text:'Tür schleift am Boden',by:'Lea Winkler',byRole:'Nutzer / Mieter',ts:daysAgo(3),state:'arbeit',date:ago(-9),notes:[{ts:daysAgo(2),user:'Mara Nowak',text:'Angenommen, wir kommen zusammen mit der Wartung.'}]});
  }
  const note=(d,n,user,kind,text)=>{if(d){d.history.unshift(HI(n,user,kind,text));d.history.sort((a,b)=>a.ts<b.ts?1:-1);}};
  if(p3){const l=of('p3');note(l[2],3,'Thomas Huber','change','Wandstärke geändert: „125“ → „150“');note(l[4],2,'Thomas Huber','note','Türbreite mit der Klinikleitung bestätigt');}
  if(p2){const l=of('p2');note(l[2],4,'Peter Lang','change','Teil „Zarge“: Geliefert → Montiert');note(l[5],2,'Peter Lang','note','Lieferung der Zarge für nächste Woche zugesagt');
    req(l.slice(3,4),{kind:'mangel',text:'Wandöffnung 15 mm zu schmal',by:'Peter Lang',byRole:'Ausführende Firma',ts:daysAgo(1)});}
}
function seed(){
  const st={v:0,users:DEMO_USERS.map(u=>({...u})),projects:[],plans:[],doors:[],docs:[],items:[],talks:[],reqs:[],currentProjectId:'sh',currentUserId:'u1'};
  addShowcase(st);addBuild(st);addPlanning(st);st.v=6;return st;
}
/* Großprojekt: 15 Pläne, 2.500 Türen, jede Unterlage nur einmal */
function addBig(st){
  const p={id:'big',name:'Campus Mitte',place:'3 Gebäude, 15 Geschosse · Beispiel',phase:'nutzung',gridCols:[],service:{...DEMO_FIRM},members:MEMB([['u1','leitung'],['u2','technik'],['u4','bauherr'],['u5','hausmeister']])};st.projects.push(p);const k=kit(st,'big');let n=0;
  for(const h of ['A','B','C'])for(const f of ['UG','EG','1. OG','2. OG','3. OG']){
    const fc=f.replace(/\W/g,''),rows=[0,1,2,3].map(r=>['a','b'].map((s,si)=>Array.from({length:21},(_,i)=>{const no=`${h}${fc}.${r+1}${String(i+1+si*21).padStart(2,'0')}`;return `${i===0&&si?'Treppenhaus':i%20===19?'Technik':i%9===7?'WC':i%7===5?'Lager':'Büro'}|${no}`;})));
    const g=demoPlan(`Haus ${h}, ${f}`,rows),pl={id:`big-${h}${fc}`,projectId:'big',name:`Haus ${h} ${f}`,src:g.src,w:g.w,h:g.h,created:daysAgo(300),versions:[]};st.plans.push(pl);let i=0;
    for(const r of g.pos){if(n>=2500)break;i++;const d=makeDoor(st,p,pl,r,`${h}-${fc}-${String(i).padStart(3,'0')}`,k,n);if(n%16)d.lastService=ago(20+(n*37)%(d.interval===24?690:335));else d.lastService=ago(d.interval*30.5+(n%40)-20|0);d.history=[HI(300,'Anna Vogel','create','Türakte angelegt aus „Türliste Campus.xlsx“')];delete d.pic;st.doors.push(d);n++;}
  }
}
A.bigDemo=()=>{
  if(!S.projects.some(p=>p.id==='big')){const taken=new Set(S.doors.map(d=>d.code));addBig(S);S.doors.forEach(d=>{if(!d.code)d.code=makeCode(d.id,taken);});}
  codesTaken=null;S.currentProjectId='big';if(!member(S.projects.find(p=>p.id==='big')))S.currentUserId='u1';resetView();ui.tab='plan';ui.pane='plan';save();closeSheet();render();toast(`${(idx().byProject.get('big')||[]).length.toLocaleString('de-DE')} Türen geladen`);
};
/* Beispielliste für den Import, so wie sie aus der Abstimmung kommt: mit eigenen Spalten und zwei Fehlern */
function sampleList(){
  const h=['Tür-Nr.','Bezeichnung','Geschoss','Raum','Türtyp','Brandschutz','BRM Breite','BRM Höhe','Wandstärke','Maulweite','Zargenspiegel','DIN','Dornmaß','Hersteller','OTS','OTS Art.-Nr.','Drückergarnitur','Drückergarnitur Art.-Nr.','Profilzylinder','Abstimmung Architekt','Kostengruppe'],R=[h];
  [['Büro 2.01','ohne'],['Büro 2.02','ohne'],['Büro 2.03','ohne'],['Besprechung 2.04','ohne'],['Treppenhaus TH 1','T30-RS'],['Technik 2.05','T90'],['Archiv 2.06','T30'],['Lager 2.07','T30'],['WC 2.08','ohne'],['Teeküche 2.09','ohne'],['Büro 2.10','ohne'],['Büro 2.11','ohne']].forEach(([r,f],i)=>{const fr=f!=='ohne',st=/Trepp/.test(r);R.push([`T-2OG-${String(i+1).padStart(2,'0')}`,st?'Treppenhaustür':/Büro|Besp/.test(r)?'Bürotür':r.split(' ')[0],'2. OG',r,st?'Rohrrahmen 1-flg.':'Drehflügel 1-flg.',f,st?1260:1010,st?2260:2135,fr?240:125,fr?260:145,30,i%3?'L':'R',65,fr?'Teckentrup':'Schörghuber',fr?'GEZE TS 5000':'',fr?'BSP-10241':'',fr?'FSB 1076, Feuerschutz':'FSB 1076',fr?'BSP-30551':'BSP-30510','ABUS EC660',i===3?'Oberfläche wie 1. OG, freigegeben 14.03.':st?'Offenhaltung gewünscht, Feststellanlage prüfen':'','344']);});
  R[10][6]='ca. 1000';R.push([...R[2]]);return R;
}
