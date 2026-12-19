# Fake Identities

Générateur d'**identités fictives cohérentes** pour **développeurs, QA et démos**.

Crée des profils fictifs réalistes (état civil, coordonnées, centres d'intérêt, avatars) pour remplir tes bases de test, maquettes et démos produits — **sans données personnelles réelles**.

## Cas d'usage
- Tests de développement et validation de formulaires
- Données de démo pour CRM, e-commerce, apps mobile
- Prototypage UI avec cartes d'identité réalistes
- Jeux de données synthétiques (compatible RGPD)

## Usage
1. Ouvre `index.html` dans un navigateur (aucune installation, aucune dépendance).
2. Saisis ta clé API Groq (console.groq.com) : stockée uniquement dans le localStorage de ton navigateur.
3. Choisis les options (pays, langue des noms, genre, tranche d'âge, créativité, prompt libre, champs additionnels) puis clique sur « Générer ».

L'app appelle l'API Groq (modèle `openai/gpt-oss-120b`) directement depuis le navigateur et produit une identité fictive au format **JSON structuré**, copiable en un clic.

- **État civil complet** : nom, prénom, sexe, date de naissance, lieu de naissance, nationalité, signe astrologique (cohérent avec la date)
- **Coordonnées** : adresse, téléphone, email fictif aux formats du pays
- **Centres d'intérêt** : 3 hobbies cohérents avec le profil
- **Avatars** ilustrés via DiceBear (repli local si hors ligne)

Options : pays dans la liste, langue des prénoms/noms, genre, tranche d'âge, créativité (température), prompt personnage libre, cases « Champs en plus » (profession, financier, présence en ligne). Une seule identité est générée à la fois.

Les générations sont sauvegardées automatiquement dans le localStorage (historique 20 entrées, panneau latéral via l'icône horloge, suppression possible). Dernière génération restaurée au rechargement.

## Fonctionnalités
- **Télécharger JSON** : télécharge le JSON généré en fichier `.json`
- **Export CSV** : exporte l'identité en fichier `.csv` pour tableurs
- **Thème sombre** : bascule clair/sombre, mémorisée dans le localStorage
- **Favoris** : étoile sur chaque carte, panneau latéral dédié
- **Image JPEG** : télécharge la carte d'identité en image JPEG
- **Navigation résultats** : boutons gauche/droite sous le panneau pour parcourir les générations précédentes ; downloads JSON et image **PNG** à cet endroit ; bibliothèque unique (favoris + historique) dans le panneau latéral.
