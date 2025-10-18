if ('Notification' in window && Notification.permission === 'default') {
    Notification.requestPermission().then(permission => {
        console.log('Permiso de notificaciones:', permission);
    });
}

class PhotoGallery {
    constructor() {
        this.photos = JSON.parse(localStorage.getItem('photos')) || [];
        this.init();
    }

    async init() {
        this.bindEvents();
        this.checkOnlineStatus();
        this.setupBroadcast();

        // Reconstruir fotos locales desde cache
        await this.rebuildLocalPhotos();

        this.loadGallery();
        this.updateStats();

        window.addEventListener('online', () => this.updateOnlineStatus(true));
        window.addEventListener('offline', () => this.updateOnlineStatus(false));

        if (navigator.onLine) {
            this.loadFromServer();
        }
    }

    async rebuildLocalPhotos() {
        const cache = await caches.open('photo-gallery-v1');
        const rebuiltPhotos = [];

        for (const photo of this.photos) {
            if (photo.url.startsWith('local-image-')) {
                try {
                    const response = await cache.match(photo.url);
                    if (response) {
                        const blob = await response.blob();
                        photo.src = URL.createObjectURL(blob);
                        rebuiltPhotos.push(photo);
                    } else {
                        console.warn('Imagen no encontrada en cache:', photo.url);
                        // Eliminar foto huérfana
                        this.photos = this.photos.filter(p => p.id !== photo.id);
                    }
                } catch (error) {
                    console.error('Error reconstruyendo foto local:', error);
                }
            } else {
                // 🔥 FIX: Asegurar que las URLs del servidor sean válidas
                if (photo.url && !photo.url.startsWith('http')) {
                    photo.url = `http://localhost:3000${photo.url}`;
                }
                rebuiltPhotos.push(photo);
            }
        }

        this.photos = rebuiltPhotos;
        this.savePhotos();
    }

    setupBroadcast() {
        this.channel = new BroadcastChannel('photo-sync');
        this.channel.onmessage = (e) => {
            if (e.data === 'update') {
                this.photos = JSON.parse(localStorage.getItem('photos')) || [];
                this.loadGallery();
                this.updateStats();
            }
        };
    }

    bindEvents() {
        document.getElementById('add-photo').addEventListener('click', () => {
            document.getElementById('photo-input').click();
        });

        document.getElementById('photo-input').addEventListener('change', (e) => this.handleFileUpload(e));

        document.getElementById('clear-cache').addEventListener('click', () => this.clearCache());
        document.getElementById('sync-photos').addEventListener('click', () => this.syncPhotos());
    }

    async handleFileUpload(event) {
        const file = event.target.files[0];
        if (!file) return;

        const photoId = Date.now();
        const photoUrl = `local-image-${photoId}`;

        try {
            // Guardar el blob en Cache
            const cache = await caches.open('photo-gallery-v1');
            await cache.put(photoUrl, new Response(file));

            const newPhoto = {
                id: photoId,
                title: file.name,
                date: new Date().toLocaleString(),
                url: photoUrl // clave de cache
            };

            this.photos.unshift(newPhoto);
            this.savePhotos();
            this.channel.postMessage('update');

            // Limpiar input
            event.target.value = '';

            this.loadGallery();
            this.updateStats();
            this.showNotification(`📸 ${file.name} agregada correctamente`);
        } catch (error) {
            console.error('Error subiendo archivo:', error);
            this.showNotification('❌ Error al subir la foto');
        }
    }

    loadGallery() {
        const gallery = document.getElementById('gallery-container');
        gallery.innerHTML = '';

        if (this.photos.length === 0) {
            gallery.innerHTML = '<p style="text-align:center;grid-column:1/-1;color:#666;">No hay fotos en la galería. ¡Agrega la primera!</p>';
            return;
        }

        this.photos.forEach(photo => {
            const card = this.createPhotoCard(photo);
            gallery.appendChild(card);
        });
    }

