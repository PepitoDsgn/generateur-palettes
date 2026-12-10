# Générateur de palettes de couleurs

Petite application web qui génère des palettes de 5 couleurs harmonieuses, en un clic ou d'une pression sur la barre d'espace. Elle est écrite en HTML, CSS et JavaScript, sans framework ni étape de build, et peut être publiée telle quelle sur GitHub Pages.

## Fonctionnalités

- **Palettes harmonieuses** : 5 couleurs générées en HSL, avec une saturation et une luminosité modérées pour éviter les teintes criardes.
- **6 modes d'harmonie** : aléatoire, analogue, complémentaire, triadique, tétradique et monochrome.
- **Génération rapide** : bouton « Générer » ou barre d'espace.
- **Copie en un clic** : un clic sur le code HEX, RGB ou HSL le copie dans le presse-papiers, avec un message de confirmation.
- **Verrouillage** : le cadenas garde une couleur quand on régénère les autres. Un bouton verrouille ou déverrouille tout d'un coup. La première couleur verrouillée sert aussi de teinte de référence pour l'harmonie choisie.
- **Texte toujours lisible** : le code s'affiche en noir ou en blanc selon la luminance du fond (formule WCAG).
- **Favoris** : sauvegarde des palettes dans le `localStorage`, pour les nommer, les recharger ou les supprimer plus tard.
- **Réorganisation** : les couleurs se déplacent par glisser-déposer, à la souris, au doigt ou au clavier.
- **Historique** : retour aux palettes précédentes.
- **Partage par lien** : les codes HEX sont dans l'adresse de la page, il suffit d'envoyer le lien.
- **Palette depuis une image** : 5 couleurs fréquentes et bien différentes sont extraites d'une photo. L'image reste sur l'appareil, rien n'est envoyé.
- **Contraste** : rapport WCAG entre deux couleurs de la palette, avec les niveaux AA et AAA.
- **Daltonisme** : aperçu de la palette en protanopie, deutéranopie, tritanopie et achromatopsie.
- **Hors ligne** : après une première visite, l'application fonctionne sans connexion.
- **Export** : image PNG, variables CSS ou fichier JSON.
- **Thème clair ou sombre** : celui du système par défaut, modifiable d'un clic.
- **Animations** : colonne qui s'élargit au survol, cadenas qui s'ouvre et se ferme, couleurs qui changent en cascade, logo et bouton « Générer » aux couleurs de la palette.
- **Responsive** : grandes colonnes plein écran sur ordinateur, bandes empilées sur mobile.
- **Accessibilité** : boutons avec `aria-label`, verrous avec `aria-pressed`, navigation complète au clavier, focus visible, messages annoncés aux lecteurs d'écran et prise en compte de `prefers-reduced-motion`.

## Installation

```bash
git clone https://github.com/PepitoDsgn/generateur-palettes.git
cd generateur-palettes
```

Aucune dépendance à installer. Pour lancer l'application, servez le dossier en local :

```bash
python3 -m http.server 8000
```

puis ouvrez <http://localhost:8000>.

> La copie dans le presse-papiers demande un contexte sécurisé (`https://` ou `localhost`). Elle fonctionne donc en local et sur GitHub Pages.

### Publication sur GitHub Pages

1. Poussez le dépôt sur GitHub.
2. Allez dans **Settings → Pages**.
3. Dans **Source**, choisissez **Deploy from a branch**, puis la branche `main` et le dossier `/ (root)`.
4. Le site est en ligne quelques instants plus tard à l'adresse `https://pepitodsgn.github.io/generateur-palettes/`.

## Utilisation

| Action | Comment |
| --- | --- |
| Générer une palette | Bouton **Générer** ou touche **Espace** |
| Changer d'harmonie | Menu **Harmonie** (une nouvelle palette est générée) |
| Copier une couleur | Cliquer sur son code HEX, RGB ou HSL |
| Garder une couleur | Cliquer sur son cadenas (cliquer à nouveau pour la libérer) |
| Tout verrouiller ou tout déverrouiller | Cadenas de la barre d'outils |
| Déplacer une couleur | Glisser sa poignée (les six points), ou la sélectionner au clavier et utiliser les **flèches** |
| Revenir à la palette précédente | Flèche de retour, ou **Ctrl + Z** (**Cmd + Z** sur Mac) |
| Partager | Icône de lien : l'adresse de la palette est copiée |
| Partir d'une image | Icône d'image, puis choisir un fichier |
| Vérifier le contraste ou simuler le daltonisme | Icône d'œil |
| Nommer un favori | Bouton **Favoris**, puis écrire au-dessus de la palette |
| Exporter | Icône de téléchargement, puis choisir PNG, CSS ou JSON |
| Changer de thème | Icône de lune |
| Sauvegarder | Bouton **Sauvegarder** |
| Recharger ou supprimer un favori | Bouton **Favoris**, puis cliquer sur la palette ou sur **×** |

Au clavier : **Tab** pour passer d'un élément à l'autre, **Entrée** ou **Espace** pour les activer, **Échap** pour fermer une fenêtre.

## Technologies

- HTML5 (`<template>`, `<dialog>`)
- CSS3 (Flexbox, variables CSS, `color-mix()`, `light-dark()`, media queries)
- JavaScript (ES2020+, sans dépendance)
- API Clipboard, Pointer Events, Canvas, Web Animations, Service Worker et `localStorage`
- Filtres SVG pour simuler le daltonisme (matrices de Machado, Oliveira et Fernandes, 2009)

## Structure

```
generateur-palettes/
├── index.html   # structure de la page
├── style.css    # mise en forme et responsive
├── script.js    # génération, copie, favoris, partage et export
├── sw.js        # copie des fichiers pour l'utilisation hors ligne
└── README.md
```

## Améliorations possibles

- Choisir le nombre de couleurs de la palette.
- Modifier une couleur à la main avec un sélecteur.
- Importer et exporter la liste des favoris.
