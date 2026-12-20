# Mots Louches

Jeu d'indices par équipes, sur téléphone, sans rien installer : on crée une partie, on envoie le lien ou le code à 4 lettres.

- `js/engine.js` : les règles. `js/words.js` : le dictionnaire, rangé par familles (règles pour ajouter un mot en tête du fichier).
- `js/host.js` : l'arbitre. Un seul téléphone applique les règles ; s'il disparaît, un autre prend le relais.
- `js/net.js` : la synchronisation Firebase, sur la même base que Le Siècle Noir. `js/localnet.js` : le même réseau entre onglets, pour tester (`?local=Nom`).
- `js/main.js`, `css/style.css` : les écrans. `js/faces.js` : affiche les portraits (`images/`), avec des visages de secours.
- **Les portraits** (papier découpé) sont dessinés dans `tools/portraits.js` : une recette par personnage. `python tools/portraits.py --planche` les refabrique et montre la planche (`tools/planche.png`).
- **Remplacer un portrait par une image à toi** : dépose-la dans `images-sources/` sous le même nom (`rouge-3.png`…) et lance `python tools/images.py`.
- **Tester** : `python tests/test.py` (Chrome + Playwright).
- Le site n'a pas d'étape de fabrication : il suffit de publier le dossier sur GitHub Pages. La clé Firebase semble réservée à certaines adresses, donc le vrai réseau ne marche pas depuis `localhost`.
