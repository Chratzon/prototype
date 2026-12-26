'use strict';
/* ---------- Start ---------- */
function setOnline(){$('#offline').hidden=navigator.onLine;}
window.addEventListener('online',setOnline);window.addEventListener('offline',setOnline);
wideMQ.addEventListener?.('change',()=>{if(isWide()&&ui.phoneDetail)ui.pane='detail';ui.phoneDetail=false;render();});
window.addEventListener('hashchange',()=>{ui.pub=publicUrlCode();if(S)render();});
(async function start(){
  await store.open();
  S=await loadState();
  if(!S)S=seed();
  migrate(S);save();
  ui.pub=publicUrlCode();
  setOnline();render();
  try{navigator.storage?.persist?.()?.catch(()=>{})}catch(e){}
  if('serviceWorker' in navigator&&location.protocol.startsWith('http')&&!framed){
    try{navigator.serviceWorker.register('sw.js').catch(()=>{})}catch(e){}
  }
})();
