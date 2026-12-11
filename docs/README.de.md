<div align="center">

<img src="../public/icon.svg" alt="My Expense" width="96" height="96" />

# My Expense

**Wohin ist mein Geld diesen Monat geflossen?** Ein schneller, privater Ausgaben-Tracker, der offline funktioniert, auf dem Handy und im Browser.

[**App öffnen**](https://expense-bill.vercel.app) · [Fehler melden](https://github.com/Ssuppanut/My-Expense/issues) · [Datenschutz](https://expense-bill.vercel.app/privacy)

[English](../README.md) · [ไทย](README.th.md) · **Deutsch** · [Español](README.es.md) · [Français](README.fr.md) · [Bahasa Indonesia](README.id.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Português](README.pt.md) · [中文](README.zh.md)

</div>

<p align="center">
  <img src="screenshots/dashboard-light.png" alt="Monatsübersicht" width="19%" />
  <img src="screenshots/quick-add.png" alt="Schnell erfassen mit Rechner" width="19%" />
  <img src="screenshots/transactions.png" alt="Einträge nach Tag gruppiert" width="19%" />
  <img src="screenshots/bills.png" alt="Rechnungen und Abos" width="19%" />
  <img src="screenshots/dashboard-dark.png" alt="Dunkles Design" width="19%" />
</p>

## Was ist das?

My Expense ist eine kleine App für alle, die wissen wollen, wohin ihr Geld geht, ohne Tabellen, Konto oder Werbung. Betrag eintippen, Kategorie antippen, fertig. Die Übersicht zeigt den Monat auf einen Blick.

Alles wird **auf Ihrem Gerät** gespeichert. Es gibt keine Anmeldung und keinen Server, der Ihre Daten hält. Backups sind optional und liegen in Ihrer Hand.

## Funktionen

- **Ausgaben in Sekunden erfassen.** Betrag auf dem eigenen Ziffernblock eingeben, dann eine Kategorie antippen, und es ist gespeichert. Der Ziffernblock ist auch ein Rechner (`+ - × ÷`), zum Beispiel `65 + 35 × 2`. Ein optionaler Name schlägt frühere Namen samt Kategorie vor.
- **Monatsübersicht.** Ein Ringdiagramm mit der Monatssumme in der Mitte, die Veränderung zum Vormonat, eine sortierte Kategorieliste, ein Ausgabentempo-Diagramm, Highlights und letzte Einträge. Mit den Pfeilen wechseln Sie den Monat.
- **Einträge.** Nach Tag gruppiert, mit Suche, Kategoriefiltern, Bearbeiten, Löschen mit Rückgängig und „Diesen Monat leeren“ mit Rückgängig.
- **Rechnungen und Abos.** Monatlich oder jährlich, mit optionalem Enddatum, Pausieren und Fortsetzen, einer Fälligkeitsliste und einer Übersicht der Fixkosten. Eine Rechnung wird an jedem Fälligkeitstag automatisch als Ausgabe gebucht, und „Frühere Abbuchungen nachtragen“ füllt ältere Monate auf.
- **Eigene Kategorien.** Standardkategorien anpassen oder neue mit Symbol und Farbe anlegen.
- **Sichern und umziehen.** JSON-Backup exportieren und importieren (auf dem Handy öffnet sich das Teilen-Menü), CSV importieren und exportieren, dazu eine sanfte Erinnerung nach 30 Tagen. Optional verbinden Sie **Google Drive**, um eine Kopie in einem versteckten App-Ordner abzulegen, den nur diese App lesen kann.
- **Für die ganze Welt.** 10 Sprachen und 20 Anzeigewährungen, die standardmäßig dem Gerät folgen, helles, dunkles oder automatisches Design, Bottom Sheets auf dem Handy sowie Menüs und ein großer Kalender am Desktop.
- **Funktioniert offline.** Als PWA läuft alles nach dem ersten Besuch ohne Verbindung, und sie lässt sich wie eine normale App installieren.

## Verwenden

### Im Browser

Öffnen Sie **<https://expense-bill.vercel.app>**. Zum Ausprobieren tippen Sie in der leeren Übersicht auf „Beispieldaten laden“.

### Auf Handy oder Computer installieren

- **iPhone oder iPad (Safari):** Teilen, dann **Zum Home-Bildschirm**
- **Android (Chrome):** Menü, dann **App installieren** (oder **Zum Startbildschirm hinzufügen**)
- **Desktop (Chrome oder Edge):** das Installationssymbol in der Adressleiste

### Eigene Kopie betreiben

Sie können das Projekt klonen und sofort nutzen. Sie brauchen Node.js 20.19+ oder 22.12+ und npm.

```bash
git clone https://github.com/Ssuppanut/My-Expense.git
cd My-Expense
npm install
npm run dev
```

Öffnen Sie <http://localhost:5173>. Zum Veröffentlichen führen Sie `npm run build` aus und laden den Ordner `dist/` bei einem beliebigen statischen Hoster hoch (Vercel, Netlify, Cloudflare Pages, GitHub Pages und andere). Alle Routen müssen auf `index.html` zurückfallen, wie es `vercel.json` für Vercel tut.

### Google Drive auf der eigenen Domain

Die Google-Anmeldung ist an die in Google Cloud registrierten Adressen gebunden. Der Drive-Button auf einer anderen Domain braucht daher Ihre eigene Client-ID. Alles andere funktioniert auch ohne.

1. Aktivieren Sie in Google Cloud die **Google Drive API** und erstellen Sie eine **OAuth-Client-ID** vom Typ „Webanwendung“.
2. Tragen Sie Ihre Adresse (und `http://localhost:5173` für die Entwicklung) unter **Autorisierte JavaScript-Quellen** ein.
3. Fügen Sie auf dem Zustimmungsbildschirm den Scope `https://www.googleapis.com/auth/drive.appdata` hinzu.
4. Tragen Sie die Client-ID in eine `.env.local` ein: `VITE_GOOGLE_CLIENT_ID=your-id.apps.googleusercontent.com`

## Ihre Daten und Datenschutz

- Die Daten liegen in der IndexedDB Ihres Browsers auf diesem Gerät. Wer die Browserdaten löscht oder das Handy wechselt, verliert sie, also sichern Sie regelmäßig.
- Die App hat keine Analyse, keine Werbung und kein Konto. Nichts wird versendet, solange Sie Google Drive nicht selbst verbinden.
- Mit Drive fragt die App nur die Berechtigung `drive.appdata` an: eine Backup-Datei in einem versteckten Ordner. Ihre anderen Drive-Dateien kann sie nicht sehen. Sie können die Verbindung jederzeit trennen.
- Die Daten gelten pro Adresse. Eine Kopie auf einer anderen Domain startet leer, bis Sie ein Backup einspielen.

Die vollständige Erklärung steht unter [/privacy](https://expense-bill.vercel.app/privacy).

## Für Entwickler

Code-Aufbau, Datenmodell, Skripte, Tests und das Hinzufügen einer Sprache stehen in der [englischen README](../README.md#for-developers) und in [DECISIONS.md](../DECISIONS.md).

## Übersetzungen

App und diese Seite gibt es in 10 Sprachen. Alle Übersetzungen stammen von einem KI-Assistenten und sollten von Muttersprachlern geprüft werden. Pull Requests, die eine Übersetzung verbessern, sind sehr willkommen.
