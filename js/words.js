// Les mots du jeu, par paquet. Pour en ajouter : sépare-les par une virgule.
const L = (s) => s.split(",").map((w) => w.trim()).filter(Boolean);

// Des noms courants, si possible avec plusieurs sens : c'est ce qui fait les bons indices.
const classique = L(`
Accord, Aiguille, Aile, Aimant, Air, Alliance, Ambulance, Ampoule, Ananas, Ancre, Ange, Anneau, Antenne, Appareil, Araignée, Arbre, Arc, Argent, Armoire, Artichaut,
As, Asile, Assiette, Atout, Aube, Avion, Avocat, Baguette, Baie, Balai, Balance, Baleine, Ballon, Banane, Banc, Bande, Banque, Bar, Barbe, Barre, Barrière, Bateau,
Bâton, Batterie, Berceau, Berger, Bête, Beurre, Bière, Bijou, Billet, Bobine, Boîte, Bombe, Bonnet, Botte, Bouche, Bouchon, Boucle, Bougie, Bouée, Boulet, Bouquet, Bourse, Bouteille,
Bouton, Branche, Bras, Brique, Brosse, Bulle, Bureau, But, Cabinet, Cadre, Cafard, Café, Caisse, Caméléon, Camembert, Canapé, Canard, Canne, Canon, Capitaine, Caravane, Carreau, Carte, Carton,
Cascade, Casque, Casserole, Ceinture, Cellule, Cerise, Cerf-volant, Chaîne, Chaise, Chameau, Champ, Champagne, Champignon, Charge, Charme, Chasse, Château, Chauffeur, Chausson, Chauve-souris, Chef, Chemise, Chenille, Chevalier,
Cheveu, Cheville, Chèvre, Chien, Chocolat, Chou, Cigogne, Cinéma, Cirque, Citron, Citrouille, Classe, Clé, Cloche, Clou, Clown, Club, Cochon, Cocktail, Cœur, Coffre, Col, Colle, Colonne, Commode, Concombre,
Cône, Conseil, Coq, Corde, Corne, Cornichon, Costume, Côte, Couche, Coude, Couleur, Coupe, Courant, Couronne, Course, Court, Couteau, Couverture, Cravate, Crème, Crêpe, Crocodile, Croissant, Croix, Cuisine, Cuisinière,
Culotte, Cycle, Dame, Danse, Dauphin, Dé, Défense, Dent, Dentiste, Désert, Diamant, Dinosaure, Docteur, Doigt, Dragon, Drapeau, Droite, Eau, Écaille, Échelle, Éclair, École, Écran, Égypte, Éléphant, Enceinte, Enveloppe,
Épée, Éponge, Équipe, Escalier, Escargot, Espace, Essence, Étiquette, Étoile, Éventail, Facteur, Fantôme, Farce, Fauteuil, Fée, Fer, Ferme, Feu, Feuille, Figure, Filet, Filtre, Flamme, Flèche, Fleur, Flûte, Foie, Formule,
Fort, Fourchette, Fourmi, Français, Frein, Frigo, Fromage, Front, Fuite, Fusée, Fusil, Galerie, Gant, Garde, Gare, Gâteau, Gaz, Géant, Gel, Genou, Girafe, Glace, Gomme, Gorge, Gorille, Goutte, Grain, Grenade, Grenouille, Grève, Grille,
Grippe, Grue, Guitare, Hélicoptère, Herbe, Hérisson, Hiver, Hollywood, Homard, Hôpital, Hôtel, Huile, Huître, Iceberg, Île, Immeuble, Indien, Jardin, Jeu, Jumelles, Jungle, Jupiter, Kangourou, Ketchup, Kiwi, Lait, Laine, Lampe, Langue,
Lapin, Laser, Lentille, Lettre, Licorne, Lien, Ligne, Lion, Liste, Lit, Livre, Loup, Lune, Lunettes, Luxe, Machine, Magie, Main, Maîtresse, Manche, Manège, Manteau, Marche, Marin, Marque, Marron, Marteau, Masque, Massage, Melon, Membre,
Mémoire, Menu, Mercure, Meuble, Micro, Miel, Mine, Miroir, Mode, Momie, Montre, Mouche, Moule, Moulin, Moustache, Moustique, Mouton, Mur, Muraille, Musée, Nain, Neige, Ninja, Noël, Nœud, Note, Noyau, Nuit, Œil, Œuf, Oiseau, Ombre, Ongle, Opéra, Opération,
Or, Orange, Orchestre, Ordre, Oreille, Organe, Orgue, Ours, Page, Paille, Pain, Palais, Palme, Panier, Panneau, Papier, Papillon, Parachute, Parc, Parfum, Passe, Patate, Pâte, Patin, Patron, Pêche, Peigne, Peinture, Pélican, Pelle,
Pendule, Perle, Perroquet, Phare, Physique, Piano, Pièce, Pied, Pieuvre, Pigeon, Pile, Pilote, Pingouin, Pirate, Pissenlit, Piste, Pizza, Place, Plage, Plan, Planche, Plante, Plateau, Platine, Plomb, Plongeur, Plume, Poêle, Poire, Poison, Poisson, Poivre,
Police, Pomme, Pompe, Pompier, Pont, Port, Portable, Porte, Poste, Pot, Poubelle, Pouce, Poudre, Poule, Poulpe, Poupée, Prêt, Prince, Prise, Prison, Professeur, Puce, Puits, Pyramide, Quartier, Queue, Quille, Radio, Raie, Raisin, Rame, Rat, Rayon, Recette,
Règle, Reine, Religieuse, Remise, Requin, Réseau, Ressort, Restaurant, Réveil, Rideau, Robe, Robinet, Robot, Roi, Rome, Roue, Rouge, Rouleau, Route, Russie, Sable, Sabre, Sac, Salade, Sang, Sapin, Satellite, Saucisse, Savon, Schtroumpf, Scène, Scorpion, Sel, Selle,
Sens, Série, Serpent, Serveur, Siège, Sifflet, Singe, Sirène, Ski, Solution, Sorcière, Souris, Squelette, Stade, Statue, Sucre, Table, Tableau, Talon, Tambour, Tapis, Tarte, Tasse, Taupe, Téléphone, Temple, Temps, Tête, Théâtre, Timbre, Titre, Toile, Toilettes,
Tombe, Tortue, Touche, Tour, Trait, Traîneau, Trésor, Triangle, Trompe, Trompette, Trône, Trou, Tube, Tuile, Tunnel, Vache, Vague, Vaisseau, Vampire, Vase, Veau, Vent, Ventilateur, Verre, Vipère, Vis, Visage, Vol, Volant, Volcan, Western, Zèbre, Zéro`);

