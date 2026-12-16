# Site du Château d’Herbelon — consignes pour toute session Claude

Ce dépôt est le site du Château d’Herbelon (Treffort, lac de Monteynard). Il est publié par Cloudflare à chaque envoi sur GitHub.
Ces consignes valent pour **chaque modification**, même minime (une phrase, une photo, un prix).

## Après chaque modification : obligatoire

1. **Régénérer les pages** : `python3 tools/build_pages.py`
   Ne jamais modifier à la main `index.html`, `*/index.html`, `en/**` ni `sitemap.xml` : ils sont générés depuis `src/site.html`.
2. **Lancer la vérification** : `python3 tools/check_site.py`
   - Elle contrôle le SEO/GEO (titres, descriptions, canonique, hreflang, balises de partage, données structurées, FAQ, plan du site, llms.txt), les traductions, les mots interdits, les images, les erreurs JavaScript et l’affichage (textes superposés ou qui débordent) en français et en anglais, de 1440 à 340 px.
   - **0 erreur exigée** avant d’envoyer. Traiter aussi les avertissements.
   - Si Playwright manque : `pip install playwright pillow --break-system-packages && playwright install chromium`.
3. **Regarder** les pages touchées, en français ET en anglais, à 1440 px et 390 px (captures d’écran). La vérification automatique ne juge pas l’esthétique.
4. **Mettre à jour `llms.txt`** si un fait change (prix, capacité, horaires, services, conditions). C’est la fiche que lisent les IA.
5. **Envoyer** : commit avec un message en français, puis `git push`. GitHub relance la vérification (onglet Actions) ; si elle échoue, corriger tout de suite.
6. Dire à l’utilisateur ce qui a été vérifié et le résultat.

## Comment le site est construit

- **Source unique** : `src/site.html` contient toutes les vues (`<div class="view" data-view="…">`). `tools/build_pages.py` en fait une page par vue et par langue : `/seminaires/`, `/en/offsites/`, etc. Chaque page ne contient que sa vue.
- **Deux langues, deux adresses** : français à la racine, anglais sous `/en/`. Tout texte visible porte sa traduction dans `data-en="…"`. Les textes alternatifs d’images et les `aria-label` se traduisent dans `ATTR_EN` (dans `build_pages.py`). Sans traduction, le texte reste en français sur la page anglaise et la vérification le signale.
- **Nouvelle page** : l’ajouter dans `PAGES`, `PAGES_EN` et `OG` (dans `build_pages.py`), avec une image de partage 1200 × 630 dans `images/og/`, et dans `llms.txt`.
- **FAQ** : `<details class="faq-item"><summary data-en="…">Question</summary><p data-en="…">Réponse</p></details>` dans une `section.faq`. Les données structurées FAQPage sont générées automatiquement.
- **Données structurées** (Hotel, EventVenue, Restaurant) : `JSONLD` dans `build_pages.py`.
- **Feuilles de style et script** : `css/site.css`, `js/site.js`. Leurs adresses sont versionnées automatiquement, rien à faire contre le cache.
- **Page Les chambres** (`/chambres/`, `/en/rooms/`, vue `chambres`) : une fiche par chambre (id = nom de la chambre, ex. `#magnolia`), le tableau récapitulatif, les filtres. Pour ajouter une photo : une balise `img` de plus dans le `.slides-track` de la chambre. Pour pointer vers une chambre depuis une autre page : `href="#chambres~magnolia"`. Pas de prix sur cette page (ils sont sur L’été).
- **Page Le vent du lac** (`/vent/`, `/en/wind/`, vue `vent`, depuis le 8/12) : vent mesuré en direct par la balise OpenWindMap n° 1506 du club SRVG (API `api.pioupiou.fr/v1/live/1506`, toutes les 3 min) et petit jeu de kite en pixel art qui suit ce vent. Code dans `js/vent.js` (chargé seulement sur cette page ; textes du jeu traduits dans son dictionnaire `DICT`), styles `.vt-*` dans `css/site.css`. Police pixel **Silkscreen** (`fonts/`, licence OFL) : exception validée par Étienne, réservée à cette page. Mentions obligatoires OpenWindMap et OpenStreetMap à garder. Lien « Consulter le vent du lac » sur la page L’été. Notes du jeu : `claude/easter-egg-vent.md` du projet.
- **Page Les archives** (`/archives/`, `/en/archives/`, vue `archives`, depuis le 16/12) : dix documents anciens du château, photo, transcription mot à mot et français moderne côte à côte. Code dans `js/archives.js` (chargé seulement sur cette page), styles `.ar-*` dans `css/site.css`, données dans `documents/archives.json`, photos dans `images/archives/`. Les données viennent des fiches du dépôt `tramptac/herbelon-archives` (liste : `diffusion/selection-2026-12-16.md`) : après une correction de lecture, les régénérer. **Crédit obligatoire** (condition de l’accord des Archives départementales de l’Isère, 16/12) : sur la page et sous chaque photo (« Arch. dép. Isère, 10 J x »), et sur chaque partage (réseaux, posts). Lectures présentées comme provisoires ; ne jamais dire qui les a déchiffrées ; aucun des « sujets délicats » de `recherche/sujets-delicats.md` du dépôt des archives. Lien « Lire les archives du château » sous la frise de la page Le château.
- **Réservation des chambres** : widget Sirvoy (formulaire 819bf40422ee1455), chargé uniquement sur la page L’été.
- **Formulaire de contact** : Web3Forms (clé dans `js/site.js`).
- **Plaquette séminaires en PDF** : `documents/plaquette-seminaires-chateau-herbelon.pdf`, liée en haut et en bas de la page Séminaires (30/11). Elle est exportée de la plaquette Claude Design (voir la note `claude/plaquettes.md` du projet) : à régénérer et remplacer dès que la plaquette change. La plaquette mariages n’est pas encore en ligne (Étienne attend).

