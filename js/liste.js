'use strict';
/* doorku: Türliste aus Excel oder CSV einlesen, Excel und Übergabepaket ausgeben. */

/* ---------- Excel schreiben (kleine, gültige XLSX-Datei) ---------- */
const xesc=v=>String(v??'').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const colName=n=>{let s='';for(n++;n>0;n=Math.floor((n-1)/26))s=String.fromCharCode(65+(n-1)%26)+s;return s;};
function xlsxFiles(sheets){
  const E=s=>new TextEncoder().encode('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'+s),NS='http://schemas.openxmlformats.org/',f={};
  f['[Content_Types].xml']=E(`<Types xmlns="${NS}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`);
  f['_rels/.rels']=E(`<Relationships xmlns="${NS}package/2006/relationships"><Relationship Id="rId1" Type="${NS}officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`);
  f['xl/workbook.xml']=E(`<workbook xmlns="${NS}spreadsheetml/2006/main" xmlns:r="${NS}officeDocument/2006/relationships"><sheets>${sheets.map((s,i)=>`<sheet name="${xesc(s.name)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets></workbook>`);
  f['xl/_rels/workbook.xml.rels']=E(`<Relationships xmlns="${NS}package/2006/relationships">${sheets.map((_,i)=>`<Relationship Id="rId${i+1}" Type="${NS}officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length+1}" Type="${NS}officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`);
  f['xl/styles.xml']=E(`<styleSheet xmlns="${NS}spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF0E6E5C"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf xfId="0"/><xf xfId="0" fontId="1" fillId="2" applyFont="1" applyFill="1"/></cellXfs></styleSheet>`);
  sheets.forEach((s,i)=>{const w=s.rows[0].map((_,c)=>Math.min(44,Math.max(9,...s.rows.slice(0,200).map(r=>String(r[c]??'').length+2))));
    f[`xl/worksheets/sheet${i+1}.xml`]=E(`<worksheet xmlns="${NS}spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${w.map((x,c)=>`<col min="${c+1}" max="${c+1}" width="${x}" customWidth="1"/>`).join('')}</cols><sheetData>${s.rows.map((r,y)=>`<row r="${y+1}">${r.map((v,c)=>v===''||v==null?'':typeof v==='number'?`<c r="${colName(c)}${y+1}"><v>${v}</v></c>`:`<c r="${colName(c)}${y+1}" t="inlineStr"${y?'':' s="1"'}><is><t xml:space="preserve">${xesc(v)}</t></is></c>`).join('')}</row>`).join('')}</sheetData><autoFilter ref="A1:${colName(s.rows[0].length-1)}${s.rows.length}"/></worksheet>`);});
  return f;
}
const needZip=()=>loadScript('vendor/fflate.js',()=>window.fflate);
const LISTF=FIELDS.filter(f=>f.g!=='task');
function listRows(ds){
  const cats=ITEM_CATS.filter(c=>ds.some(d=>itemsOfDoor(d).some(i=>i.cat===c))),ex=[...new Set(ds.flatMap(d=>Object.keys(d.extra||{})))];
  const head=[...LISTF.map(f=>f.u?`${f.l} (${f.u})`:f.l),...cats.flatMap(c=>[c,`${c} Art.-Nr.`]),...ex,'Türcode'];
  return [head,...ds.map(d=>{const its=itemsOfDoor(d);return [...LISTF.map(f=>f.t==='date'?fmtDate(d[f.k]):d[f.k]),...cats.flatMap(c=>{const l=its.filter(i=>i.cat===c);return [l.map(i=>i.name).join('; '),l.map(i=>i.artnr).filter(Boolean).join('; ')];}),...ex.map(k=>d.extra?.[k]??''),d.code];})];
}
function docRows(p){return [['Art','Bezeichnung','Nummer','Gültig bis','Datei','Türen'],...S.docs.filter(x=>x.projectId===p.id&&!x.archived).map(x=>[DOC_CAT[x.cat],x.name,x.nr||'',x.valid?fmtDate(x.valid):'',docPath(x),doorsOfDoc(x).map(id=>door(id).nr).join(', ')])];}
const docPath=x=>`Dokumente/${DOC_CAT_PL[x.cat]}/${slug(x.name).slice(0,60)}-${x.id.slice(-4)}.${extOf(x.src)}`;

/* Übergabepaket: lesbar ohne doorku, jede Datei nur einmal */
async function buildHandover(){
  await needZip();const p=proj(),ds=doorsOf().slice().sort(byNr),docs=docsOf(),f={},rel=x=>docPath(x);
  f['Türliste.xlsx']=fflate.zipSync(xlsxFiles([{name:'Türliste',rows:listRows(ds)},{name:'Dokumente',rows:docRows(p)},{name:'Teilekatalog',rows:[['Kategorie','Produkt','Hersteller','Artikelnummer','Ausführung','Bezogen bei','Hinterlegter Ersatz','Türen'],...itemsOf().map(i=>[i.cat,i.name,i.maker,i.artnr,i.variant,i.source,i.subst,i.doorIds.map(id=>door(id)?.nr).filter(Boolean).join(', ')])]}]));
  docs.forEach(x=>{f[docPath(x)]=dataBytes(x.src);});plansOf().forEach(x=>{f[`Pläne/${slug(x.name)}-${x.id.slice(-4)}.${extOf(x.src)}`]=dataBytes(x.src);});
  const seen=new Map(),pic=src=>{if(!seen.has(src)){const n=`Fotos/foto-${seen.size+1}.${extOf(src)}`;seen.set(src,n);f[n]=dataBytes(src);}return seen.get(src);};
  const css=PRINT_CSS+'body{max-width:900px;margin:auto;padding:20px}a{color:#0E6E5C}.toc{columns:3}section{break-before:page;border-top:6px solid #0E6E5C;margin-top:40px}';
  const html=`<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Türakten ${esc(p.name)}</title><style>${css}</style><body><h1>Türakten ${esc(p.name)}</h1><p>${esc(p.place||'')} · ${plural(ds.length,'Tür','Türen')} · Stand ${fmtDate(today())}</p><div class="toc">${ds.map(d=>`<div><a href="#${d.code}">${esc(d.nr)}</a> ${esc(d.room||d.name)}</div>`).join('')}</div>${ds.map(d=>`<section id="${d.code}"><h1>${esc(d.nr)} ${esc(d.name)}</h1><p>${esc([d.floor,d.room].filter(Boolean).join(' · '))} · Türcode ${d.code}</p>
    <h2>Angaben</h2><dl class="params">${LISTF.filter(x=>d[x.k]!==''&&d[x.k]!=null).map(x=>fact(x.l,fval(d,x.k))).join('')}</dl>
    <h2>Teile</h2><table><tr><th>Teil</th><th>Produkt</th><th>Artikelnummer</th><th>Bezogen bei</th></tr>${d.parts.map(x=>{const i=x.itemId&&itemById(x.itemId);return `<tr><td>${esc(i?i.cat:'')}</td><td>${esc(partName(x))}</td><td>${esc(i?.artnr||'')}</td><td>${esc(i?.source||'')}</td></tr>`;}).join('')}</table>
    <h2>Unterlagen</h2>${docsOfDoor(d).map(o=>`<div><a href="${rel(o.doc).split('/').map(encodeURIComponent).join('/')}">${esc(DOC_CAT[o.doc.cat]+': '+o.doc.name)}</a></div>`).join('')||'keine'}
    ${talksOf(d).length?`<h2>Absprachen</h2>${talksOf(d).map(t=>`<p><b>${esc(t.title)}</b> (${fmtDate(t.date)}, ${esc(t.people)})<br>${esc(t.text)}</p>`).join('')}`:''}
    ${d.photos.length?`<h2>Fotos</h2><div class="files">${d.photos.map(x=>`<a class="file" href="${pic(x.src)}"><img src="${pic(x.src)}" alt=""></a>`).join('')}</div>`:''}
    ${d.book.length?`<h2>Prüfbuch</h2>${d.book.map(b=>`<h3>${b.no}. ${BOOK[b.type]} am ${fmtDate(b.date)}, ${esc(b.cond)}</h3>${entryBody(b)}<p class="mono">Prüfsumme ${b.hash}</p>`).join('')}`:''}</section>`).join('')}</body></html>`;
  f['Türakten.html']=new TextEncoder().encode(html);
  f['Bitte zuerst lesen.txt']=new TextEncoder().encode(`Übergabepaket ${p.name}\r\nStand ${fmtDate(today())}, erstellt mit doorku\r\n\r\nTürakten.html  alle Türen zum Lesen und Drucken, ohne Programm und ohne Internet\r\nTürliste.xlsx  alle Angaben, Teile und die Zuordnung der Dokumente\r\nDokumente      jede Unterlage genau einmal\r\nPläne, Fotos   Originaldateien\r\n`);
  return new Blob([fflate.zipSync(f,{level:4})],{type:'application/zip'});
}

/* ---------- Einlesen ---------- */
const norm=s=>String(s??'').toLowerCase().replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss').replace(/[^a-z0-9]+/g,' ').trim();
const SYN={nr:'tuer nr|tuernr|tuernummer|tuer nummer|element nr|elementnummer|pos|position|nr|tuer',name:'bezeichnung|tuerbezeichnung|benennung|name',floor:'geschoss|etage|ebene|stockwerk',room:'raum|raum standort|standort|raumname|raumnummer|raum nr|lage',type:'tuertyp|typ|tuerart|bauart',fire:'brandschutz|brandschutzklasse|feuerwiderstand|brandschutzanforderung|t klasse',sound:'schallschutz|schallschutzklasse|rw|schalldaemmung',maker:'hersteller|fabrikat|tuerhersteller',model:'modell|tuermodell',serial:'hersteller nr|hersteller nr kennzeichen|seriennummer|kennzeichen',surface:'oberflaeche|farbe|ral',frame:'zarge|zargenart|zargentyp',year:'baujahr|einbaujahr',hardware:'beschlag|beschlag schliessung|schliessung',width:'baurichtmass breite|brm breite|brm b|breite|rohbaumass breite|b',height:'baurichtmass hoehe|brm hoehe|brm h|hoehe|rohbaumass hoehe|h',outW:'zargenaussenmass breite|aussenmass breite|zam breite|zam b',outH:'zargenaussenmass hoehe|aussenmass hoehe|zam hoehe|zam h',clearW:'lichter durchgang breite|lichte breite|lichtmass breite|lw|ld breite',clearH:'lichter durchgang hoehe|lichte hoehe|lichtmass hoehe|lh|ld hoehe',wall:'wandstaerke|wanddicke|wand',maul:'maulweite|mw',spiegel:'zargenspiegel|spiegel|spiegelbreite',gap:'bodenluft|bodenfuge',hand:'anschlag|din richtung|din|anschlagrichtung|din links rechts',dorn:'dornmass|dm',pz:'entfernung drucker zylinder|entfernung druecker zylinder|entfernung|pz abstand',handleH:'drueckerhoehe',cyl:'zylinderlaenge aussen innen|zylinderlaenge',hinge:'bandsitz|bandbezugslinie',interval:'wartungsintervall monate|wartungsintervall|intervall',lastService:'letzte wartung'};
const CATSYN={Obentürschließer:'obentuerschliesser|ots|tuerschliesser|schliesser',Feststellanlage:'feststellanlage|fsa',Schließfolgeregler:'schliessfolgeregler|sfr',Schloss:'schloss|einsteckschloss',Panikbeschlag:'panikbeschlag|panik|fluchttuerbeschlag',Drückergarnitur:'druecker|drueckergarnitur|garnitur|beschlaggarnitur',Profilzylinder:'profilzylinder|zylinder|pz',Bänder:'baender|band','E-Öffner':'e oeffner|eoeffner|tueroeffner',Bodendichtung:'bodendichtung',Türstopper:'tuerstopper|stopper',Zutrittskontrolle:'zutrittskontrolle|zuko',Türantrieb:'tuerantrieb|antrieb',Türblatt:'tuerblatt|blatt'};
const ARTRE=/ (art nr|artnr|artikelnummer|artikel nr|bestellnummer|bestell nr)$/;
function guess(h){
  const n=norm(h).replace(/ (in )?mm$/,'');if(!n)return 'skip';
  if(n==='tuercode')return 'skip';
  if(/^(abstimmung|absprache|bemerkung planer|freigabe|abgestimmt)/.test(n))return 'talk';
  if(ARTRE.test(n)){const b=n.replace(ARTRE,'');for(const [c,s] of Object.entries(CATSYN))if(s.split('|').includes(b))return 'art:'+c;for(const c of ITEM_CATS)if(norm(c)===b)return 'art:'+c;}
  for(const [k,s] of Object.entries(SYN))if(s.split('|').includes(n))return 'f:'+k;
  for(const [c,s] of Object.entries(CATSYN))if(s.split('|').includes(n))return 'cat:'+c;
  const c=ITEM_CATS.find(x=>norm(x)===n);if(c)return 'cat:'+c;
  return 'extra';
}
function parseCsv(t){
  t=t.replace(/^\ufeff/,'');const l=t.slice(0,t.indexOf('\n')+1||t.length),sep=[';','\t',','].sort((a,b)=>l.split(b).length-l.split(a).length)[0],rows=[];let r=[],c='',q=false;
  for(let i=0;i<t.length;i++){const x=t[i];if(q){if(x==='"'){if(t[i+1]==='"'){c+='"';i++;}else q=false;}else c+=x;}else if(x==='"'&&c==='')q=true;else if(x===sep){r.push(c);c='';}else if(x==='\n'){r.push(c.replace(/\r$/,''));rows.push(r);r=[];c='';}else c+=x;}
  if(c||r.length){r.push(c);rows.push(r);}return rows;
}
async function readList(file){
  if(/\.csv$|\.txt$/i.test(file.name)){const b=await file.arrayBuffer();let t=new TextDecoder('utf-8').decode(b);if(t.includes('\ufffd'))t=new TextDecoder('windows-1252').decode(b);return [{sheet:file.name,data:parseCsv(t)}];}
  if(/\.xls$/i.test(file.name))throw new Error('Das alte Format .xls wird nicht gelesen. Bitte in Excel als .xlsx speichern.');
  await loadScript('vendor/read-excel-file.min.js',()=>window.readXlsxFile);
  const r=await window.readXlsxFile(file);return Array.isArray(r[0])?[{sheet:'Tabelle 1',data:r}]:r;
}
const cellText=v=>v==null?'':v instanceof Date?`${v.getUTCFullYear()}-${String(v.getUTCMonth()+1).padStart(2,'0')}-${String(v.getUTCDate()).padStart(2,'0')}`:String(v).trim();
let IMP=null;
function startImport(sheets,name){
  const score=d=>Math.max(0,...d.slice(0,15).map(r=>r.filter(c=>{const g=guess(cellText(c));return g!=='skip'&&g!=='extra';}).length));
  const sh=sheets.filter(s=>s.data?.length).sort((a,b)=>score(b.data)-score(a.data))[0];if(!sh)throw new Error('In der Datei sind keine Daten.');
  let hi=0,best=-1;sh.data.slice(0,15).forEach((r,i)=>{const n=r.filter(c=>{const g=guess(cellText(c));return g!=='skip'&&g!=='extra';}).length;if(n>best){best=n;hi=i;}});
  const head=sh.data[hi].map(cellText),used=new Set(),map=head.map(h=>{let g=guess(h);if(g!=='skip'&&g!=='extra'&&g!=='talk'){if(used.has(g))g='extra';used.add(g);}return g;});
  IMP={name,sheet:sh.sheet,head,map,rows:sh.data.slice(hi+1).map(r=>r.map(cellText)).filter(r=>r.some(Boolean)),first:hi+2,mode:'keep'};
}
const fireVal=v=>{const n=v.toUpperCase().replace(/\s+/g,'').replace(/^(EI2?|F)?30-?C5?S200.*$/,'T30-RS');if(!n||/^(OHNE|KEINE?|-|–|NEIN)$/.test(n))return 'ohne';const m=/^T(30|60|90)(-?[12])?(-?RS)?$/.exec(n);return m?`T${m[1]}${m[3]?'-RS':''}`:n==='RS'?'RS':v;};
const typeVal=v=>{const n=norm(v);if(TYPES.includes(v))return v;if(/schieb/.test(n))return 'Schiebetür';if(/pendel/.test(n))return 'Pendeltür';if(/tor$/.test(n))return 'Tor';if(/rohrrahmen/.test(n))return 'Rohrrahmentür';if(/2 ?fl|zweifl/.test(n))return 'Drehflügeltür 2-flg.';if(/1 ?fl|einfl|drehfl/.test(n))return 'Drehflügeltür 1-flg.';return v;};
const handVal=v=>/^(din )?(l|links|din l)$/i.test(v)?'DIN links':/^(din )?(r|rechts|din r)$/i.test(v)?'DIN rechts':v;
function fieldVal(k,v){if(v==='')return '';if(k==='fire')return fireVal(v);if(k==='type')return typeVal(v);if(k==='hand')return handVal(v);const f=FIELDS.find(x=>x.k===k);
  if(f.t==='number'){const t=v.replace(/\s|mm/g,''),n=Number(/^\d{1,3}(\.\d{3})+$/.test(t)?t.replace(/\./g,''):t.replace(',','.'));return isNaN(n)?v:n;}
  if(f.t==='date'){const m=/^(\d{1,2})\.(\d{1,2})\.(\d{4})/.exec(v);return m?`${m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`:v.slice(0,10);}return v;}
function checkImport(){
  const col=k=>IMP.map.indexOf(k),ni=col('f:nr'),res={fresh:[],diff:[],same:0,err:[],warn:[]};
  if(ni<0){res.err.push('Keine Spalte ist als „Tür-Nr.“ zugeordnet.');return res;}
  const byN=new Map(S.doors.filter(d=>d.projectId===proj().id).map(d=>[String(d.nr).trim().toLowerCase(),d])),seen=new Map();
  IMP.rows.forEach((r,i)=>{
    const line=IMP.first+i,nr=r[ni]||'';if(!nr){res.err.push(`Zeile ${line}: Tür-Nr. fehlt, Zeile wird übersprungen.`);return;}
    const key=nr.toLowerCase();if(seen.has(key)){res.err.push(`Zeile ${line}: ${nr} steht schon in Zeile ${seen.get(key)}, Zeile wird übersprungen.`);return;}seen.set(key,line);
    const o={line,nr,f:{},cats:{},arts:{},extra:{},talk:[]};
    IMP.map.forEach((m,c)=>{const v=r[c]||'';if(!v||m==='skip')return;const [t,k]=m.split(/:(.*)/);
      if(t==='f'){const x=fieldVal(k,v),fd=FIELDS.find(f=>f.k===k);if(fd.t==='number'&&typeof x!=='number'){res.warn.push(`Zeile ${line}, ${fd.l}: „${v}“ ist keine Zahl und kommt als eigene Angabe in die Akte.`);o.extra[IMP.head[c]]=v;return;}if(k==='fire'&&!FIRE.includes(x))res.warn.push(`Zeile ${line}: Brandschutz „${v}“ ist unbekannt und wird unverändert übernommen.`);o.f[k]=x;}
      else if(t==='cat')o.cats[k]=v;else if(t==='art')o.arts[k]=v;else if(t==='talk')o.talk.push([IMP.head[c],v]);else o.extra[IMP.head[c]||`Spalte ${colName(c)}`]=v;});
    const d=byN.get(key);
    if(!d){res.fresh.push(o);return;}
    o.d=d;o.ch=Object.entries(o.f).filter(([k,v])=>k!=='nr'&&String(d[k]??'')!==String(v)).map(([k,v])=>({k,old:d[k]??'',v}));
    const its=itemsOfDoor(d);o.catCh=Object.entries(o.cats).filter(([c,v])=>norm(its.filter(i=>i.cat===c).map(i=>i.name).join('; '))!==norm(v));
    o.exCh=Object.entries(o.extra).filter(([k,v])=>String(d.extra?.[k]??'')!==v);o.talk=o.talk.filter(([,v])=>!talksOf(d).some(t=>t.text===v));
    (o.ch.length||o.catCh.length||o.exCh.length||o.talk.length)?res.diff.push(o):res.same++;
  });
  return res;
}
function importSheet(){
  sheetState={};
  openSheet(`<h2>Türliste laden</h2><p class="sub">Aus jeder Zeile entsteht in „${esc(proj().name)}“ eine Türakte. Spalten werden erkannt, du kannst sie danach noch zuordnen.</p>
    <label class="drop"><input type="file" id="listFile" accept=".xlsx,.csv,.txt">${ICON.upload}<b>Excel- oder CSV-Datei wählen</b><span>.xlsx oder .csv, erste erkannte Kopfzeile zählt</span></label>
    <div class="btnrow" style="margin-top:14px"><button class="btn" data-act="sampleImport">Mit Beispielliste ausprobieren</button><button class="btn" data-act="sampleFile">Beispielliste speichern</button><button class="btn ghost" data-act="toGrid">${ICON.table}In der App erfassen</button></div>`,'Türliste laden');
}
function mapSheet(){
  const opt=v=>{const o=(k,l)=>`<option value="${esc(k)}" ${k===v?'selected':''}>${esc(l)}</option>`;return o('skip','Nicht übernehmen')+o('extra','Als eigene Angabe')+o('talk','Absprache')+`<optgroup label="Angaben">${LISTF.map(f=>o('f:'+f.k,f.l)).join('')}</optgroup><optgroup label="Teile">${ITEM_CATS.map(c=>o('cat:'+c,c)).join('')}</optgroup><optgroup label="Artikelnummern">${ITEM_CATS.map(c=>o('art:'+c,c+': Art.-Nr.')).join('')}</optgroup>`;};
  const r=checkImport(),known=IMP.map.filter(m=>m!=='skip'&&m!=='extra').length;
  openSheet(`<h2>Spalten prüfen</h2><p class="sub">${esc(IMP.name)} · ${plural(IMP.rows.length,'Zeile','Zeilen')} · ${known} von ${IMP.head.length} Spalten erkannt</p>
    <div class="maplist">${IMP.head.map((h,i)=>`<div class="maprow"><span><b>${esc(h||`Spalte ${colName(i)}`)}</b><small>${esc(IMP.rows.find(x=>x[i])?.[i]||'leer')}</small></span><select data-map="${i}" aria-label="Zuordnung für ${esc(h)}" class="${IMP.map[i]==='skip'||IMP.map[i]==='extra'?'':'ok'}">${opt(IMP.map[i])}</select></div>`).join('')}</div>
    <div id="impCheck">${impCheck(r)}</div>`,'Spalten prüfen');
}
function impCheck(r){
  const show=(k,v)=>{const f=FIELDS.find(x=>x.k===k);return v===''?'leer':f.t==='date'?fmtDate(v):v;},n=r.fresh.length+r.diff.length;
  return `<h3>Ergebnis der Prüfung</h3><div class="impk"><div><b class="num">${r.fresh.length}</b>neue Akten</div><div><b class="num">${r.diff.length}</b>mit Abweichung</div><div><b class="num">${r.same}</b>unverändert</div><div class="${r.err.length?'bad':''}"><b class="num">${r.err.length}</b>Fehler</div></div>
    ${r.err.length||r.warn.length?`<ul class="implist">${[...r.err,...r.warn].slice(0,8).map(x=>`<li>${esc(x)}</li>`).join('')}${r.err.length+r.warn.length>8?`<li>und ${r.err.length+r.warn.length-8} weitere</li>`:''}</ul>`:''}
    ${r.diff.length?`<h3>Abweichungen zur Akte</h3><ul class="implist">${r.diff.slice(0,8).map(o=>`<li><span class="nr">${esc(o.nr)}</span> ${[...o.ch.map(c=>`${esc(FIELDS.find(f=>f.k===c.k).l)}: ${esc(show(c.k,c.old))} → <b>${esc(show(c.k,c.v))}</b>`),...o.catCh.map(([c,v])=>`${esc(c)}: <b>${esc(v)}</b>`),...o.exCh.map(([k,v])=>`${esc(k)}: <b>${esc(v)}</b>`),...o.talk.map(()=>'neue Absprache')].join(', ')}</li>`).join('')}${r.diff.length>8?`<li>und ${r.diff.length-8} weitere Türen</li>`:''}</ul>
      <div class="kinds"><label><input type="radio" name="im" value="keep" ${IMP.mode==='keep'?'checked':''}><span>Nur leere Felder ergänzen</span></label><label><input type="radio" name="im" value="take" ${IMP.mode==='take'?'checked':''}><span>Neue Werte übernehmen</span></label></div><p class="muted" style="margin:6px 0 0">Der alte Wert bleibt in beiden Fällen im Verlauf der Tür nachvollziehbar.</p>`:''}
    <div class="formbar sticky"><button class="btn ghost" data-act="importList">Zurück</button><button class="btn primary" data-act="runImport" ${n?'':'disabled'}>${n?`${plural(n,'Tür','Türen')} übernehmen`:'Nichts zu übernehmen'}</button></div>`;
}
function runImport(){
  const r=checkImport(),p=proj(),cat=new Map(itemsOf().map(i=>[i.cat+'|'+norm(i.name)+'|'+norm(i.artnr),i])),links=new Map(),ts=nowIso(),who=me().name,talks=new Map();
  const item=(c,name,art)=>{const k=c+'|'+norm(name),hit=cat.get(k+'|'+norm(art))||(!art&&[...cat].find(([x])=>x.startsWith(k+'|'))?.[1]);if(hit)return hit;const i=newItem({projectId:p.id,cat:c,name,artnr:art||''});S.items.push(i);cat.set(k+'|'+norm(art),i);return i;};
  const link=(d,c,v,art,quiet)=>{const a=(art||'').split(';').map(x=>x.trim());v.split(';').map(x=>x.trim()).filter(Boolean).forEach((n,j)=>{const i=item(c,n,a[j]||'');let s=links.get(i);if(!s)links.set(i,s=new Set(i.doorIds));if(s.has(d.id))return;s.add(d.id);d.parts.push({id:uid(),itemId:i.id,name:c,qty:1,state:p.phase==='nutzung'?'montiert':'offen',date:''});if(!quiet)log(d,'change',`Anbauteil „${n}“ (${c}) aus Türliste ergänzt`);});};
  const unlink=(d,c)=>itemsOfDoor(d).filter(i=>i.cat===c).forEach(i=>{let s=links.get(i);if(!s)links.set(i,s=new Set(i.doorIds));s.delete(d.id);d.parts=d.parts.filter(x=>x.itemId!==i.id);d.oldParts.unshift({name:i.name,artnr:i.artnr,to:today(),user:who,reason:'durch neue Türliste ersetzt'});});
  const talk=(d,o)=>o.talk.forEach(([h,v])=>{const k=h+'|'+v,t=talks.get(k)||talks.set(k,{id:uid(),projectId:p.id,title:h,text:v,people:'laut Türliste',date:today(),state:'frei',docId:'',doorIds:[],user:who,ts}).get(k);t.doorIds.push(d.id);});
  const planByFloor=new Map(plansOf().map(x=>[norm(x.name),x]));
  r.fresh.forEach(o=>{const d=newDoorObj({...o.f,nr:o.nr,extra:o.extra});d.history.push({ts,user:who,kind:'create',text:`Türakte angelegt aus „${IMP.name}“, Zeile ${o.line}`});S.doors.push(d);codesTaken.add(d.code);Object.entries(o.cats).forEach(([c,v])=>link(d,c,v,o.arts[c],true));talk(d,o);});
  const take=IMP.mode==='take';
  r.diff.forEach(o=>{const d=o.d;o.ch.forEach(c=>{if(take||d[c.k]===''||d[c.k]==null)setDoorField(d,c.k,c.v);else log(d,'note',`Neue Türliste weicht ab: ${FIELDS.find(f=>f.k===c.k).l} „${c.v}“, Akte bleibt bei „${c.old}“`);});
    o.catCh.forEach(([c,v])=>{const has=itemsOfDoor(d).some(i=>i.cat===c);if(has&&!take)return;if(has)unlink(d,c);link(d,c,v,o.arts[c]);});
    o.exCh.forEach(([k,v])=>{if(take||!d.extra[k]){log(d,'change',`${k}: „${d.extra[k]||'–'}“ → „${v}“`);d.extra={...d.extra,[k]:v};}});talk(d,o);});
  links.forEach((s,i)=>{i.doorIds=[...s];});S.talks.push(...talks.values());
  touch();save();closeSheet();ui.q='';ui.status='alle';ui.tab='list';ui.phoneDetail=false;ui.pane='detail';if(isWide()&&r.fresh[0])ui.doorId=doorsOf().find(d=>d.nr===r.fresh[0].nr)?.id||ui.doorId;render();
  toast(`${plural(r.fresh.length,'neue Türakte','neue Türakten')}${r.diff.length?`, ${r.diff.length} ergänzt`:''}`,4000);
}
Object.assign(A,{
  importList(){IMP=null;importSheet();},
  runImport(){runImport();},
  sampleImport(){startImport([{sheet:'Türliste',data:sampleList()}],'Beispielliste.xlsx');mapSheet();},
  async sampleFile(){await needZip();saveFile('doorku-Beispiel-Türliste.xlsx',new Blob([fflate.zipSync(xlsxFiles([{name:'Türliste',rows:sampleList()}]))]));},
  async xlsx(){await needZip();saveFile(`tuerliste-${slug(proj().name)}.xlsx`,new Blob([fflate.zipSync(xlsxFiles([{name:'Türliste',rows:listRows(tableRows())},{name:'Dokumente',rows:docRows(proj())}]))]));},
  handover(){
    const g=docGaps(),ds=doorsOf(),L=[[g.fire.length,'Brandschutztüren ohne Zulassung'],[g.items.length,'Teile ohne Datenblatt'],[itemsOf().filter(i=>i.doorIds.length&&!i.artnr).length,'Teile ohne Artikelnummer'],[ds.filter(d=>completeness(d).missing.length).length,'Türen mit fehlenden Kernangaben'],[ds.filter(d=>!d.planId).length,'Türen ohne Platz im Plan'],[ds.filter(d=>!d.book.some(b=>b.type==='inbetriebnahme')).length,'Türen ohne Inbetriebnahmeprotokoll'],[S.talks.filter(t=>t.projectId===proj().id&&t.state!=='frei').length,'offene Absprachen']];
    openSheet(`<h2>Übergabepaket</h2><p class="sub">Eine ZIP-Datei mit allen Akten, die sich ohne doorku öffnen lässt. Sie dient auch als Sicherung beim Kunden.</p><h3>Prüfung vor der Übergabe</h3><div class="links">${L.map(([n,l])=>`<div class="linkrow"><span class="lt"><span class="t1">${l}</span></span><b class="num ${n?'late':'okc'}">${n||'keine'}</b></div>`).join('')}</div><h3>Inhalt</h3><p style="margin:0">Türliste als Excel, alle Türakten zum Lesen und Drucken, ${plural(docsOf().length,'Dokument','Dokumente')} je einmal, ${plural(plansOf().length,'Plan','Pläne')} und alle Fotos.</p><div class="formbar"><button class="btn primary" data-act="saveHandover">${ICON.box}Paket speichern</button></div>`,'Übergabepaket');
  },
  async saveHandover(){toast('Paket wird erstellt …',0);await new Promise(r=>setTimeout(r,60));try{const b=await buildHandover();toast('Paket ist fertig');await saveFile(`uebergabe-${slug(proj().name)}-${today()}.zip`,b);}catch(e){console.error(e);toast('Das Paket konnte nicht erstellt werden',4000);}},
});
document.addEventListener('change',async e=>{
  const t=e.target;
  if(t.id==='listFile'&&t.files[0]){const f=t.files[0];toast('Datei wird gelesen …',0);try{startImport(await readList(f),f.name);toast('Datei gelesen',900);mapSheet();}catch(err){console.error(err);toast(/Format|Daten/.test(err.message)?err.message:'Diese Datei konnte nicht gelesen werden',5000);}}
  if(t.dataset?.map!=null){IMP.map[t.dataset.map]=t.value;t.classList.toggle('ok',!['skip','extra'].includes(t.value));$('#impCheck').innerHTML=impCheck(checkImport());}
  if(t.name==='im')IMP.mode=t.value;
});
