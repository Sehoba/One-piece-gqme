#!/usr/bin/env bash
set -euo pipefail

repo_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
sdk_dir="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}"
if [[ -z "$sdk_dir" || ! -d "$sdk_dir/build-tools" ]]; then
  echo 'ANDROID_HOME muss auf ein installiertes Android SDK zeigen.' >&2
  exit 1
fi

tools_dir="$sdk_dir/build-tools/36.0.0"
android_jar="$sdk_dir/platforms/android-36/android.jar"
build_dir="$repo_dir/build-native"
if [[ ! -x "$tools_dir/aapt2" || ! -f "$android_jar" ]]; then
  echo 'Erforderlich: Android SDK Platform 36 und Build-Tools 36.0.0' >&2
  exit 1
fi
mkdir -p "$build_dir/res/drawable" "$build_dir/gen" "$build_dir/classes" "$build_dir/dex" "$build_dir/outputs"

cp "$repo_dir/assets/icon-only.png" "$build_dir/res/drawable/icon.png"

"$tools_dir/aapt2" compile --dir "$build_dir/res" -o "$build_dir/compiled.zip"
"$tools_dir/aapt2" link -o "$build_dir/unsigned.apk" \
  -I "$android_jar" \
  --manifest "$repo_dir/native/AndroidManifest.xml" \
  -R "$build_dir/compiled.zip" \
  --min-sdk-version 24 \
  --target-sdk-version 35 \
  --version-code 2 \
  --version-name 1.0.1 \
  -A "$repo_dir/dist" \
  --java "$build_dir/gen"

source_files=("$repo_dir/native/MainActivity.java" "$build_dir/gen/de/sehoba/grandlinechess/R.java")
if command -v javac >/dev/null 2>&1; then
  javac -source 8 -target 8 -encoding UTF-8 -classpath "$android_jar" -d "$build_dir/classes" "${source_files[@]}"
elif [[ -n "${ECJ_JAR:-}" && -f "$ECJ_JAR" ]]; then
  java -jar "$ECJ_JAR" -source 8 -target 8 -encoding UTF-8 -classpath "$android_jar" -d "$build_dir/classes" "${source_files[@]}"
else
  echo 'Ein Java-Compiler (javac) oder ECJ_JAR wird benötigt.' >&2
  exit 1
fi

mapfile -d '' compiled_classes < <(find "$build_dir/classes" -name '*.class' -print0)
"$tools_dir/d8" --lib "$android_jar" --min-api 24 --output "$build_dir/dex" "${compiled_classes[@]}"
(cd "$build_dir/dex" && zip -q -u "$build_dir/unsigned.apk" classes.dex)
"$tools_dir/zipalign" -f 4 "$build_dir/unsigned.apk" "$build_dir/aligned.apk"

# Eigenen Keystore für Folgeversionen via CHESS_KEYSTORE übergeben und sicher aufbewahren.
keystore_path="${CHESS_KEYSTORE:-$build_dir/development.keystore}"
if [[ ! -f "$keystore_path" ]]; then
  keytool -genkeypair -keystore "$keystore_path" -storepass 'grandline-dev-pass' \
    -alias grandline -keypass 'grandline-dev-pass' -keyalg RSA -keysize 3072 \
    -validity 3650 -dname 'CN=Grand Line Chess Test,O=Independent Game, C=DE' -noprompt >/dev/null 2>&1
fi

output_path="$build_dir/outputs/GrandLineChess-v1.0.1-Android.apk"
"$tools_dir/apksigner" sign --ks "$keystore_path" --ks-key-alias grandline \
  --ks-pass 'pass:grandline-dev-pass' --key-pass 'pass:grandline-dev-pass' \
  --out "$output_path" "$build_dir/aligned.apk"
"$tools_dir/apksigner" verify --verbose "$output_path"
echo "FERTIGE APK: $output_path"
