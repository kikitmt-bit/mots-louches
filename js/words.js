// Le dictionnaire du jeu, rangé par familles.
// Une grille mélange toujours les familles (3 mots au plus par famille) : c'est ce qui fait les bons indices.
// Règles pour ajouter un mot : un nom courant que tout le monde connaît, si possible avec plusieurs sens.
// La famille « piment » (mots coquins, gros mots gentils) est dosée à part : 3 mots au plus par grille,
// et aucun en « Version famille ».
const L = (s) => s.split(",").map((w) => w.trim()).filter(Boolean);

export const CATS = {
  cuisine: { name: "Cuisine", words: L(`
    Raclette, Fondue, Croissant, Baguette, Camembert, Saucisson, Cornichon, Moutarde, Mayonnaise, Ketchup, Frite, Pizza, Kebab,
    Sushi, Crêpe, Gaufre, Tarte, Gâteau, Bûche, Dinde, Foie gras, Huître, Escargot, Moule, Homard, Crevette, Saumon, Sardine,
    Merguez, Andouille, Boudin, Jambon, Lardon, Œuf, Omelette, Beurre, Fromage, Yaourt, Miel, Confiture, Chocolat, Bonbon,
    Sucette, Caramel, Chantilly, Banane, Citron, Pomme, Poire, Pêche, Cerise, Fraise, Ananas, Noix, Cacahuète, Melon,
    Pastèque, Abricot, Concombre, Courgette, Aubergine, Carotte, Navet, Poireau, Patate, Radis, Champignon, Oignon, Ail,
    Piment, Poivre, Sel, Sucre, Farine, Nouille, Riz, Soupe, Sauce, Café, Thé, Bière, Vin, Champagne, Pastis, Cidre,
    Rhum, Cocktail, Biscotte, Tartine, Brioche, Chips, Popcorn, Hot-dog, Burger, Barbe à papa, Choucroute, Cassoulet,
    Quiche, Purée, Croque-monsieur, Pain d'épices, Marron, Chou, Haricot, Petit pois, Olive, Vinaigre, Pistache, Macaron`) },

  animaux: { name: "Animaux", words: L(`
    Chien, Chat, Lapin, Cochon, Vache, Mouton, Chèvre, Poule, Coq, Canard, Dindon, Oie, Cheval, Âne, Poney, Lama, Chameau,
    Girafe, Éléphant, Lion, Tigre, Ours, Panda, Loup, Renard, Écureuil, Hérisson, Taupe, Souris, Rat, Hamster, Castor,
    Kangourou, Koala, Singe, Gorille, Paresseux, Crocodile, Serpent, Lézard, Tortue, Grenouille, Crapaud, Limace, Ver,
    Araignée, Fourmi, Abeille, Guêpe, Mouche, Moustique, Papillon, Chenille, Coccinelle, Cafard, Puce, Pou, Morpion, Requin,
    Baleine, Dauphin, Pieuvre, Méduse, Phoque, Pingouin, Mouette, Pigeon, Perroquet, Hibou, Aigle, Corbeau, Cigogne,
    Autruche, Paon, Flamant rose, Dinosaure, Mammouth, Chauve-souris, Vipère, Scorpion, Zèbre, Hippopotame, Rhinocéros,
    Caniche, Chihuahua, Teckel, Cerf, Biche, Sanglier, Morue, Thon, Raie, Hareng, Moineau, Poisson rouge, Bouc, Taureau`) },

  corps: { name: "Corps et santé", words: L(`
    Tête, Œil, Nez, Bouche, Dent, Langue, Oreille, Cou, Épaule, Bras, Coude, Main, Doigt, Pouce, Ongle, Poing, Dos, Ventre,
    Nombril, Jambe, Genou, Pied, Orteil, Talon, Cheville, Cœur, Foie, Estomac, Poumon, Sang, Os, Squelette, Crâne, Peau,
    Poil, Cheveu, Barbe, Sourcil, Paupière, Joue, Menton, Front, Lèvre, Gorge, Bedaine, Bourrelet, Ride, Bouton, Verrue,
    Cicatrice, Rhume, Grippe, Fièvre, Hoquet, Rot, Prout, Ronflement, Sueur, Larme, Bisou, Câlin, Grimace, Chatouille,
    Clin d'œil, Fou rire, Gueule de bois, Migraine, Pansement, Plâtre, Béquille, Dentier, Calvitie, Double menton, Mollet,
    Biceps, Tatouage, Piercing, Sieste, Cauchemar, Somnambule, Vaccin, Piqûre, Microbe, Régime`) },

  maison: { name: "Maison et objets", words: L(`
    Table, Chaise, Canapé, Lit, Armoire, Commode, Tiroir, Étagère, Lampe, Ampoule, Bougie, Miroir, Tapis, Rideau, Coussin,
    Couette, Oreiller, Matelas, Hamac, Baignoire, Douche, Lavabo, Robinet, Toilettes, Brosse à dents, Savon, Éponge,
    Serviette, Balai, Aspirateur, Poubelle, Seau, Pelle, Râteau, Tondeuse, Échelle, Marteau, Clou, Vis, Tournevis, Scie,
    Perceuse, Pinceau, Ciseaux, Aiguille, Fil, Corde, Chaîne, Cadenas, Clé, Porte, Fenêtre, Volet, Toit, Cheminée,
    Escalier, Cave, Grenier, Garage, Jardin, Balcon, Frigo, Four, Micro-ondes, Poêle, Casserole, Marmite, Fourchette,
    Couteau, Cuillère, Assiette, Bol, Verre, Tasse, Bouteille, Bouchon, Tire-bouchon, Thermos, Tupperware, Boîte, Carton,
    Sac, Panier, Valise, Parapluie, Réveil, Horloge, Montre, Télécommande, Radiateur, Ventilateur, Fer à repasser,
    Machine à laver, Cintre, Pince à linge, Tabouret, Fauteuil, Berceau, Nain de jardin, Boule à facettes, Coffre, Tirelire,
    Allumette, Briquet, Cendrier, Ressort, Aimant, Loupe, Sablier, Boussole, Lampe de poche, Ventouse, Tuyau, Arrosoir,
    Brouette, Plumeau, Paillasson, Interrupteur, Prise, Rallonge, Pile, Bocal, Entonnoir, Passoire, Rouleau à pâtisserie`) },

  vetements: { name: "Vêtements", words: L(`
    Chaussette, Slip, Caleçon, Culotte, String, Soutien-gorge, Pyjama, Peignoir, Robe, Jupe, Pantalon, Jean, Short, Chemise,
    Cravate, Nœud papillon, Costume, Veste, Manteau, Pull, Gilet, Écharpe, Bonnet, Chapeau, Casquette, Bob, Béret, Gant,
    Moufle, Ceinture, Bretelles, Botte, Basket, Tongs, Pantoufle, Claquettes, Jogging, Maillot, Bikini, Combinaison,
    Uniforme, Lunettes, Bague, Collier, Boucle d'oreille, Bracelet, Perruque, Moumoute, Couronne, Masque, Cape, Tutu, Kilt,
    Toge, Tablier, Poche, Fermeture éclair, Lacet, Talon aiguille, Sac à main, Éventail, Bigoudi, Permanente, Mulet, Chignon`) },

  gens: { name: "Métiers et gens", words: L(`
    Docteur, Infirmière, Dentiste, Pompier, Gendarme, Facteur, Boulanger, Boucher, Plombier, Électricien, Ramoneur,
    Jardinier, Coiffeur, Serveur, Barman, Chef, Pâtissier, Professeur, Maîtresse, Directeur, Patron, Stagiaire, Secrétaire,
    Avocat, Juge, Notaire, Banquier, Comptable, Agent secret, Détective, Voleur, Pirate, Gangster, Prisonnier, Soldat,
    Général, Capitaine, Marin, Pilote, Astronaute, Chauffeur, Clown, Magicien, Acrobate, Cascadeur, Mannequin, Chanteur,
    Danseuse, DJ, Influenceur, Arbitre, Coach, Gourou, Curé, Moine, Bonne sœur, Pape, Roi, Reine, Prince, Princesse,
    Président, Maire, Ministre, Concierge, Voisin, Belle-mère, Tonton, Mamie, Papy, Bébé, Ado, Ex, Témoin, Mariée,
    Chasseur, Berger, Fermier, Pêcheur, Bûcheron, Bricoleur, Vendeur, Caissière, Livreur, Éboueur, Garagiste, Huissier,
    Psy, Vétérinaire, Chirurgien, Jumeau, Héros, Génie, Champion, Sauveteur, Maître nageur, Majordome`) },

  lieux: { name: "Lieux", words: L(`
    École, Église, Mairie, Prison, Hôpital, Pharmacie, Banque, Gare, Aéroport, Port, Plage, Piscine, Camping, Hôtel,
    Restaurant, Bar, Boîte de nuit, Cinéma, Théâtre, Musée, Bibliothèque, Stade, Cirque, Zoo, Ferme, Château, Supermarché,
    Marché, Boulangerie, Parking, Péage, Rond-point, Autoroute, Pont, Tunnel, Égout, Cimetière, Laverie, Salle de sport,
    Sauna, Jacuzzi, Casino, Usine, Chantier, Caserne, Cabane, Igloo, Phare, Moulin, Grotte, Palais, Temple, Pyramide,
    Fête foraine, Manège, Labyrinthe, Tour, Ascenseur, Vestiaire, Couloir, Cour, Impasse, Village, Banlieue, Quartier,
    Station-service, Abri, Bunker, Aquarium, Serre, Potager, Ruines, Arène, Tribunal, Commissariat, Maternité`) },

  monde: { name: "Pays et villes", words: L(`
    France, Paris, Marseille, Bretagne, Corse, Alpes, Normandie, Provence, Belgique, Suisse, Italie, Espagne, Angleterre,
    Allemagne, Russie, Chine, Japon, Inde, Égypte, Grèce, Mexique, Brésil, Canada, Amérique, Australie, Afrique,
    Antarctique, Sahara, Amazonie, Hollywood, Las Vegas, New York, Londres, Rome, Venise, Tahiti, Hawaï, Himalaya, Everest,
    Pôle Nord, Bermudes, Tour Eiffel, Mont-Saint-Michel, Versailles, Disneyland, Lourdes, Saint-Tropez, Côte d'Azur, Texas,
    Écosse, Irlande, Hollande, Tibet, Sibérie, Jamaïque, Ibiza, Atlantide, Lune de miel, Far West, Monaco, Bali, Islande`) },

  nature: { name: "Nature et ciel", words: L(`
    Soleil, Lune, Étoile, Planète, Comète, Galaxie, Mars, Jupiter, Saturne, Mercure, Fusée, Satellite, Ovni, Martien, Ciel,
    Nuage, Pluie, Orage, Éclair, Tonnerre, Neige, Grêle, Brouillard, Vent, Tornade, Arc-en-ciel, Canicule, Hiver,
    Printemps, Été, Automne, Mer, Océan, Vague, Lac, Rivière, Cascade, Montagne, Volcan, Désert, Île, Forêt, Jungle, Arbre,
    Sapin, Palmier, Chêne, Rose, Tulipe, Cactus, Pissenlit, Herbe, Feuille, Branche, Racine, Gland, Pomme de pin, Sable,
    Caillou, Rocher, Glacier, Iceberg, Boue, Feu, Fumée, Lave, Diamant, Or, Argent, Cristal, Marée, Bulle, Trou noir, Éclipse, Aurore, Rosée, Coquillage, Ortie, Trèfle, Lierre, Bambou, Tournesol, Marguerite, Algue, Corail`) },

  transports: { name: "Transports et machines", words: L(`
    Voiture, Camion, Bus, Tracteur, Moto, Scooter, Vélo, Trottinette, Skateboard, Patins, Train, Métro, Tramway, Avion,
    Hélicoptère, Montgolfière, Parachute, Bateau, Paquebot, Sous-marin, Kayak, Pédalo, Jet-ski, Ambulance, Taxi, Caravane,
    Camping-car, Limousine, Corbillard, Remorque, Grue, Bulldozer, Robot, Moteur, Volant, Frein, Klaxon, Pneu, Radar, GPS,
    Essence, Permis, Fourrière, Embouteillage, Auto-stop, Téléphérique, Luge, Calèche, Char, Tank, Planche à voile, Radeau`) },

  jeux: { name: "Sports et jeux", words: L(`
    Football, Rugby, Tennis, Golf, Ski, Boxe, Judo, Catch, Sumo, Natation, Plongée, Surf, Escalade, Marathon, Tour de France,
    Pétanque, Bowling, Billard, Fléchettes, Échecs, Belote, Poker, Loto, Bingo, Dé, Carte, Puzzle, Ballon, Raquette, Filet,
    But, Coupe, Médaille, Podium, Sifflet, Carton rouge, Penalty, Hors-jeu, Supporter, Mascotte, Yoga, Zumba, Musculation,
    Haltère, Trampoline, Toboggan, Cache-cache, Marelle, Toupie, Yoyo, Cerf-volant, Balançoire, Billes, Domino, Quille,
    Jackpot, Ping-pong, Badminton, Pom-pom girl, Chrono, Relais, Tir à la corde, Plongeoir`) },

  fete: { name: "Fête et culture", words: L(`
    Noël, Réveillon, Père Noël, Guirlande, Cadeau, Renne, Lutin, Traîneau, Gui, Cotillons, Confettis, Feu d'artifice,
    Pétard, Anniversaire, Mariage, Enterrement, Baptême, Carnaval, Halloween, Pâques, Karaoké, Slow, Disco, Macarena,
    Accordéon, Guitare, Piano, Batterie, Trompette, Flûte, Tambour, Violon, Harmonica, Triangle, Micro, Concert, Opéra,
    Orchestre, Fanfare, Chorale, Rap, Rock, Tube, Film, Série, Western, Dessin animé, Bande dessinée, Roman, Poème, Télé,
    Radio, Pub, Selfie, Photo, Paparazzi, Tapis rouge, Oscar, Star, Fan, Autographe, Magie, Spectacle, Scène, Applaudissement,
    Danse, Valse, Tango, Kermesse, Bal, Calendrier de l'Avent, Crèche, Étrenne, Galette des rois, Fève,
    Pinata, Déguisement, Discours, Toast, Bouquet`) },

  legendes: { name: "Histoire et légendes", words: L(`
    Fantôme, Vampire, Zombie, Momie, Sorcière, Fée, Nain, Géant, Ogre, Troll, Dragon, Licorne, Sirène, Elfe, Loup-garou,
    Ninja, Samouraï, Chevalier, Viking, Gaulois, Pharaon, Gladiateur, Cow-boy, Mousquetaire, Épée, Bouclier, Armure, Arc,
    Flèche, Canon, Trésor, Baguette magique, Potion, Chaudron, Cercueil, Malédiction, Tombeau, Trône, Donjon, Révolution,
    Guillotine, Catapulte, Pont-levis, Bouffon, Tapis volant, Boule de cristal,
    Citrouille, Pantin, Marionnette, Ange, Démon, Paradis, Enfer, Miracle, Prophète, Oracle, Saint, Statue`) },

  bureau: { name: "École, travail et argent", words: L(`
    Cartable, Crayon, Gomme, Règle, Stylo, Cahier, Tableau, Craie, Dictée, Devoirs, Examen, Diplôme, Bac, Récré, Cantine,
    Colle, Bulletin, Note, Réunion, Salaire, Prime, Augmentation, Impôts, Amende, Facture, Billet, Pièce, Chèque,
    Carte bleue, Crédit, Dette, Loyer, Héritage, Testament, Divorce, Formulaire, Tampon, Agrafeuse, Photocopieuse,
    Imprimante, Trombone, Grève, Vacances, Lundi, Week-end, Retraite, Licenciement, Entretien, CV, Pause café,
    Promotion, Soldes, Ticket de caisse, Code-barres, Contrat, Signature, Enveloppe,
    Timbre, Colis, Paperasse, File d'attente, Rendez-vous, Agenda, Calculette, Compas, Équerre, Dictionnaire, Punition`) },

  tech: { name: "Écrans et vie moderne", words: L(`
    Téléphone, Portable, Ordinateur, Clavier, Écran, Internet, Wi-Fi, Mot de passe, Virus, Bug, Mise à jour, Chargeur,
    Appli, Émoji, Like, Hashtag, Streaming, Podcast, Drone, Casque, Console, Manette, Jeu vidéo, Bitcoin, Texto,
    Spam, Notification, Caméra, Télé-réalité, Buzz, Followers, Story, Filtre, Visio, Enceinte, Code, Cloud, Algorithme, Clé USB, Réseau, Zoom`) },

  // Les mots qui font la différence : coquins, un peu gros, jamais méchants.
  piment: { name: "Pimenté", spicy: true, words: L(`
    Capote, Fessée, Suçon, Menottes, Strip-tease, Kamasutra, Viagra, Sextoy, Partouze, Plan cul, Coup d'un soir,
    Échangiste, Libertin, Cougar, Gigolo, Amant, Cocu, Adultère, Drague, Nudiste, Zizi, Nichons, Couilles, Fesses, Téton,
    Pipe, Missionnaire, Orgasme, Préliminaires, Sexto, Nudes, Tinder, Plan à trois, Cinq à sept, Vieux cochon, Pervers,
    Voyeur, Sugar daddy, Lubrifiant, Érection, Gaule, Calbute, Épilation, Boulet, Blaireau, Tocard, Beauf, Cassos, Lèche-cul, Fayot, Glandeur, Branleur, Radin, Relou, Crevard, Mytho, Abruti,
    Crétin, Enfoiré, Pue-des-pieds, Tête de nœud, Connard, Pot-de-vin, Faux-cul,
    Caca, Pipi, Vomi, Morve, Crotte, Diarrhée, Cuite, Picole, Joint, Dealer, Alcootest, Garde à vue, Videur, After, Shot`) },
};

export const SPICY_MAX = 3; // mots pimentés par grille, au plus
export const PER_CAT = 3; // mots d'une même famille par grille, au plus