    createPhotoCard(photo) {
        const card = document.createElement('div');
        card.className = 'photo-card';

        const img = document.createElement('img');
        img.alt = photo.title;
        img.className = 'photo-img';
        img.loading = 'lazy';

        // 🔥 FIX: Mejor manejo de fuentes de imagen
        if (photo.src) {
            img.src = photo.src;
        } else if (photo.url.startsWith('local-image-')) {
            // Intentar cargar desde cache
            caches.open('photo-gallery-v1').then(cache => {
                cache.match(photo.url).then(response => {
                    if (response) {
                        response.blob().then(blob => {
                            img.src = URL.createObjectURL(blob);
                        });
                    } else {
                        img.alt = 'Imagen no disponible (cache)';
                        console.warn('Imagen no encontrada en cache:', photo.url);
                    }
                });
            });
        } else {
            // Imagen del servidor
            img.src = photo.url;
            img.onerror = () => {
                console.error('Error cargando imagen:', photo.url);
                img.alt = 'Error cargando imagen';
            };
        }

        card.appendChild(img);

        const info = document.createElement('div');
        info.className = 'photo-info';
        info.innerHTML = `
            <div class="photo-title"><strong>${photo.title}</strong></div>
            <div class="photo-date">${photo.date}</div>
            <button class="delete-btn" data-id="${photo.id}"><i class="fas fa-trash"></i> Eliminar</button>
        `;

        info.querySelector('.delete-btn').addEventListener('click', (e) => {
            e.stopPropagation();
            this.deletePhoto(photo.id);
        });

        card.appendChild(info);

        return card;
    }

    async deletePhoto(id) {
        const photo = this.photos.find(p => p.id === id);
        if (!photo) return;

        // Eliminar de array y localStorage
        this.photos = this.photos.filter(p => p.id !== id);
        this.savePhotos();
        this.channel.postMessage('update');

        // Eliminar de cache si es local
        if (photo.url.startsWith('local-image-')) {
            try {
                const cache = await caches.open('photo-gallery-v1');
                await cache.delete(photo.url);
                
                // Liberar URL del objeto
                if (photo.src) {
                    URL.revokeObjectURL(photo.src);
                }
            } catch (error) {
                console.error('Error eliminando del cache:', error);
            }
        }

        this.loadGallery();
        this.updateStats();
        this.showNotification('🗑️ Foto eliminada localmente');

        // Eliminar del servidor si está online y es del servidor
        if (navigator.onLine && !photo.url.startsWith('local-image-')) {
            try {
                const res = await fetch(`http://localhost:3000/photos/${id}`, { 
                    method: 'DELETE' 
                });
                if (res.ok) {
                    this.showNotification('✅ Foto eliminada del servidor');
                }
            } catch (err) {
                console.error('Error eliminando del servidor:', err);
            }
        }
    }

    savePhotos() {
        localStorage.setItem('photos', JSON.stringify(this.photos));
    }

    async updateStats() {
        const totalPhotos = this.photos.length;
        let cacheSizeKB = 0;

        if ('caches' in window) {
            try {
                const cache = await caches.open('photo-gallery-v1');
                const requests = await cache.keys();

                for (const request of requests) {
                    const response = await cache.match(request);
                    if (response) {
                        const blob = await response.blob();
                        cacheSizeKB += blob.size / 1024;
                    }
                }
            } catch (error) {
                console.error('Error calculando tamaño del cache:', error);
            }
        }

        document.getElementById('total-photos').textContent = totalPhotos;
        document.getElementById('cache-size').textContent = `${Math.round(cacheSizeKB)}KB`;
    }

    updateOnlineStatus(online) {
        const status = document.getElementById('online-status');
        const icon = document.getElementById('wifi-icon');
        
        status.textContent = online ? 'Online' : 'Offline';
        status.className = online ? '' : 'offline';
        icon.className = online ? 'fas fa-wifi' : 'fas fa-wifi-slash';
    }

    checkOnlineStatus() {
        this.updateOnlineStatus(navigator.onLine);
    }

