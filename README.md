# 🗺️ ProspectMap

**ProspectMap** est une application web interactive d'exploration et de prospection géographique. Elle permet de visualiser, filtrer et analyser des données territoriales et des villes sur une carte dynamique.

🌐 **Démo en direct :** [dragonei.github.io/prospectMap](https://dragonei.github.io/prospectMap/)

---

## ✨ Fonctionnalités Principales

- 🗺️ **Carte Interactive :** Visualisation cartographique dynamique et géolocalisée (`map.html`, `map.js`).
- 📍 **Données Géographiques :** Intégration d'une base de données de villes et secteurs cibles (`cities.json`).
- 🎯 **Landing Page dédiée :** Page de présentation claire et responsive (`index.html`, `landing.css`).
- ⚖️ **Conformité & Légal :** Interface d'informations légales (`legal.html`).

---

## 📂 Structure du Projet

```text
.
├── 📄 Pages HTML
│   ├── index.html      # Page d'accueil / Landing page
│   ├── map.html        # Interface de la carte interactive de prospection
│   └── legal.html      # Mentions légales & politique
│
├── 📜 Scripts JavaScript
│   ├── main.js         # Script principal et orchestration global
│   └── map.js          # Logique de gestion de la carte et des marqueurs
│
├── 🎨 Feuilles de Style (CSS)
│   ├── style.css       # Styles globaux
│   ├── landing.css     # Style spécifique à la landing page
│   └── map.css         # Style spécifique aux composants de la carte
│
└── 📊 Données
    └── cities.json     # Fichier JSON contenant la liste des villes/coordonnées