## Design : rester cohérent

- Direction « Domaine » : Cormorant Garamond (titres) et Instrument Sans (texte), pierre claire `#f5f3ee`, vert lierre `#1f3a2f`, lin `#e8dcc5` pour l’été, sauge `#e4e8df`, bleu lac `#2c7a80`. Ne pas ajouter de couleur ni de police.
- Exception validée par Étienne (24/11) : le **rose riso `#e0578f`**, réservé aux illustrations (médaillons des chambres dans `images/chambres/`), jamais pour le texte ni les boutons. Les médaillons sont générés par un script Python (plante + un détail du personnage, vert lierre + rose, 200 × 200) : en refaire un plutôt que de retoucher le SVG à la main.
- Réutiliser les classes existantes (`section`, `split`, `stack`, `arch`, `photo`, `carte`, `checks`, `cta-band`…) plutôt que d’en inventer.
- Photos : 2000 px de large au plus, moins de 600 Ko. Vidéos : H.264, moins de 25 Mo (limite Cloudflare), en boucle silencieuse avec bouton pause (`.loop-media`).

## Contenu : décisions prises avec Étienne (propriétaire)

- Prix : la grille Google Sheets d’Étienne fait foi. Toujours « à partir de » ; hors taxes pour les séminaires ; jamais de prix sur l’accueil.
- Delphine est la directrice : elle répond et accueille. Le chef n’est pas nommé (« notre chef ») tant qu’il n’est pas confirmé.
- Ne jamais parler de baignade (le lac est interdit à la baignade).
- Mariages : repas uniquement par notre chef (pas de traiteur extérieur pour l’instant), fête jusqu’à 4 h, acompte de 30 %.
- Nom unique : « Château d’Herbelon ». « HAPPY SHELTER HERBELON » seulement dans les mentions légales. Plus de coliving ni de coworking.
- Hôtel non classé : n’afficher aucune étoile.
- Séminaires : le château **n’est pas privatisé par défaut**, mais le groupe y est le plus souvent seul (on évite d’accueillir plusieurs groupes à la fois) ; la privatisation complète, qui le garantit, se demande et se chiffre dans le devis (décision d’Étienne du 30/11). Mariages, retraites et week-ends entre proches restent privatisés. Sur l’accueil, on garde « Rien qu’à vous de septembre à juin ».
- Plus jamais « guinguette », nulle part (site, fiches, plaquettes, réseaux) : on dit « le bar », « le bar sous les arbres », « restaurant et bar » (décision d’Étienne du 9/12).
- Cheminée : on peut parler de la grande cheminée du salon, mais pas d’un feu allumé (« au coin du feu », « feu qui crépite ») : elle n’est pas allumée pour le moment (30/11).
- Ton : direct, concret, chaleureux, vouvoiement. Mots à éviter : niché, écrin, havre de paix, cadre exceptionnel, unique, prestigieux, magique, « n’hésitez pas », « chez des amis ».
- Ne jamais publier l’adresse e-mail personnelle d’Étienne : seulement contact@chateaudherbelon.com.
- Le positionnement complet est dans le projet Claude « Chateau d’Herbelon » (`claude/positionnement-externe.md`).

## En production depuis le 20 novembre 2026

- Le site est ouvert aux moteurs : pas de `noindex`, `robots.txt` avec la ligne `Sitemap:`. La vérification signale une erreur si le blocage revient.
- Anciennes adresses Wix : redirections 301 dans `_redirects` (une ligne par adresse ; forme accentuée et forme encodée `%C3%A9` pour les adresses avec accents).
- Fichiers non servis sur le site : liste dans `.assetsignore` (CLAUDE.md, README.md, src/, tools/…).
- Le site est servi sur **www.chateaudherbelon.com** (confirmé par Étienne le 24/11) : utiliser uniquement cette adresse dans les liens externes (Buffer, annuaires, e-mails, réseaux sociaux), jamais l’adresse workers.dev.
- Fichiers pour Instagram (reel, couvertures, stories, photos recadrées 4:5) : `images/instagram/` ; photos des posts Google (4:3, 1200 × 900, sans texte) : `images/google/`. Appelés par Buffer depuis www.chateaudherbelon.com. Ne pas les supprimer tant que des publications programmées les utilisent.
- Reste à faire côté Cloudflare et Google (par Étienne) : redirection de chateaudherbelon.com vers www, désactivation de l’adresse workers.dev, déclaration dans Google Search Console avec le plan du site.