    async clearCache() {
        if ('caches' in window) {
            try {
                await caches.delete('photo-gallery-v1');
                await caches.delete('static-v1');
                
                // Recargar la página para reconstruir el cache
                this.showNotification('🧹 Cache limpiado correctamente');
                setTimeout(() => location.reload(), 1000);
            } catch (err) {
                console.error('Error al limpiar cache:', err);
                this.showNotification('❌ Error al limpiar cache');
            }
        }
    }

    async syncPhotos() {
        const localPhotos = this.photos.filter(photo => photo.url.startsWith('local-image-'));

        if (localPhotos.length === 0) {
            this.showNotification('⚠️ No hay fotos locales para sincronizar');
            return;
        }

        if (!navigator.onLine) {
            this.showNotification('❌ No hay conexión para sincronizar');
            return;
        }

        try {
            let syncedCount = 0;
            
            for (const photo of localPhotos) {
                // Obtener el blob de Cache
                const cache = await caches.open('photo-gallery-v1');
                const response = await cache.match(photo.url);
                if (!response) continue;

                const blob = await response.blob();
                const formData = new FormData();
                formData.append('title', photo.title);
                formData.append('file', blob, photo.title);

                const res = await fetch('http://localhost:3000/photos', {
                    method: 'POST',
                    body: formData
                });

                if (res.ok) {
                    syncedCount++;
                    
                    // Actualizar la foto local con la URL del servidor
                    const serverPhoto = await res.json();
                    const index = this.photos.findIndex(p => p.id === photo.id);
                    if (index !== -1) {
                        this.photos[index] = {
                            id: serverPhoto.id,
                            title: photo.title,
                            date: new Date().toLocaleString(),
                            url: serverPhoto.image_url
                        };
                    }
                }
            }

            this.savePhotos();
            this.loadGallery();
            this.updateStats();
            
            this.showNotification(`✅ ${syncedCount} fotos sincronizadas con el servidor`);
            
        } catch (error) {
            console.error('❌ Error al sincronizar:', error);
            this.showNotification('❌ Error al conectar con el servidor');
        }
    }

    showNotification(message) {
        // Remover notificaciones existentes
        const existingNotifications = document.querySelectorAll('.notification');
        existingNotifications.forEach(notification => notification.remove());

        const note = document.createElement('div');
        note.className = 'notification';
        note.textContent = message;
        
        // Estilos básicos para la notificación
        note.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: #4242a3;
            color: white;
            padding: 12px 20px;
            border-radius: 5px;
            z-index: 1000;
            animation: slideIn 0.3s ease;
        `;
        
        document.body.appendChild(note);
        
        setTimeout(() => {
            note.style.animation = 'slideOut 0.3s ease';
            setTimeout(() => note.remove(), 300);
        }, 3000);
    }

    async loadFromServer() {
        try {
            console.log('🔄 Cargando fotos desde el servidor...');
            const res = await fetch('http://localhost:3000/photos');
            
            if (!res.ok) {
                throw new Error(`Error HTTP: ${res.status}`);
            }
            
            const serverPhotos = await res.json();
            console.log('📸 Fotos recibidas del servidor:', serverPhotos);

            // Mantener fotos locales que no están en el servidor
            const localPhotos = this.photos.filter(p => p.url.startsWith('local-image-'));
            
            // Convertir fotos del servidor al formato local
            const convertedServerPhotos = serverPhotos.map(photo => ({
                id: photo.id,
                title: photo.title,
                date: new Date(photo.date_uploaded).toLocaleString(),
                url: photo.image_url
            }));

            // Combinar: servidor primero, luego locales
            this.photos = [...convertedServerPhotos, ...localPhotos];
            this.savePhotos();

            this.loadGallery();
            this.updateStats();
            
            if (serverPhotos.length > 0) {
                this.showNotification(`📥 ${serverPhotos.length} fotos cargadas desde el servidor`);
            }

        } catch (err) {
            console.error('❌ Error al obtener fotos del servidor:', err);
            
            // Si hay error, mantener las fotos locales existentes
            this.loadGallery();
            this.updateStats();
        }
    }
}

document.addEventListener('DOMContentLoaded', () => new PhotoGallery());