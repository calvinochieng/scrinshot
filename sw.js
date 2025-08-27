const CACHE_NAME = 'skriinshot-v1.0';
const urlsToCache = [
  '/',
  '/styles.css',
  '/script.js',
  '/manifest.json'
];

// Install service worker
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(urlsToCache))
  );
});

// Fetch from cache or network
self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request)
      .then((response) => {
        return response || fetch(event.request);
      })
  );
});

// Activate and clean up old caches
self.addEventListener('activate', (event) => {
  const cacheWhitelist = [CACHE_NAME];
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheWhitelist.indexOf(cacheName) === -1) {
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
});

// Color Controls - FIXED VERSION
document.querySelectorAll('.color-option').forEach(el => {
    el.addEventListener('click', () => {
      document.querySelectorAll('.color-option').forEach(b => b.classList.remove('selected'));
      document.querySelectorAll('.img-bg-option').forEach(b => b.classList.remove('selected'));
      document.querySelectorAll('.gradient-option').forEach(b => b.classList.remove('selected'));
      
      el.classList.add('selected');
      
      // Clear all background styles first
      scene.style.background = '';
      scene.style.backgroundImage = '';
      scene.style.backgroundColor = '';
      
      // Apply the color
      const color = el.dataset.color;
      scene.style.backgroundColor = color;
    });
  });
  
  // Image Background Controls - FIXED VERSION
  document.querySelectorAll('.img-bg-option').forEach(el => {
    el.addEventListener('click', () => {
      document.querySelectorAll('.color-option').forEach(b => b.classList.remove('selected'));
      document.querySelectorAll('.img-bg-option').forEach(b => b.classList.remove('selected'));
      document.querySelectorAll('.gradient-option').forEach(b => b.classList.remove('selected'));
      
      el.classList.add('selected');
      
      // Clear all background styles first
      scene.style.background = '';
      scene.style.backgroundImage = '';
      scene.style.backgroundColor = '';
      
      // Apply the image
      const bgUrl = el.dataset.bgUrl.trim();
      scene.style.backgroundImage = `url(${bgUrl})`;
      scene.style.backgroundSize = 'cover';
      scene.style.backgroundPosition = 'center';
    });
  });
  
  // Gradient Controls - FIXED VERSION
  document.querySelectorAll('.gradient-option').forEach(el => {
    el.addEventListener('click', () => {
      document.querySelectorAll('.color-option').forEach(b => b.classList.remove('selected'));
      document.querySelectorAll('.img-bg-option').forEach(b => b.classList.remove('selected'));
      document.querySelectorAll('.gradient-option').forEach(b => b.classList.remove('selected'));
      
      el.classList.add('selected');
      
      // Clear all background styles first
      scene.style.background = '';
      scene.style.backgroundImage = '';
      scene.style.backgroundColor = '';
      
      // Apply the gradient
      const gradient = createGradient(el.dataset.gradient);
      scene.style.background = gradient;
    });
  });
  
  function createGradient(type) {
    switch (type) {
      case "purple-blue":
        return "linear-gradient(135deg, #9b59b6, #3498db)";
      case "pink-purple":
        return "linear-gradient(135deg, #e91e63, #9c27b0)";
      case "orange-yellow":
        return "linear-gradient(135deg, #ff9800, #ffeb3b)";
      case "blue-teal":
        return "linear-gradient(135deg, #2196F3, #009688)";
      default:
        return "linear-gradient(135deg, #667eea, #764ba2)";
    }
  }

