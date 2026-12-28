const CACHE = 'family-adventure-tracker-v1';
const SHELL = ['/', '/manifest.webmanifest', '/icons/icon.svg', '/icons/icon-192.png', '/icons/icon-512.png'];

self.addEventListener('install', (event) => {
	event.waitUntil(
		caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting())
	);
});

self.addEventListener('activate', (event) => {
	event.waitUntil(
		caches
			.keys()
			.then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
			.then(() => self.clients.claim())
	);
});

self.addEventListener('fetch', (event) => {
	const url = new URL(event.request.url);
	if (event.request.method !== 'GET') return;
	// Cover thumbnails and photos: cache-first (read-only offline).
	if (url.pathname.startsWith('/photos/')) {
		event.respondWith(
			caches.match(event.request).then(
				(cached) =>
					cached ??
					fetch(event.request).then((response) => {
						if (response.ok) {
							const copy = response.clone();
							caches.open(CACHE).then((cache) => cache.put(event.request, copy));
						}
						return response;
					})
			)
		);
		return;
	}
	// Places payloads: network-first, fall back to cached snapshot when offline.
	if (url.pathname.startsWith('/api/places')) {
		event.respondWith(
			fetch(event.request)
				.then((response) => {
					if (response.ok) {
						const copy = response.clone();
						caches.open(CACHE).then((cache) => cache.put(event.request, copy));
					}
					return response;
				})
				.catch(() => caches.match(event.request))
		);
		return;
	}
	// App shell: stale-while-revalidate.
	if (url.pathname === '/' || url.pathname.startsWith('/places') || url.pathname === '/settings') {
		event.respondWith(
			caches.match(event.request).then((cached) => {
				const network = fetch(event.request)
					.then((response) => {
						if (response.ok) {
							const copy = response.clone();
							caches.open(CACHE).then((cache) => cache.put(event.request, copy));
						}
						return response;
					})
					.catch(() => cached);
				return cached || network;
			})
		);
	}
});
