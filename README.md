# Fake Identities

Générateur d'identités fictives cohérentes, pour jeux de test.

## Usage

1. Ouvre `index.html` dans un navigateur (aucune installation, aucune dépendance).
2. Saisis ta clé API Groq (console.groq.com) : elle est stockée uniquement dans le localStorage de ton navigateur.
3. Choisis le nombre d'identités (1 à 10) et, optionnellement, un pays, puis clique sur « Générer ».

L'app appelle l'API Groq (modèle `openai/gpt-oss-120b`) directement depuis le navigateur et affiche des identités fictives au format JSON structuré :

- **État civil complet** : nom, prénom, sexe, date de naissance, lieu de naissance, nationalité, signe astrologique (cohérent avec la date de naissance).
- **Coordonnées** : adresse, téléphone et email fictif aux formats du pays du profil.

Chaque profil est cohérent avec son pays (nationalité, ville de naissance, formats locaux). Sans pays imposé, les profils sont tirés au sort internationalement.

Options de configuration : choix du pays dans la liste, nombre d'identités, genre, tranche d'âge, créativité (température), prompt personnage libre, et cases « Champs en plus » pour ajouter profession, données financières ou présence en ligne au JSON.

Les cartes d'identité affichent un avatar ilustré via l'API DiceBear (style `avataaars`), avec repli sur un avatar SVG local si le service est injoignable.

Les générations sont **sauvegardées automatiquement dans le localStorage** : l'historique (20 entrées maximum) est consultable via la liste « Historique » du panneau Résultat, et la dernière génération est restaurée au rechargement de la page. Une entrée peut être supprimée via le bouton corbeille à côté de la liste.
