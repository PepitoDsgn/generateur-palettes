'use strict';

/* Service worker : garde une copie des fichiers pour que l'application fonctionne hors ligne. */

const CACHE = 'palettes';
const FICHIERS = ['./', 'index.html', 'style.css', 'script.js']
  .map((fichier) => new URL(fichier, self.location).href);

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FICHIERS)));
});

/** Réseau d'abord, pour toujours servir la dernière version ; la copie ne sert que hors ligne. */
async function repondre(requete, adresse) {
  const cache = await caches.open(CACHE);
  try {
    const reponse = await fetch(requete);
    if (reponse.ok) await cache.put(adresse, reponse.clone());
    return reponse;
  } catch (erreur) {
    const copie = await cache.match(adresse);
    if (copie) return copie;
    throw erreur;
  }
}

self.addEventListener('fetch', (e) => {
  const adresse = e.request.url.split(/[?#]/)[0];
  if (e.request.method === 'GET' && FICHIERS.includes(adresse)) {
    e.respondWith(repondre(e.request, adresse));
  }
});
