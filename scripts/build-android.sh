#!/bin/bash
# Fail fast so a broken build aborts `yarn release` (run from release-it's after:bump hook)
set -euo pipefail

export NODE_ENV=production

# --play: an Android App Bundle for Google Play, with no extension repository built in and no GitHub updates
# (EXPO_PUBLIC_DISTRIBUTION=play), signed with the upload key. Without it: the GitHub release APKs.
PLAY=false
[[ "${1:-}" == "--play" ]] && PLAY=true
if $PLAY; then
  export EXPO_PUBLIC_DISTRIBUTION=play
  # A Metro cache of its own: one shared with a GitHub build would reuse code built without the flag, and the user's
  # running Metro resets the shared one (CLAUDE.md, "Android builds")
  export TMPDIR="$PWD/android/build/play-tmp"
  rm -rf "$TMPDIR" && mkdir -p "$TMPDIR"
fi

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[0;33m'
BLUE='\033[0;34m'
MAGENTA='\033[0;35m'
CYAN='\033[0;36m'
NC='\033[0m'

print_step() {
  echo ""
  echo -e "${BLUE}╔═══════════════════════════════════════════════════════════════════════════╗${NC}"
  echo -e "${BLUE}║${NC} ${YELLOW}🚀 $1${NC}"
  echo -e "${BLUE}╚═══════════════════════════════════════════════════════════════════════════╝${NC}"
  echo ""
}

# Gradle doesn't count EXPO_PUBLIC_DISTRIBUTION as an input of createBundleReleaseJsAndAssets, so both builds rerun
# it (`--rerun`): a Play build right after a GitHub one (yarn release runs both) otherwise ships the GitHub JS.
# `|| true`: with pipefail, grep -q stopping at the first match fails unzip with SIGPIPE, which read as no match.
bundle_names_official_repository() {
  { unzip -p "$2" "$1" || true; } | grep -aq "uwumilabs/react-native-consumet/refs/heads/main"
}

print_step "STEP 1: BUNDLING JAVASCRIPT CODE"
npx react-native bundle --platform android --dev false --entry-file ./src/app/_layout.tsx --bundle-output android/app/src/main/assets/index.android.bundle --assets-dest android/app/src/main/res

if $PLAY; then
  print_step "STEP 2: BUILDING THE PLAY BUNDLE"
  UPLOAD_KEYSTORE="${UWUMI_UPLOAD_KEYSTORE_PATH:-$HOME/.uwumi-keys/uwumi-upload.keystore}"
  if [[ -z "${UWUMI_UPLOAD_KEYSTORE_PASSWORD:-}" && -f .env ]]; then
    UWUMI_UPLOAD_KEYSTORE_PASSWORD="$(sed -n 's/^UWUMI_UPLOAD_KEYSTORE_PASSWORD=//p' .env | sed -E "s/^[\"'](.*)[\"']$/\1/")"
  fi
  if [[ -f "$UPLOAD_KEYSTORE" && -n "$UWUMI_UPLOAD_KEYSTORE_PASSWORD" ]]; then
    export UWUMI_UPLOAD_KEYSTORE_PATH="$UPLOAD_KEYSTORE" UWUMI_UPLOAD_KEYSTORE_PASSWORD
  else
    echo -e "${YELLOW}No upload key ($UPLOAD_KEYSTORE, UWUMI_UPLOAD_KEYSTORE_PASSWORD): signing with the debug key, so Play won't take this bundle${NC}"
  fi
  mkdir -p android/build
  echo "Full log: android/build/gradle-play.log"
  if ! (cd android && ./gradlew --no-daemon :app:createBundleReleaseJsAndAssets --rerun :app:bundleRelease >build/gradle-play.log 2>&1); then
    tail -n 40 android/build/gradle-play.log
    exit 1
  fi
  VERSION="$(node -p "require('./app.json').expo.version")"
  AAB="android/app/build/outputs/bundle/release/uwumi-v${VERSION}.aab"
  mv android/app/build/outputs/bundle/release/app-release.aab "$AAB"
  # What ships must not name uwumi's own extension repository (src/constants/config.ts drops it from Play builds)
  if bundle_names_official_repository base/assets/index.android.bundle "$AAB"; then
    rm "$AAB"
    echo -e "${RED}The Play bundle still contains the official repository URL${NC}" >&2
    exit 1
  fi
  echo -e "${GREEN}✅ $AAB${NC}"
  exit 0
fi

print_step "STEP 2: CHANGING DIRECTORY TO ANDROID"
cd android

print_step "STEP 5: BUILDING RELEASE APK"
# Full output goes to a log: release-it runs this hook through exec(), which kills it past ~1MB of output
mkdir -p build
echo "Full log: android/build/gradle-release.log"
if ! ./gradlew :app:createBundleReleaseJsAndAssets --rerun :app:assembleRelease >build/gradle-release.log 2>&1; then
  tail -n 40 build/gradle-release.log
  exit 1
fi

cd ..

for APK in android/app/build/outputs/apk/release/*.apk; do
  if ! bundle_names_official_repository assets/index.android.bundle "$APK"; then
    echo -e "${RED}$(basename "$APK") was built with the Play build's JS (no official repository)${NC}" >&2
    exit 1
  fi
done

# Releases used to be signed with React Native's public debug key, so the APKs move to uwumi's own key with a
# rotation proof (signing/android-key-rotation.lineage): Android 9+ updates to the new key and refuses APKs signed
# only with the old one; Android 7–8.1 can't rotate, so they keep the old key's v2 signature and still update.
print_step "STEP 6: SIGNING RELEASE APKS"
KEYSTORE="${UWUMI_KEYSTORE_PATH:-$HOME/.uwumi-keys/uwumi-release.keystore}"
if [[ -z "${UWUMI_KEYSTORE_PASSWORD:-}" && -f .env ]]; then
  UWUMI_KEYSTORE_PASSWORD="$(sed -n 's/^UWUMI_KEYSTORE_PASSWORD=//p' .env | sed -E "s/^[\"'](.*)[\"']$/\1/")"
fi
export UWUMI_KEYSTORE_PASSWORD
if [[ ! -f "$KEYSTORE" || -z "$UWUMI_KEYSTORE_PASSWORD" ]]; then
  echo -e "${RED}Release keystore or UWUMI_KEYSTORE_PASSWORD missing (keystore: $KEYSTORE)${NC}" >&2
  exit 1
fi
SDK_DIR="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-$HOME/Library/Android/sdk}}"
APKSIGNER="$(ls -d "$SDK_DIR"/build-tools/*/ | sort -V | tail -n 1)apksigner"
for APK in android/app/build/outputs/apk/release/*.apk; do
  "$APKSIGNER" sign \
    --ks android/app/debug.keystore --ks-key-alias androiddebugkey --ks-pass pass:android --key-pass pass:android \
    --next-signer --ks "$KEYSTORE" --ks-key-alias uwumi --ks-pass env:UWUMI_KEYSTORE_PASSWORD \
    --lineage signing/android-key-rotation.lineage --rotation-min-sdk-version 28 \
    --v4-signing-enabled false \
    "$APK"
  "$APKSIGNER" verify --min-sdk-version 24 "$APK"
  echo "Signed $(basename "$APK")"
done

echo ""
echo -e "${GREEN}╔═══════════════════════════════════════════════════════════════════════════╗${NC}"
echo -e "${GREEN}║${NC} ${GREEN}✅ BUILD COMPLETED SUCCESSFULLY${NC}"
echo -e "${GREEN}╚═══════════════════════════════════════════════════════════════════════════╝${NC}"
echo ""