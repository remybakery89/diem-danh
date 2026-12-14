const CACHE_NAME = 'scyc-cache-v4';
const API_URL = 'https://diem-danh-api.remybakery89.workers.dev';

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('push', (event) => {
  const handlePush = async () => {
    let title = 'Thông báo SCYC';
    let body = 'Bạn có thông báo mới từ Ban Điều Hành.';
    let splashType = '';
    let maCaVien = '';

    try {
      const cache = await caches.open(CACHE_NAME);
      const cachedReq = await cache.match('/__scyc_active_member__');
      if (cachedReq) {
        maCaVien = (await cachedReq.text()).trim();
      }
    } catch (e) {}

    try {
      const q = maCaVien ? `?api=push_latest_payload&ma=${encodeURIComponent(maCaVien)}` : `?api=push_latest_payload`;
      const resp = await fetch(API_URL + q, { cache: 'no-store' });
      const data = await resp.json();
      if (data && data.success) {
        if (data.title) title = data.title;
        if (data.body) body = data.body;
        if (data.splashType) splashType = data.splashType;
      }
    } catch (e) {}

    let targetUrl = './member/index.html';
    if (splashType) {
      targetUrl += `?splash=${encodeURIComponent(splashType)}`;
    }

    await self.registration.showNotification(title, {
      body: body,
      icon: './icons/icon-192.png',
      badge: './icons/icon-192.png',
      tag: 'scyc-notif-' + Date.now(),
      renotify: true,
      data: { url: targetUrl, splashType: splashType }
    });
  };

  event.waitUntil(handlePush());
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const data = event.notification.data || {};
  const urlToOpen = data.url || './member/index.html';

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.navigate(urlToOpen);
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(urlToOpen);
      }
    })
  );
});