const rigolo = L(`
Raclette, Belle-mère, Trottinette, Chaussette, Moquette, Slip, Claquettes, Banane, Tupperware, Barbecue, Camping, Pastis, Pétanque, Karaoké, Apéro, Andouille, Boudin, Merguez, Kebab, Fondue, Choucroute, Nouille, Biscotte,
Coquillette, Courgette, Navet, Poireau, Saucisson, Chipolata, Moumoute, Perruque, Caleçon, Pyjama, Pantoufle, Jogging, Tongs, Bob, Permanente, Mulet, Bigoudi, Dentier, Poil, Rot, Prout, Orteil, Nombril, Double menton, Bedaine,
Concierge, Stagiaire, Plombier, Mamie, Papy, Tonton, Cousin, Voisin, Ex, Influenceur, Coach, Gourou, Touriste, Patate douce, Péage, Rond-point, Gilet jaune, Parking, Caddie, Ronflement, Sieste, Grasse matinée, Lundi, Réunion, Photocopieuse,
Impôts, Amende, Selfie, Wi-Fi, Mot de passe, Mise à jour, Aspirateur, Micro-ondes, Plaquiste, Canapé-lit, Nain de jardin, Boule à facettes, Accordéon, Triangle amoureux, Chenille, Zumba, Macarena, Disco, Toboggan, Trampoline, Bouée licorne,
Coup de soleil, Moustiquaire, Tente, Glacière, Mouette, Dindon, Poney, Hamster, Lama, Paresseux, Limace, Bouledogue, Teckel, Cagoule, Moonwalk, Catcheur, Sumo, Licenciement, Galipette, Chatouille, Grimace, Bisou, Gueule de bois`);

const soiree = L(`
Gueule de bois, Tequila, Shooter, Vodka, Cuite, Videur, After, Boîte de nuit, Glaçon, Mojito, Tireuse, Comptoir, Taxi, Vomi, Aspirine, String, Soutien-gorge, Porte-jarretelles, Menottes, Fouet, Latex, Fessée, Strip-tease, Préservatif,
Suçon, Râteau, Plan cul, Coup d'un soir, Crush, Tinder, Nude, Texto, Divorce, Amant, Adultère, Jalousie, Lune de miel, Témoin, Nudiste, Jacuzzi, Sauna, Aubergine, Abricot, Huile de massage, Levrette, Missionnaire,
Orgasme, Libido, Viagra, Fantasme, Tatouage, Piercing, Épilation, Maillot, Moustache, Torse, Fesses, Téton, Langue, Pelle, Gage, Action, Vérité, Secret, Commérage, Mytho, Karaoké, Slow, Twerk, Garde à vue, Alcootest, Cendrier, Briquet`);

export const PACKS = {
  classique: { name: "Classique", desc: "Les mots habituels, pleins de doubles sens", words: classique },
  rigolo: { name: "Rigolo", desc: "Raclette, belle-mère et nain de jardin", words: rigolo },
  soiree: { name: "Soirée", desc: "Pour adultes, après 22 h", words: soiree },
};
