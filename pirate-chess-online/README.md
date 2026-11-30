# Grand Line Chess – Pirate Edition 🏴‍☠️

Android-Schach für **zwei echte Spieler über das Internet**, gestaltet in einem eigenständigen Piraten-/Anime-Look. Alle Schachregeln werden durch [chess.js](https://github.com/jhlywa/chess.js) validiert.

## Features

- Online-Partien zu zweit per sechsstelliger Raumkennung, **ohne Anmeldung**
- Gastgeber spielt Weiß, eingeladener Spieler Schwarz
- WebRTC-Datenkanal über öffentliches [PeerJS-Cloud-Signaling](https://peerjs.com/server/cloud); die Schachzüge laufen direkt zwischen den Geräten
- Vollständige Schachzüge, Schach/Schachmatt, Remis, Rochade, En passant, Bauernumwandlung
- Remis anbieten, Aufgabe, Revanche, Signal-Emojis, PGN-Export
- Einzelprofil pro Installation: **Punkte, Siege, Niederlagen, Remis, Partien, Siegquote und beste Siegesserie**
- Offline: zwei Spieler an einem Gerät (ohne Auswirkung auf das Online-Profil)
- Touch-Oberfläche, anpassbares Brett, eigene Vektorgrafiken

## Online-Modus – wichtige Grenzen

Der öffentliche PeerJS-Service dient nur zur Vermittlung. **Beide Telefone müssen während einer Online-Partie geöffnet und mit dem Internet verbunden bleiben.** Es gibt keinen eigenbetriebenen TURN-Server, kein Matchmaking und keine cloudbasierte Speicherung: Manche Mobilfunk-Netze bzw. Router blockieren die direkte WebRTC-Verbindung. In diesem Fall hilft oft, ein Gerät über ein anderes Netzwerk zu verbinden. Für garantierte Erreichbarkeit wäre später ein eigener TURN-/Spielserver nötig.

Das persönliche Profil wird lokal auf **diesem** Gerät gespeichert (`localStorage`) und nicht zwischen Geräten synchronisiert. Die Wertung ist **3 Punkte je Sieg, 1 Punkt je Remis, 0 Punkte je Niederlage**. Ergebnisse werden pro eindeutiger Match-ID einmal gezählt. Der Gastgeber hat die Autorität über die Spielzüge; das ist **keine manipulationssichere Rangliste**.

## Lokal starten

Voraussetzungen: Node.js 22+, Android SDK (Platform 36 und Build Tools 36.0.0), JDK 21.

```bash
npm install
npm test
npm run dev
```

## Android-APK bauen

```bash
npm install
npm run build
npm run assets
ANDROID_HOME=/pfad/zum/android-sdk bash scripts/build-apk.sh
```

Datei: `build-native/outputs/GrandLineChess-v1.0.1-Android.apk`. Die installierbare App nutzt eine schlanke native Android-WebView mit sicherer `https://appassets.androidplatform.net`-Origin. Die Startseite wird direkt aus der APK geladen, damit kein externer Webserver benötigt wird. Das fertige Web-Bundle ist vollständig in der APK enthalten; nur Online-Partien benötigen Internet.

**Wichtig für Updates:** Die Signatur wird bei lokalen Builds in `build-native/development.keystore` angelegt. Diesen Schlüssel privat sichern und bei späteren Builds über `CHESS_KEYSTORE=/pfad/zum/schluessel` wiederverwenden. Bei Verlust ist ein über die vorhandene App installierbares Update nicht mehr möglich. GitHub Actions verwendet ohne konfigurierten Schlüssel eine neue Testsignatur pro Lauf. Für Store-Veröffentlichungen einen eigenen, langfristig gesicherten Release-Schlüssel nutzen. Die Paketkennung lautet `de.sehoba.grandlinechess`.

Der native Build kommt ohne Gradle-/Maven-Netzwerkdownloads aus.

## GitHub Actions

Die Workflow-Datei `.github/workflows/grand-line-chess-apk.yml` im Repository baut das Android-APK aus diesem Unterprojekt und speichert es als herunterladbares GitHub-Actions-Artefakt.

Der Stil ist eine **eigene Piraten-Hommage**, keine offizielle One-Piece-Veröffentlichung; keine geschützten Figurenbilder oder Logos sind enthalten.
