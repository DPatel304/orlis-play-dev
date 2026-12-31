#!/usr/bin/env bash
# Builds the Android app: android/build.sh <aarch64|x86_64> [--debug]   (after `npm ci` in app/; needs the Android SDK, ANDROID_HOME and NDK_HOME)
# aarch64 is a TV box; x86_64 is the virtual one the checks use. Android's project is made afresh each time (gen/), with our few files (overlay/) on top.
set -euo pipefail
cd "$(dirname "$0")/../app"
npm run client:web
npm run build:pad
cp -r dist-pad pads client/dist/
cd ../android
rm -rf gen/android
npm run -- tauri android init --ci --skip-targets-install
npm run -- tauri icon ../app/client/src-tauri/icons/icon.png -o "${TMPDIR:-/tmp}/orlis-icons"
cp -r "${TMPDIR:-/tmp}/orlis-icons/android/." gen/android/app/src/main/res/
cp -r overlay/. gen/android/app/src/main/
rm -rf gen/android/app/src/main/res/values-night
npm run -- tauri android build --ci --apk --target "$1" ${VERSION:+--config "{\"version\":\"$VERSION\"}"} "${@:2}"
find gen/android/app/build/outputs/apk -name '*.apk'
