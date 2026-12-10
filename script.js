'use strict';

/* ==========================================================
   Constantes et état
   ========================================================== */

const NB_COULEURS = 5;
const CLE_FAVORIS = 'palettes-favorites';
const DUREE_TOAST = 1800;

const mouvementReduit = matchMedia('(prefers-reduced-motion: reduce)');

// Une entrée par colonne : couleur HSL et état du verrou
const palette = Array.from({ length: NB_COULEURS }, () => ({ couleur: null, verrouillee: false }));

/* ==========================================================
   Éléments de la page
   ========================================================== */

const conteneur = document.getElementById('palette');
const modele = document.getElementById('modele-couleur');
const choixHarmonie = document.getElementById('harmonie');
const fenetreFavoris = document.getElementById('favoris');
const listeFavoris = document.getElementById('favoris-liste');
const messageVide = document.getElementById('favoris-vide');
const toast = document.getElementById('toast');

/* ==========================================================
   Outils de couleur
   ========================================================== */

/** Entier aléatoire entre min et max (inclus). */
function aleatoire(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/** Ramène une teinte dans l'intervalle 0–359. */
function normaliserTeinte(h) {
  return ((h % 360) + 360) % 360;
}

/** Convertit une couleur HSL ({ h, s, l }) en code HEX « #RRGGBB ». */
function hslVersHex({ h, s, l }) {
  const sat = s / 100;
  const lum = l / 100;
  const a = sat * Math.min(lum, 1 - lum);
  const canal = (n) => {
    const k = (n + h / 30) % 12;
    const valeur = lum - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(valeur * 255).toString(16).padStart(2, '0');
  };
  return `#${canal(0)}${canal(8)}${canal(4)}`.toUpperCase();
}

/** Luminance relative d'un code HEX, selon la formule WCAG. */
function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Texte noir ou blanc : celui qui contraste le mieux avec le fond. */
function couleurTexte(hex) {
  // 0.179 = seuil où le contraste avec #000 et avec #FFF est identique (toujours >= 4.5)
  return luminance(hex) > 0.179 ? '#000000' : '#FFFFFF';
}

/** Codes HEX d'une liste de couleurs HSL. */
function codesHex(couleurs) {
  return couleurs.map(hslVersHex);
}

/* ==========================================================
   Génération des palettes
   ========================================================== */

/** Couleur à saturation et luminosité modérées, pour éviter les teintes criardes. */
function couleurDouce(h, l = aleatoire(35, 75)) {
  return { h: normaliserTeinte(h), s: aleatoire(40, 75), l };
}

// Chaque mode reçoit la teinte de base et la position (0 à 4) de la couleur
const HARMONIES = {
  aleatoire: () => couleurDouce(aleatoire(0, 359)),
  analogue: (base, i) => couleurDouce(base + (i - 2) * 25),
  complementaire: (base, i) => couleurDouce(i % 2 ? base + 180 : base),
  monochrome: (base, i) => ({ h: base, s: aleatoire(35, 60), l: 18 + i * 15 + aleatoire(0, 4) }),
};

/** Teinte de référence : celle de la première couleur verrouillée, sinon au hasard. */
function teinteDeBase() {
  const verrouillee = palette.find((entree) => entree.verrouillee);
  return verrouillee ? verrouillee.couleur.h : aleatoire(0, 359);
}

/** Remplace toutes les couleurs non verrouillées. */
function genererPalette() {
  const creerCouleur = HARMONIES[choixHarmonie.value];
  const base = teinteDeBase();
  palette.forEach((entree, i) => {
    if (!entree.verrouillee) entree.couleur = creerCouleur(base, i);
  });
  afficherPalette();
  animerGeneration();
}

/* ==========================================================
   Affichage de la palette
   ========================================================== */

/** Crée une colonne à partir du modèle HTML et branche ses boutons. */
function creerColonne(index) {
  const colonne = modele.content.firstElementChild.cloneNode(true);
  colonne.querySelector('.couleur__hex').addEventListener('click', () => copierCouleur(index));
  colonne.querySelector('.couleur__verrou').addEventListener('click', () => basculerVerrou(index));
  colonne.style.setProperty('--i', index); // décale les animations d'une colonne à l'autre
  conteneur.append(colonne);
  return colonne;
}

const colonnes = palette.map((_, index) => creerColonne(index));

/** Met à jour une colonne : fond, texte lisible, code HEX et verrou. */
function afficherColonne(index) {
  const { couleur, verrouillee } = palette[index];
  const hex = hslVersHex(couleur);
  const colonne = colonnes[index];
  const boutonHex = colonne.querySelector('.couleur__hex');
  const boutonVerrou = colonne.querySelector('.couleur__verrou');

  // Les couleurs sont aussi reprises par le logo et le halo du bouton « Générer »
  document.documentElement.style.setProperty(`--c${index + 1}`, hex);
  colonne.style.backgroundColor = hex;
  colonne.style.color = couleurTexte(hex);
  colonne.setAttribute('aria-label', `Couleur ${index + 1} : ${hex}`);

  boutonHex.textContent = hex;
  boutonHex.setAttribute('aria-label', `Copier la couleur ${hex}`);

  boutonVerrou.setAttribute('aria-pressed', String(verrouillee));
  boutonVerrou.setAttribute('aria-label', `Verrouiller la couleur ${hex}`);
}

function afficherPalette() {
  palette.forEach((_, index) => afficherColonne(index));
}

/** Les nouveaux codes arrivent en cascade ; les cadenas fermés tremblent pour dire « je reste ». */
function animerGeneration() {
  if (mouvementReduit.matches) return;
  colonnes.forEach((colonne, i) => {
    if (palette[i].verrouillee) {
      colonne.querySelector('svg').animate(
        { rotate: ['0deg', '-14deg', '12deg', '-6deg', '0deg'] },
        { duration: 400 },
      );
      return;
    }
    colonne.querySelector('.couleur__hex').animate(
      { opacity: [0, 1], translate: ['0 24px', '0 0'] },
      { duration: 450, delay: i * 60, easing: 'cubic-bezier(0.2, 0.9, 0.3, 1.2)', fill: 'backwards' },
    );
  });
}

/* ==========================================================
   Actions sur une couleur
   ========================================================== */

/** Copie le code HEX dans le presse-papiers et confirme par un message. */
async function copierCouleur(index) {
  const hex = hslVersHex(palette[index].couleur);
  try {
    await navigator.clipboard.writeText(hex);
    afficherToast(`${hex} copié !`);
  } catch {
    afficherToast('Copie impossible dans ce navigateur');
  }
}

function basculerVerrou(index) {
  palette[index].verrouillee = !palette[index].verrouillee;
  afficherColonne(index);
}

/* ==========================================================
   Message de confirmation
   ========================================================== */

let minuterieToast;

function afficherToast(message) {
  toast.textContent = message;
  toast.classList.add('visible');
  clearTimeout(minuterieToast);
  minuterieToast = setTimeout(() => toast.classList.remove('visible'), DUREE_TOAST);
}

/* ==========================================================
   Favoris (localStorage)
   ========================================================== */

/** Vérifie qu'une palette lue depuis le stockage est bien formée. */
function estPaletteValide(couleurs) {
  return Array.isArray(couleurs)
    && couleurs.length === NB_COULEURS
    && couleurs.every((c) => [c?.h, c?.s, c?.l].every(Number.isFinite));
}

function lireFavoris() {
  try {
    const favoris = JSON.parse(localStorage.getItem(CLE_FAVORIS));
    return Array.isArray(favoris) ? favoris.filter(estPaletteValide) : [];
  } catch {
    return [];
  }
}

/** Enregistre les favoris ; renvoie false si le stockage est indisponible. */
function ecrireFavoris(favoris) {
  try {
    localStorage.setItem(CLE_FAVORIS, JSON.stringify(favoris));
    return true;
  } catch {
    return false;
  }
}

function sauvegarderPalette() {
  const couleurs = palette.map((entree) => ({ ...entree.couleur }));
  const signature = codesHex(couleurs).join();
  const favoris = lireFavoris();

  if (favoris.some((f) => codesHex(f).join() === signature)) {
    afficherToast('Cette palette est déjà dans les favoris');
    return;
  }
  favoris.unshift(couleurs);
  afficherToast(ecrireFavoris(favoris) ? 'Palette sauvegardée' : 'Sauvegarde impossible');
}

/** Crée l'élément de liste d'un favori : aperçu cliquable + bouton supprimer. */
function creerFavori(couleurs, index) {
  const codes = codesHex(couleurs).join(', ');
  const item = document.createElement('li');
  item.className = 'favori';

  const apercu = document.createElement('button');
  apercu.type = 'button';
  apercu.className = 'favori__apercu';
  apercu.setAttribute('aria-label', `Charger la palette ${codes}`);
  codesHex(couleurs).forEach((hex) => {
    const bande = document.createElement('span');
    bande.style.backgroundColor = hex;
    apercu.append(bande);
  });
  apercu.addEventListener('click', () => chargerFavori(couleurs));

  const supprimer = document.createElement('button');
  supprimer.type = 'button';
  supprimer.className = 'btn-icone';
  supprimer.innerHTML = '&times;';
  supprimer.setAttribute('aria-label', `Supprimer la palette ${codes}`);
  supprimer.addEventListener('click', () => supprimerFavori(index));

  item.append(apercu, supprimer);
  return item;
}

function afficherFavoris() {
  const favoris = lireFavoris();
  listeFavoris.replaceChildren(...favoris.map(creerFavori));
  messageVide.hidden = favoris.length > 0;
}

function chargerFavori(couleurs) {
  palette.forEach((entree, i) => {
    entree.couleur = { ...couleurs[i] };
    entree.verrouillee = false;
  });
  afficherPalette();
  fenetreFavoris.close();
  afficherToast('Palette chargée');
}

function supprimerFavori(index) {
  const favoris = lireFavoris();
  favoris.splice(index, 1);
  ecrireFavoris(favoris);
  afficherFavoris();
  // Le bouton cliqué a disparu : on replace le focus dans la fenêtre
  document.getElementById('btn-fermer').focus();
}

function ouvrirFavoris() {
  afficherFavoris();
  fenetreFavoris.showModal();
}

/* ==========================================================
   Événements
   ========================================================== */

document.getElementById('btn-generer').addEventListener('click', genererPalette);
document.getElementById('btn-sauver').addEventListener('click', sauvegarderPalette);
document.getElementById('btn-favoris').addEventListener('click', ouvrirFavoris);
document.getElementById('btn-fermer').addEventListener('click', () => fenetreFavoris.close());

// Menu ouvert à la souris : on retire le focus après le choix, pour que l'espace ne le rouvre pas
let menuALaSouris = false;
choixHarmonie.addEventListener('pointerdown', () => { menuALaSouris = true; });
choixHarmonie.addEventListener('keydown', () => { menuALaSouris = false; });
choixHarmonie.addEventListener('change', () => {
  genererPalette();
  if (menuALaSouris) choixHarmonie.blur();
});

// Clic sur le fond assombri : ferme la fenêtre des favoris
fenetreFavoris.addEventListener('click', (e) => {
  if (e.target === fenetreFavoris) fenetreFavoris.close();
});

// Barre d'espace : nouvelle palette, sauf si un contrôle a le focus (l'espace l'active déjà)
document.addEventListener('keydown', (e) => {
  if (e.code !== 'Space' || e.repeat || fenetreFavoris.open) return;
  if (e.target.closest('button, select, input, textarea')) return;
  e.preventDefault();
  genererPalette();
});

// Après un clic souris, on retire le focus du bouton pour que l'espace régénère la palette.
// Au clavier (e.detail === 0), le focus est conservé.
// Phase de capture : le focus part avant que l'action ne modifie le bouton ou n'ouvre les favoris.
document.addEventListener('click', (e) => {
  const bouton = e.target.closest('button');
  if (bouton && e.detail > 0 && !bouton.closest('dialog')) bouton.blur();
}, true);

/* ==========================================================
   Démarrage
   ========================================================== */

genererPalette();
