# Générateur de palettes de couleurs

Petite application web qui génère des palettes de 5 couleurs harmonieuses, en un clic ou d'une pression sur la barre d'espace. Elle est écrite en HTML, CSS et JavaScript, sans framework ni étape de build, et peut être publiée telle quelle sur GitHub Pages.

## Fonctionnalités

- **Palettes harmonieuses** : 5 couleurs générées en HSL, avec une saturation et une luminosité modérées pour éviter les teintes criardes.
- **4 modes d'harmonie** : aléatoire, analogue, complémentaire et monochrome.
- **Génération rapide** : bouton « Générer » ou barre d'espace.
- **Copie en un clic** : un clic sur le code HEX le copie dans le presse-papiers, avec un message de confirmation.
- **Verrouillage** : le cadenas garde une couleur quand on régénère les autres. La première couleur verrouillée sert aussi de teinte de référence pour l'harmonie choisie.
- **Texte toujours lisible** : le code s'affiche en noir ou en blanc selon la luminance du fond (formule WCAG).
- **Favoris** : sauvegarde des palettes dans le `localStorage`, pour les recharger ou les supprimer plus tard.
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
| Copier une couleur | Cliquer sur son code HEX |
| Garder une couleur | Cliquer sur son cadenas (cliquer à nouveau pour la libérer) |
| Sauvegarder | Bouton **Sauvegarder** |
| Recharger ou supprimer un favori | Bouton **Favoris**, puis cliquer sur la palette ou sur **×** |

Au clavier : **Tab** pour passer d'un élément à l'autre, **Entrée** ou **Espace** pour les activer, **Échap** pour fermer la fenêtre des favoris.

## Technologies

- HTML5 (`<template>`, `<dialog>`)
- CSS3 (Flexbox, variables CSS, `color-mix()`, media queries)
- JavaScript (ES2020+, sans dépendance)
- API Clipboard et `localStorage`

## Structure

```
generateur-palettes/
├── index.html   # structure de la page
├── style.css    # mise en forme et responsive
├── script.js    # génération, copie, verrous et favoris
└── README.md
```

## Améliorations possibles

- Afficher les valeurs RGB et HSL en plus du code HEX.
- Partager une palette par URL (codes HEX dans l'adresse).
- Exporter une palette en PNG, en variables CSS ou en JSON.
- Réorganiser les couleurs par glisser-déposer.
- Ajouter les harmonies triadique et tétradique.
- Proposer un thème sombre pour l'interface.
- Annuler la dernière génération (historique).
