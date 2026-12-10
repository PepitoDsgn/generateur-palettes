'use strict';

/* ==========================================================
   Constantes et état
   ========================================================== */

const NB_COULEURS = 5;
const CLE_FAVORIS = 'palettes-favorites';
const CLE_THEME = 'palettes-theme';
const DUREE_TOAST = 1800;

const mouvementReduit = matchMedia('(prefers-reduced-motion: reduce)');

// Une entrée par colonne : couleur HSL, état du verrou et élément affiché
const palette = Array.from({ length: NB_COULEURS }, () => ({ couleur: null, verrouillee: false }));

// Palettes précédentes, de la plus ancienne à la plus récente
const historique = [];

/* ==========================================================
   Éléments de la page
   ========================================================== */

const conteneur = document.getElementById('palette');
const modele = document.getElementById('modele-couleur');
const choixHarmonie = document.getElementById('harmonie');
const fenetreFavoris = document.getElementById('favoris');
const listeFavoris = document.getElementById('favoris-liste');
const boutonVerrous = document.getElementById('btn-verrous');
const fenetreExport = document.getElementById('export');
const fenetreVerification = document.getElementById('verification');
const texteContraste = document.getElementById('contraste-texte');
const fondContraste = document.getElementById('contraste-fond');
const fichierImage = document.getElementById('fichier-image');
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

/** Composantes [r, g, b] (0 à 255) d'un code HEX. */
function hexVersRgb(hex) {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
}

/** Convertit un code HEX en HSL, sans arrondir pour retrouver exactement le même HEX. */
function hexVersHsl(hex) {
  const [r, g, b] = hexVersRgb(hex).map((c) => c / 255);
  const max = Math.max(r, g, b);
  const ecart = max - Math.min(r, g, b);
  const l = max - ecart / 2;
  if (ecart === 0) return { h: 0, s: 0, l: l * 100 };

  let h = 4 + (r - g) / ecart;
  if (max === r) h = (g - b) / ecart;
  else if (max === g) h = 2 + (b - r) / ecart;
  return { h: normaliserTeinte(h * 60), s: (ecart / (1 - Math.abs(2 * l - 1))) * 100, l: l * 100 };
}

/** Les trois écritures CSS d'une couleur. */
function formatsCouleur(couleur) {
  const hex = hslVersHex(couleur);
  const [h, s, l] = [couleur.h, couleur.s, couleur.l].map(Math.round);
  return { hex, rgb: `rgb(${hexVersRgb(hex).join(', ')})`, hsl: `hsl(${h}, ${s}%, ${l}%)` };
}

