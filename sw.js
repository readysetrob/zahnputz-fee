/* Nur für Push-Erinnerungen. Kein Zwischenspeicher, die App lädt weiter normal aus dem Netz. */
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('push',e=>{
  let d={}; try{d=e.data.json()}catch(err){}
  e.waitUntil(self.registration.showNotification('Zahnputz-Fee',{
    body:d.text||'Zeit zum Zähneputzen!', tag:d.tag||'putzen', icon:'icons/icon-192.png', lang:'de', vibrate:[200,100,200]}));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>cs.length?cs[0].focus():self.clients.openWindow('./')));
});
