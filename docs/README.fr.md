<div align="center">

<img src="../public/icon.svg" alt="My Expense" width="96" height="96" />

# My Expense

**Où est passé mon argent ce mois-ci ?** Un suivi de dépenses rapide et privé qui fonctionne hors ligne, sur mobile comme dans le navigateur.

[**Ouvrir l’app**](https://expense-bill.vercel.app) · [Signaler un bug](https://github.com/Ssuppanut/My-Expense/issues) · [Confidentialité](https://expense-bill.vercel.app/privacy)

[English](../README.md) · [ไทย](README.th.md) · [Deutsch](README.de.md) · [Español](README.es.md) · **Français** · [Bahasa Indonesia](README.id.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Português](README.pt.md) · [中文](README.zh.md)

</div>

<p align="center">
  <img src="screenshots/dashboard-light.png" alt="Résumé mensuel" width="19%" />
  <img src="screenshots/quick-add.png" alt="Ajout rapide avec calculatrice" width="19%" />
  <img src="screenshots/transactions.png" alt="Dépenses regroupées par jour" width="19%" />
  <img src="screenshots/bills.png" alt="Factures et abonnements" width="19%" />
  <img src="screenshots/dashboard-dark.png" alt="Thème sombre" width="19%" />
</p>

## De quoi s’agit-il

My Expense est une petite app pour savoir où va votre argent, sans tableur, sans compte et sans publicité. Vous saisissez un montant, touchez une catégorie, et c’est fini. Le résumé montre le mois d’un coup d’œil.

Tout est stocké **sur votre appareil**. Il n’y a ni inscription ni serveur qui conserve vos données. Les sauvegardes sont facultatives et restent entre vos mains.

## Fonctionnalités

- **Saisir une dépense en quelques secondes.** Le montant se tape sur un clavier dédié, puis une touche sur une catégorie enregistre. Le clavier fait aussi calculatrice (`+ - × ÷`), par exemple `65 + 35 × 2`. Un nom facultatif propose les noms précédents et leur catégorie.
- **Résumé mensuel.** Un anneau avec le total du mois au centre, l’évolution par rapport au mois précédent, une liste de catégories classée, un graphique du rythme de dépense, des points forts et les dernières dépenses. Changez de mois avec les flèches.
- **Liste des dépenses.** Regroupée par jour, avec recherche, filtres par catégorie, modification, suppression avec Annuler et « Vider ce mois » avec Annuler.
- **Factures et abonnements.** Mensuels ou annuels, avec date de fin facultative, pause et reprise, une liste des échéances et un résumé des coûts fixes. Chaque facture est enregistrée automatiquement comme dépense à son échéance, et « Compléter les prélèvements passés » répare les mois plus anciens.
- **Vos propres catégories.** Modifiez celles par défaut ou ajoutez les vôtres, avec icône et couleur.
- **Sauvegarde et transfert.** Export et import d’une sauvegarde JSON (la feuille de partage s’ouvre sur mobile), import et export CSV, et un rappel discret après 30 jours. Vous pouvez aussi connecter **Google Drive** pour garder une copie dans un dossier caché que seule cette app peut lire.
- **Pour le monde entier.** 10 langues et 20 devises d’affichage qui suivent votre appareil par défaut, thème clair, sombre ou automatique, feuilles du bas sur mobile, menus et grand calendrier sur ordinateur.
- **Fonctionne hors ligne.** C’est une PWA : après la première visite, tout marche sans connexion et elle s’installe comme une vraie app.

## Utilisation

### Dans le navigateur

Ouvrez **<https://expense-bill.vercel.app>**. Pour regarder d’abord, touchez « Charger des données d'exemple » dans le résumé vide.

### Installer sur mobile ou ordinateur

- **iPhone ou iPad (Safari) :** Partager, puis **Sur l’écran d’accueil**
- **Android (Chrome) :** menu, puis **Installer l’application** (ou **Ajouter à l’écran d’accueil**)
- **Ordinateur (Chrome ou Edge) :** l’icône d’installation dans la barre d’adresse

### Lancer votre propre copie

Vous pouvez le cloner et l’utiliser tout de suite. Il faut Node.js 20.19+ ou 22.12+ et npm.

```bash
git clone https://github.com/Ssuppanut/My-Expense.git
cd My-Expense
npm install
npm run dev
```

Ouvrez <http://localhost:5173>. Pour publier votre copie, lancez `npm run build` et déposez le dossier `dist/` chez n’importe quel hébergeur statique (Vercel, Netlify, Cloudflare Pages, GitHub Pages, etc.). Toutes les routes doivent retomber sur `index.html`, comme le fait `vercel.json` pour Vercel.

### Google Drive sur votre propre domaine

La connexion Google est liée aux adresses enregistrées dans Google Cloud : le bouton Drive sur un autre domaine demande donc votre propre client ID. Tout le reste fonctionne sans.

1. Dans Google Cloud, activez la **Google Drive API** et créez un **ID client OAuth** de type « Application Web ».
2. Ajoutez l’adresse de votre site (et `http://localhost:5173` pour le développement) dans **Origines JavaScript autorisées**.
3. Sur l’écran de consentement, ajoutez le scope `https://www.googleapis.com/auth/drive.appdata`.
4. Mettez l’ID client dans un fichier `.env.local` : `VITE_GOOGLE_CLIENT_ID=your-id.apps.googleusercontent.com`

## Vos données et la confidentialité

- Les données vivent dans l’IndexedDB de votre navigateur, sur cet appareil. Effacer les données du navigateur ou changer de téléphone les supprime, pensez donc à sauvegarder.
- L’app n’a ni analyse, ni publicité, ni compte. Rien n’est envoyé nulle part tant que vous ne connectez pas Google Drive.
- Avec Drive, l’app demande seulement l’autorisation `drive.appdata` : un fichier de sauvegarde dans un dossier caché. Elle ne voit pas vos autres fichiers Drive. Vous pouvez vous déconnecter à tout moment.
- Les données sont stockées par adresse : une copie sur un autre domaine démarre vide tant que vous ne restaurez pas une sauvegarde.

La politique complète se trouve à l’adresse [/privacy](https://expense-bill.vercel.app/privacy).

## Pour les développeurs

La structure du code, le modèle de données, les scripts, les tests et l’ajout d’une langue sont décrits dans le [README en anglais](../README.md#for-developers) et dans [DECISIONS.md](../DECISIONS.md).

## Traductions

L’app et cette page existent en 10 langues. Toutes les traductions ont été écrites par un assistant IA et doivent être relues par des locuteurs natifs. Les pull requests qui améliorent une traduction sont les bienvenues.
