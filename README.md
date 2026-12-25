# Mémé Tromblon

(Le jeu s'appelait Mots Louches jusqu'au 24/12/2026 : le dépôt, l'adresse et l'identifiant interne `mots-louches` n'ont pas changé.)

Jeu d'indices par équipes, sur téléphone, sans rien installer : on crée une partie, on envoie le lien ou le code à 4 lettres.
En ligne : https://kikitmt-bit.github.io/mots-louches/ · Sur une télé ou une tablette : https://kikitmt-bit.github.io/mots-louches/tv

- **Télé ou tablette** (`?tele`) : l'écran est un membre du salon au nom réservé `#tele` (`js/host.js`). Il montre le plateau, fait les sons et la musique, ne reçoit jamais la grille secrète, et les Indics peuvent y toucher les mots : seuls les deux Cerveaux ont besoin d'un téléphone. S'il est l'hôte, le « chef » qui lance et règle la partie est le premier téléphone arrivé (`bossOf`).
- **Règles ajoutées d'après le livret** : indice refusé par le Cerveau adverse (il recouvre un de ses mots, phase `cover`), sablier lancé par l'équipe qui attend, fantôme joué par le Cerveau et score à 2, duel à 3 (équipe `x`), rotation des Cerveaux, noms composés en option.
- **Les mots** : « toute la famille » au départ ; les mots coquins viennent avec l'option « Avec piment », retenue sur le téléphone. Une grille ne contient jamais deux mots qui se ressemblent (Baguette et Baguette magique).
- **À 2 ou 3** (équipe fantôme) ou en duel, les textes, les règles et la fin s'adressent à la personne ou à l'équipe qui joue vraiment : `soloOp`, `st.ghost` dans `js/main.js`.

- `js/engine.js` : les règles. `js/words.js` : le dictionnaire, rangé par familles (règles pour ajouter un mot en tête du fichier).
- `js/host.js` : l'arbitre. Un seul téléphone applique les règles ; s'il disparaît, un autre prend le relais.
- `js/net.js` : la synchronisation Firebase, sur la même base que Le Siècle Noir. `js/localnet.js` : le même réseau entre onglets, pour tester (`?local=Nom`).
- `js/sound.js` : tous les sons et la musique, fabriqués dans le navigateur. `js/fx.js` : confettis, réactions, bandeaux.
- `js/main.js`, `css/style.css` : les écrans. `js/faces.js` : affiche les portraits (`images/`), avec des visages de secours.
- **Les personnages** sont des sculptures dessinées façon bande dessinée (trait à l'encre, points de trame), dans `tools/pate/` : `moteur.js` (forme et dessin), `perso.js` (les recettes, à la fin du fichier), `meme.js` (Mémé et son tromblon). Dans les recettes, `bizarre` est le détail qui cloche chez chacun. `python tools/portraits.py --planche` refait toutes les images de `images/` et montre la planche (`tools/planche.png`) ; `python tools/portraits.py meme-1` n'en refait qu'une.
- **Remplacer un portrait par une image à toi** : dépose-la dans `images-sources/` sous le même nom (`rouge-3.png`…) et lance `python tools/images.py`.
- `python tools/scenes.py` : l'icône et `og.jpg`, l'aperçu des liens partagés. À relancer après `portraits.py` si Mémé a changé.
- **Tester** : `python tests/test.py` (Chrome + Playwright), tout, ou seulement une partie : `python tests/test.py quatre`. `&rapide` dans l'adresse saute les animations.
- Le site n'a pas d'étape de fabrication : il suffit de publier le dossier sur GitHub Pages. La clé Firebase semble réservée à certaines adresses, donc le vrai réseau ne marche pas depuis `localhost`.