/** Luminance relative d'un code HEX, selon la formule WCAG. */
function luminance(hex) {
  const [r, g, b] = hexVersRgb(hex).map((valeur) => {
    const c = valeur / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Rapport de contraste WCAG entre deux codes HEX, de 1 à 21. */
function contraste(hexA, hexB) {
  const [sombre, clair] = [luminance(hexA), luminance(hexB)].sort((a, b) => a - b);
  return (clair + 0.05) / (sombre + 0.05);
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
  triadique: (base, i) => couleurDouce(base + (i % 3) * 120),
  tetradique: (base, i) => couleurDouce(base + (i % 4) * 90),
  monochrome: (base, i) => ({ h: base, s: aleatoire(35, 60), l: 18 + i * 15 + aleatoire(0, 4) }),
};

/** Teinte de référence : celle de la première couleur verrouillée, sinon au hasard. */
function teinteDeBase() {
  const verrouillee = palette.find((entree) => entree.verrouillee);
  return verrouillee ? verrouillee.couleur.h : aleatoire(0, 359);
}

/** Remplace toutes les couleurs non verrouillées. */
function genererPalette() {
  if (toutEstVerrouille()) {
    animerGeneration(); // les cadenas tremblent
    afficherToast('Toutes les couleurs sont verrouillées');
    return;
  }
  memoriserPalette();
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

/** Crée la colonne d'une entrée à partir du modèle HTML et branche ses boutons. */
function creerColonne(entree) {
  const colonne = modele.content.firstElementChild.cloneNode(true);
  colonne.querySelectorAll('.couleur__codes button').forEach((bouton) => {
    bouton.addEventListener('click', () => copierTexte(bouton.textContent, `${bouton.textContent} copié !`));
  });
  colonne.querySelector('.couleur__verrou').addEventListener('click', () => basculerVerrou(entree));
  activerDeplacement(colonne.querySelector('.couleur__poignee'), entree);
  entree.colonne = colonne;
  conteneur.append(colonne);
}

/** Met à jour une colonne : fond, texte lisible, codes et verrou. */
function afficherColonne(entree) {
  const { couleur, verrouillee, colonne } = entree;
  const index = palette.indexOf(entree);
  const formats = formatsCouleur(couleur);
  const { hex } = formats;

  // Les couleurs sont aussi reprises par le logo et le halo du bouton « Générer »
  document.documentElement.style.setProperty(`--c${index + 1}`, hex);
  colonne.style.setProperty('--i', index); // décale les transitions d'une colonne à l'autre
  colonne.style.backgroundColor = hex;
  colonne.style.color = couleurTexte(hex);
  colonne.setAttribute('aria-label', `Couleur ${index + 1} : ${hex}`);

  Object.entries(formats).forEach(([format, texte]) => {
    const bouton = colonne.querySelector(`.couleur__${format}`);
    bouton.textContent = texte;
    bouton.setAttribute('aria-label', `Copier ${texte}`);
  });

  const boutonVerrou = colonne.querySelector('.couleur__verrou');
  boutonVerrou.setAttribute('aria-pressed', String(verrouillee));
  boutonVerrou.setAttribute('aria-label', `Verrouiller la couleur ${hex}`);
  colonne.querySelector('.couleur__poignee')
    .setAttribute('aria-label', `Déplacer la couleur ${hex} avec les flèches du clavier`);
  afficherVerrouGlobal();
}

/** Le bouton de la barre annonce ce que fera le prochain clic. */
function afficherVerrouGlobal() {
  const libelle = toutEstVerrouille() ? 'Tout déverrouiller' : 'Tout verrouiller';
  boutonVerrous.classList.toggle('ferme', toutEstVerrouille());
  boutonVerrous.title = libelle;
  boutonVerrous.setAttribute('aria-label', libelle);
}

function afficherPalette() {
  palette.forEach(afficherColonne);
  ecrireAdresse();
}

/** Bandes de couleur qui donnent l'aperçu d'une palette. */
function creerBandes(codes) {
  return codes.map((hex) => {
    const bande = document.createElement('span');
    bande.style.backgroundColor = hex;
    return bande;
  });
}

/** Arrivée des colonnes depuis le bas, à l'ouverture de la page. */
function animerArrivee() {
  if (mouvementReduit.matches) return;
  palette.forEach(({ colonne }, i) => colonne.animate(
    { translate: ['0 100%', '0 0'] },
    { duration: 700, delay: i * 70, easing: 'cubic-bezier(0.2, 0.9, 0.3, 1)', fill: 'backwards' },
  ));
}

/** Les nouveaux codes arrivent en cascade ; les cadenas fermés tremblent pour dire « je reste ». */
function animerGeneration() {
  if (mouvementReduit.matches) return;
  palette.forEach(({ colonne, verrouillee }, i) => {
    if (verrouillee) {
      colonne.querySelector('.couleur__verrou svg').animate(
        { rotate: ['0deg', '-14deg', '12deg', '-6deg', '0deg'] },
        { duration: 400 },
      );
      return;
    }
    colonne.querySelector('.couleur__codes').animate(
      { opacity: [0, 1], translate: ['0 24px', '0 0'] },
      { duration: 450, delay: i * 60, easing: 'cubic-bezier(0.2, 0.9, 0.3, 1.2)', fill: 'backwards' },
    );
  });
}

/* ==========================================================
   Actions sur une couleur
   ========================================================== */

/** Copie un texte dans le presse-papiers et confirme par un message. */
async function copierTexte(texte, confirmation) {
  try {
    await navigator.clipboard.writeText(texte);
    afficherToast(confirmation);
  } catch {
    afficherToast('Copie impossible dans ce navigateur');
  }
}

function basculerVerrou(entree) {
  entree.verrouillee = !entree.verrouillee;
  afficherColonne(entree);
}

function toutEstVerrouille() {
  return palette.every((entree) => entree.verrouillee);
}

/** Verrouille toutes les couleurs, ou les libère toutes si elles sont déjà verrouillées. */
function basculerTousLesVerrous() {
  const verrouiller = !toutEstVerrouille();
  palette.forEach((entree) => { entree.verrouillee = verrouiller; });
  afficherPalette();
  afficherToast(verrouiller ? 'Tout est verrouillé' : 'Tout est déverrouillé');
}

/* ==========================================================
   Déplacement des couleurs
   ========================================================== */

/** Sur mobile, les couleurs sont empilées : on déplace de haut en bas. */
function estEmpilee() {
  return getComputedStyle(conteneur).flexDirection === 'column';
}

/** Échange une couleur avec sa voisine (sens : -1 ou 1). Renvoie false au bord de la palette. */
function decalerCouleur(entree, sens) {
  const index = palette.indexOf(entree);
  const voisine = palette[index + sens];
  if (!voisine) return false;

  const avant = [entree, voisine].map(({ colonne }) => colonne.getBoundingClientRect());
  [palette[index], palette[index + sens]] = [voisine, entree];
  // On bouge la voisine, pas la colonne saisie : elle perdrait le focus et le glissement
  if (sens > 0) entree.colonne.before(voisine.colonne);
  else entree.colonne.after(voisine.colonne);
  afficherPalette();
  [entree, voisine].forEach(({ colonne }, i) => glisserDepuis(colonne, avant[i]));
  return true;
}

/** Anime une colonne de son ancienne position vers la nouvelle. */
function glisserDepuis(colonne, avant) {
  if (mouvementReduit.matches) return;
  const apres = colonne.getBoundingClientRect();
  colonne.animate(
    { translate: [`${avant.left - apres.left}px ${avant.top - apres.top}px`, '0 0'] },
    { duration: 300, easing: 'ease-out' },
  );
}

/** Déplace la couleur saisie jusqu'à ce que sa colonne soit sous le pointeur. */
function suivrePointeur(entree, e) {
  // Positions « offset » : elles ignorent les animations en cours
  const { colonne } = entree;
  const [position, debut, taille] = estEmpilee()
    ? [e.pageY, 'offsetTop', 'offsetHeight']
    : [e.pageX, 'offsetLeft', 'offsetWidth'];
  while (position < colonne[debut] && decalerCouleur(entree, -1));
  while (position > colonne[debut] + colonne[taille] && decalerCouleur(entree, 1));
}

/** Branche la poignée : glisser à la souris ou au doigt, flèches au clavier. */
function activerDeplacement(poignee, entree) {
  poignee.addEventListener('pointerdown', (e) => {
    poignee.setPointerCapture(e.pointerId);
    entree.colonne.classList.add('saisie');
  });
  poignee.addEventListener('pointermove', (e) => {
    if (poignee.hasPointerCapture(e.pointerId)) suivrePointeur(entree, e);
  });
  poignee.addEventListener('lostpointercapture', () => entree.colonne.classList.remove('saisie'));
  poignee.addEventListener('keydown', (e) => {
    const sens = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
    if (!sens) return;
    e.preventDefault();
    decalerCouleur(entree, sens);
    afficherToast(`Position ${palette.indexOf(entree) + 1} sur ${NB_COULEURS}`);
  });
}

/* ==========================================================
   Historique
   ========================================================== */

/** Garde la palette affichée avant qu'elle ne soit remplacée. */
function memoriserPalette() {
  if (!palette[0].couleur) return; // rien d'affiché au démarrage
  historique.push(palette.map(({ couleur, verrouillee }) => ({ couleur, verrouillee })));
}

function annuler() {
  const precedente = historique.pop();
  if (!precedente) {
    afficherToast('Rien à annuler');
    return;
  }
  palette.forEach((entree, i) => Object.assign(entree, precedente[i]));
  afficherPalette();
}

/** Remplace toute la palette (favori ou lien partagé) et libère les verrous. */
function chargerCouleurs(couleurs) {
  memoriserPalette();
  palette.forEach((entree, i) => {
    entree.couleur = { ...couleurs[i] };
    entree.verrouillee = false;
  });
  afficherPalette();
}

/* ==========================================================
   Partage par l'adresse : #RRGGBB-RRGGBB-…
   ========================================================== */

/** Garde l'adresse à jour, sans ajouter d'étape au bouton « Précédent » du navigateur. */
function ecrireAdresse() {
  const codes = codesHex(palette.map((entree) => entree.couleur));
  history.replaceState(null, '', `#${codes.map((hex) => hex.slice(1)).join('-')}`);
}

/** Couleurs lues dans l'adresse, ou null si elle ne contient pas une palette valide. */
function lireAdresse() {
  const codes = location.hash.slice(1).split('-');
  const valide = codes.length === NB_COULEURS && codes.every((code) => /^[0-9a-f]{6}$/i.test(code));
  return valide ? codes.map((code) => hexVersHsl(`#${code}`)) : null;
}

/* ==========================================================
   Export
   ========================================================== */

/** Dessine la palette : cinq bandes avec leur code HEX. */
function creerImage(codes) {
  const canvas = document.createElement('canvas');
  canvas.width = 1500;
  canvas.height = 600;
  const ctx = canvas.getContext('2d');
  const largeur = canvas.width / codes.length;
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.textAlign = 'center';
  codes.forEach((hex, i) => {
    ctx.fillStyle = hex;
    ctx.fillRect(i * largeur, 0, largeur, canvas.height);
    ctx.fillStyle = couleurTexte(hex);
    ctx.fillText(hex, (i + 0.5) * largeur, canvas.height - 60);
  });
  return new Promise((resolve) => { canvas.toBlob(resolve, 'image/png'); });
}

// Chaque format reçoit les couleurs ({ hex, rgb, hsl }) et renvoie le contenu du fichier
const EXPORTS = {
  png: (couleurs) => creerImage(couleurs.map(({ hex }) => hex)),
  css: (couleurs) => `:root {\n${couleurs.map(({ hex }, i) => `  --couleur-${i + 1}: ${hex};`).join('\n')}\n}\n`,
  json: (couleurs) => `${JSON.stringify(couleurs, null, 2)}\n`,
};

async function exporterPalette(format) {
  const contenu = await EXPORTS[format](palette.map((entree) => formatsCouleur(entree.couleur)));
  const lien = document.createElement('a');
  lien.href = URL.createObjectURL(new Blob([contenu]));
  lien.download = `palette.${format}`;
  lien.click();
  setTimeout(() => URL.revokeObjectURL(lien.href), 1000); // laisse le téléchargement démarrer
  fenetreExport.close();
  afficherToast(`palette.${format} exporté`);
}

/* ==========================================================
   Vérification : contraste et daltonisme
   ========================================================== */

/** Niveau WCAG atteint, selon les seuils AA et AAA donnés. */
function niveauWcag(rapport, seuilAA, seuilAAA) {
  if (rapport >= seuilAAA) return 'AAA ✓';
  return rapport >= seuilAA ? 'AA ✓' : 'insuffisant ✗';
}

function afficherContraste() {
  const apercu = document.getElementById('contraste-apercu');
  apercu.style.color = texteContraste.value;
  apercu.style.backgroundColor = fondContraste.value;

  const rapport = contraste(texteContraste.value, fondContraste.value);
  // Arrondi vers le bas : 4,499 ne doit pas s'afficher « 4,5 » et sembler suffisant
  const affiche = (Math.floor(rapport * 100) / 100).toLocaleString('fr-FR');
  document.getElementById('contraste-resultat').textContent = `${affiche} : 1 — texte courant : `
    + `${niveauWcag(rapport, 4.5, 7)}, grand texte : ${niveauWcag(rapport, 3, 4.5)}`;
}

function ouvrirVerification() {
  const codes = codesHex(palette.map((entree) => entree.couleur));
  [texteContraste, fondContraste].forEach((choix) => {
    choix.replaceChildren(...codes.map((hex, i) => new Option(`${i + 1} – ${hex}`, hex)));
  });
  fondContraste.selectedIndex = NB_COULEURS - 1;
  afficherContraste();
  fenetreVerification.querySelectorAll('.bandes').forEach((bandes) => {
    bandes.replaceChildren(...creerBandes(codes));
  });
  fenetreVerification.showModal();
}

/* ==========================================================
   Palette extraite d'une image
   ========================================================== */

/** Pixels [r, g, b, a, r, g…] de l'image, réduite à 100 px pour aller vite. */
async function lirePixels(fichier) {
  const image = await createImageBitmap(fichier);
  const echelle = Math.min(1, 100 / Math.max(image.width, image.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.width * echelle));
  canvas.height = Math.max(1, Math.round(image.height * echelle));
  const ctx = canvas.getContext('2d');
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  return ctx.getImageData(0, 0, canvas.width, canvas.height).data;
}

/** Regroupe les pixels de teintes proches. Renvoie la couleur moyenne et la taille de chaque groupe. */
function regrouperPixels(pixels) {
  const groupes = new Map();
  for (let i = 0; i < pixels.length; i += 4) {
    const [r, g, b, opacite] = pixels.subarray(i, i + 4);
    if (opacite < 128) continue;
    const cle = [r, g, b].map((c) => c >> 4).join(); // 16 niveaux par composante
    const groupe = groupes.get(cle) ?? { somme: [0, 0, 0], nombre: 0 };
    [r, g, b].forEach((c, canal) => { groupe.somme[canal] += c; });
    groupe.nombre += 1;
    groupes.set(cle, groupe);
  }
  return [...groupes.values()].map(({ somme, nombre }) => ({
    rgb: somme.map((total) => Math.round(total / nombre)),
    nombre,
  }));
}

/** Choisit des couleurs à la fois fréquentes dans l'image et différentes entre elles. */
function choisirCouleurs(groupes) {
  const choisies = [];
  const ecart = (a, b) => Math.hypot(...a.rgb.map((c, i) => c - b.rgb[i]));
  const score = (groupe) => Math.sqrt(groupe.nombre)
    * Math.min(...choisies.map((choisie) => ecart(groupe, choisie)), 442); // 442 = écart noir-blanc
  while (choisies.length < NB_COULEURS) {
    choisies.push(groupes.reduce((a, b) => (score(b) > score(a) ? b : a)));
  }
  return choisies.map(({ rgb }) => `#${rgb.map((c) => c.toString(16).padStart(2, '0')).join('')}`);
}

async function extrairePalette(fichier) {
  try {
    const groupes = regrouperPixels(await lirePixels(fichier));
    if (groupes.length < NB_COULEURS) {
      afficherToast("Cette image n'a pas assez de couleurs différentes");
      return;
    }
    chargerCouleurs(choisirCouleurs(groupes).map(hexVersHsl));
    afficherToast("Palette extraite de l'image");
  } catch {
    afficherToast('Image illisible dans ce navigateur');
  }
}

/* ==========================================================
   Thème clair ou sombre
   ========================================================== */

/** Applique le thème choisi auparavant ; sans choix, le CSS suit celui du système. */
function restaurerTheme() {
  try {
    const theme = localStorage.getItem(CLE_THEME);
    if (theme === 'light' || theme === 'dark') document.documentElement.style.colorScheme = theme;
  } catch { /* stockage indisponible : on garde le thème du système */ }
}

function basculerTheme() {
  const racine = document.documentElement;
  const systeme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  const theme = (racine.style.colorScheme || systeme) === 'dark' ? 'light' : 'dark';
  racine.style.colorScheme = theme;
  try {
    localStorage.setItem(CLE_THEME, theme);
  } catch { /* le thème change quand même, mais ne sera pas retenu */ }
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
    if (!Array.isArray(favoris)) return [];
    return favoris
      // Les premiers favoris enregistrés étaient de simples listes de couleurs, sans nom
      .map((favori) => (Array.isArray(favori) ? { nom: '', couleurs: favori } : favori))
      .filter((favori) => estPaletteValide(favori?.couleurs))
      .map(({ nom, couleurs }) => ({ nom: String(nom ?? ''), couleurs }));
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

  if (favoris.some((f) => codesHex(f.couleurs).join() === signature)) {
    afficherToast('Cette palette est déjà dans les favoris');
    return;
  }
  favoris.unshift({ nom: '', couleurs });
  afficherToast(ecrireFavoris(favoris) ? 'Palette sauvegardée' : 'Sauvegarde impossible');
}

/** Enregistre le nom d'un favori à chaque frappe. */
function renommerFavori(index, nom) {
  const favoris = lireFavoris();
  favoris[index].nom = nom;
  if (!ecrireFavoris(favoris)) afficherToast('Sauvegarde impossible');
}

/** Crée l'élément de liste d'un favori : nom modifiable, aperçu cliquable et bouton supprimer. */
function creerFavori({ nom, couleurs }, index) {
  const codes = codesHex(couleurs).join(', ');
  const item = document.createElement('li');
  item.className = 'favori';

  const champNom = document.createElement('input');
  champNom.className = 'favori__nom';
  champNom.value = nom;
  champNom.maxLength = 40;
  champNom.placeholder = 'Donner un nom';
  champNom.setAttribute('aria-label', `Nom de la palette ${codes}`);
  champNom.addEventListener('input', () => renommerFavori(index, champNom.value));

  const apercu = document.createElement('button');
  apercu.type = 'button';
  apercu.className = 'favori__apercu bandes';
  apercu.setAttribute('aria-label', `Charger la palette ${codes}`);
  apercu.append(...creerBandes(codesHex(couleurs)));
  apercu.addEventListener('click', () => chargerFavori(couleurs));

  const supprimer = document.createElement('button');
  supprimer.type = 'button';
  supprimer.className = 'btn-icone';
  supprimer.innerHTML = '&times;';
  supprimer.setAttribute('aria-label', `Supprimer la palette ${codes}`);
  supprimer.addEventListener('click', () => supprimerFavori(index));

  item.append(champNom, apercu, supprimer);
  return item;
}

function afficherFavoris() {
  const favoris = lireFavoris();
  listeFavoris.replaceChildren(...favoris.map(creerFavori));
  messageVide.hidden = favoris.length > 0;
}

function chargerFavori(couleurs) {
  chargerCouleurs(couleurs);
  fenetreFavoris.close();
  afficherToast('Palette chargée');
}

function supprimerFavori(index) {
  const favoris = lireFavoris();
  favoris.splice(index, 1);
  ecrireFavoris(favoris);
  afficherFavoris();
  // Le bouton cliqué a disparu : on replace le focus dans la fenêtre
  fenetreFavoris.querySelector('.btn-fermer').focus();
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
document.getElementById('btn-annuler').addEventListener('click', annuler);
boutonVerrous.addEventListener('click', basculerTousLesVerrous);
document.getElementById('btn-partager').addEventListener('click', () => copierTexte(location.href, 'Lien copié !'));
document.getElementById('btn-exporter').addEventListener('click', () => fenetreExport.showModal());
document.getElementById('btn-verifier').addEventListener('click', ouvrirVerification);
[texteContraste, fondContraste].forEach((choix) => choix.addEventListener('change', afficherContraste));
document.getElementById('btn-image').addEventListener('click', () => fichierImage.click());
fichierImage.addEventListener('change', () => {
  if (fichierImage.files[0]) extrairePalette(fichierImage.files[0]);
  fichierImage.value = ''; // permet de choisir deux fois de suite la même image
});
document.getElementById('btn-theme').addEventListener('click', basculerTheme);
fenetreExport.querySelectorAll('[data-format]').forEach((bouton) => {
  bouton.addEventListener('click', () => exporterPalette(bouton.dataset.format));
});

// Lien de palette collé dans un onglet où la page est déjà ouverte
window.addEventListener('hashchange', () => {
  const couleurs = lireAdresse();
  if (couleurs) chargerCouleurs(couleurs);
});

// Menu ouvert à la souris : on retire le focus après le choix, pour que l'espace ne le rouvre pas
let menuALaSouris = false;
choixHarmonie.addEventListener('pointerdown', () => { menuALaSouris = true; });
choixHarmonie.addEventListener('keydown', () => { menuALaSouris = false; });
choixHarmonie.addEventListener('change', () => {
  genererPalette();
  if (menuALaSouris) choixHarmonie.blur();
});

// Croix ou clic sur le fond assombri : ferme la fenêtre
[fenetreFavoris, fenetreExport, fenetreVerification].forEach((fenetre) => {
  fenetre.addEventListener('click', (e) => {
    if (e.target === fenetre || e.target.closest('.btn-fermer')) fenetre.close();
  });
});

// Barre d'espace : nouvelle palette, sauf si un contrôle a le focus (l'espace l'active déjà)
document.addEventListener('keydown', (e) => {
  if (e.code !== 'Space' || e.repeat || document.querySelector('dialog[open]')) return;
  if (e.target.closest('button, select, input, textarea')) return;
  e.preventDefault();
  genererPalette();
});

// Ctrl+Z ou Cmd+Z : palette précédente
document.addEventListener('keydown', (e) => {
  if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.key.toLowerCase() !== 'z') return;
  if (document.querySelector('dialog[open]')) return;
  e.preventDefault();
  annuler();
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

restaurerTheme();
palette.forEach(creerColonne);

const couleursPartagees = lireAdresse();
if (couleursPartagees) chargerCouleurs(couleursPartagees);
else genererPalette();
animerArrivee();

// Copie hors ligne ; sans elle (navigateur ancien, navigation privée), l'application marche quand même
navigator.serviceWorker?.register('sw.js').catch(() => {});
