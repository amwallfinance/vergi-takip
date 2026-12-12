// Vergi Takip — kurulabilir uygulama (PWA) için service worker.
// Bilerek önbellek tutmaz: her istek ağa gider, böylece yeni sürümler hemen görünür ve eski veri gösterilmez.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => {});
