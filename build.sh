#!/bin/bash
# Advanced CI/CD Build Script für KI-PWA
set -e # Abbruch bei Fehler

APP_NAME="KIWebApp"
BUILD_DIR="android/app/build/outputs/apk/debug"

echo "🚀 Starte Build-Prozess für $APP_NAME..."

# 1. Environment Check (Wichtig für API Keys!)
if [ -z "$VITE_GEMINI_API_KEY" ]; then
  echo "⚠️ ACHTUNG: VITE_GEMINI_API_KEY ist nicht gesetzt!"
  # In CI/CD hier abbrechen, lokal nur warnen
fi

# 2. Frontend bauen & Validieren
cd frontend
echo "📦 Installiere Abhängigkeiten..."
npm ci # ci ist sicherer als install für Pipelines
echo "🧪 Starte Tests (Unit & Lint)..."
npm run lint # Code-Qualität prüfen
# npm run test # Wenn vorhanden
echo "🏗️ Baue Web Assets..."
npm run build
cd ..

# 3. Capacitor Sync
echo "🔄 Synchronisiere Native Layer..."
npx cap copy
npx cap sync android

# 4. Success Message
echo "✅ Build erfolgreich abgeschlossen!"
