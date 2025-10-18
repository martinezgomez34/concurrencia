const CACHE_NAME = 'photo-gallery-v1';
const STATIC_CACHE = 'static-v1';

// Archivos para cachear (rutas corregidas)
const STATIC_FILES = [
    '/',
    '/index.html',
    '/style/style.css',
    '/src/script.js',
    '/manifest.json',
    '/style/logo.png'
];

self.addEventListener('install', (event) => {
    console.log('Service Worker instalándose...');
    
    event.waitUntil(
        caches.open(STATIC_CACHE)
            .then(cache => cache.addAll(STATIC_FILES))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('fetch', (event) => {
    const request = event.request;
    
    // Estrategia Cache First para archivos estáticos
    if (request.url.includes('/style/') || request.url.includes('/src/') || 
        request.url.endsWith('.html') || request.url.endsWith('.json')) {
        
        event.respondWith(
            caches.match(request)
                .then((response) => {
                    return response || fetch(request)
                        .then((fetchResponse) => {
                            if (fetchResponse.ok) {
                                return caches.open(STATIC_CACHE)
                                    .then((cache) => {
                                        cache.put(request, fetchResponse.clone());
                                        return fetchResponse;
                                    });
                            }
                            return fetchResponse;
                        })
                        .catch(() => {
                            if (request.url.endsWith('.html')) {
                                return caches.match('/index.html');
                            }
                        });
                })
        );
    }
    
    // Estrategia Network First para imágenes
    else if (request.destination === 'image') {
        event.respondWith(
            fetch(request)
                .then((response) => {
                    if (response.ok) {
                        const responseClone = response.clone();
                        caches.open(CACHE_NAME)
                            .then((cache) => {
                                cache.put(request, responseClone);
                            });
                    }
                    return response;
                })
                .catch(() => {
                    return caches.match(request)
                        .then((response) => {
                            return response || new Response('Imagen no disponible', {
                                status: 404,
                                statusText: 'Not Found'
                            });
                        });
                })
        );
    }
});

// Activación del Service Worker
self.addEventListener('activate', (event) => {
    console.log('Service Worker activado');
    
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames.map((cacheName) => {
                    if (cacheName !== STATIC_CACHE && cacheName !== CACHE_NAME) {
                        console.log('Eliminando cache antiguo:', cacheName);
                        return caches.delete(cacheName);
                    }
                })
            );
        }).then(() => {
            console.log('Service Worker listo para controlar la aplicación');
            return self.clients.claim();
        })
    );
});

// Estrategia: Cache First para archivos estáticos, Network First para imágenes
self.addEventListener('fetch', (event) => {
    const request = event.request;
    
    // Estrategia Cache First para archivos estáticos
    if (request.url.includes('/style/') || request.url.includes('/js/') || 
        request.url.endsWith('.html') || request.url.endsWith('.json')) {
        
        event.respondWith(
            caches.match(request)
                .then((response) => {
                    // Retornar del cache si existe, sino hacer fetch
                    return response || fetch(request)
                        .then((fetchResponse) => {
                            // Cachear el nuevo recurso
                            return caches.open(STATIC_CACHE)
                                .then((cache) => {
                                    cache.put(request, fetchResponse.clone());
                                    return fetchResponse;
                                });
                        })
                        .catch(() => {
                            // Fallback si no hay conexión y no está en cache
                            if (request.url.endsWith('.html')) {
                                return caches.match('./index.html');
                            }
                        });
                })
        );
    }
    
    // Estrategia Network First para imágenes
    else if (request.destination === 'image') {
        event.respondWith(
            fetch(request)
                .then((response) => {
                    // Si la red responde, cachear y retornar
                    const responseClone = response.clone();
                    caches.open(CACHE_NAME)
                        .then((cache) => {
                            cache.put(request, responseClone);
                        });
                    return response;
                })
                .catch(() => {
                    // Si falla la red, buscar en cache
                    return caches.match(request)
                        .then((response) => {
                            return response || new Response('Imagen no disponible', {
                                status: 404,
                                statusText: 'Not Found'
                            });
                        });
                })
        );
    }
});

// Background Sync para sincronizar fotos cuando haya conexión
self.addEventListener('sync', (event) => {
    if (event.tag === 'sync-photos') {
        console.log('Sincronizando fotos en background...');
        event.waitUntil(
            Promise.resolve().then(() => {
                if (Notification.permission === 'granted') {
                    self.registration.showNotification('Galería sincronizada', {
                        body: 'Tus fotos se han sincronizado correctamente',
                        icon: './style/logo.png'
                    });
                } else {
                    console.warn('🔕 No se mostrarán notificaciones: permiso no concedido.');
                }
            })
        );
    }
});


// Manejo de notificaciones push
self.addEventListener('push', (event) => {
    const options = {
        body: event.data?.text() || '¡Nueva actualización disponible!',
        icon: './style/logo.png',
        badge: './style/logo.png'
    };

    event.waitUntil(
        self.registration.showNotification('Photo Gallery', options)
    );
});

self.addEventListener('notificationclick', (event) => {
    event.notification.close();
    event.waitUntil(
        clients.openWindow('./')
    );
});