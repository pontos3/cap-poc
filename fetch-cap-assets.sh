#!/usr/bin/env bash
set -euo pipefail

# Versions épinglées (modifiables selon vos besoins)
WIDGET_VERSION="${1:-0.1.68}"
WASM_VERSION="${2:-0.0.8}"
TARGET_DIR="${3:-./assets}"

CDN_BASE="https://cdn.jsdelivr.net/npm"

echo "Création du répertoire cible : ${TARGET_DIR}"
mkdir -p "${TARGET_DIR}"

echo "Téléchargement de widget.js (cap-widget@${WIDGET_VERSION})..."
curl -fsSL "${CDN_BASE}/cap-widget@${WIDGET_VERSION}" -o "${TARGET_DIR}/widget.js"

echo "Téléchargement de cap_wasm_bg.wasm (@cap.js/wasm@${WASM_VERSION})..."
curl -fsSL "${CDN_BASE}/@cap.js/wasm@${WASM_VERSION}/browser/cap_wasm_bg.wasm" -o "${TARGET_DIR}/cap_wasm_bg.wasm"

echo "Téléchargement de hashwx.wasm (@cap.js/wasm@${WASM_VERSION})..."
curl -fsSL "${CDN_BASE}/@cap.js/wasm@${WASM_VERSION}/browser/hashwx.wasm" -o "${TARGET_DIR}/hashwx.wasm"

# Vérification rapide que les fichiers ne sont pas vides et que les .wasm ont bien le magic number WebAssembly (\0asm)
for file in widget.js cap_wasm_bg.wasm hashwx.wasm; do
    if [ ! -s "${TARGET_DIR}/${file}" ]; then
        echo "Erreur : ${file} est vide ou manquant." >&2
        exit 1
    fi
done

for wasm in cap_wasm_bg.wasm hashwx.wasm; do
    MAGIC=$(head -c 4 "${TARGET_DIR}/${wasm}" | od -An -tx1 | tr -d ' ')
    if [ "${MAGIC}" != "0061736d" ]; then
        echo "Erreur : ${wasm} n'est pas un binaire WebAssembly valide (en-tête ${MAGIC})." >&2
        exit 1
    fi
done

echo "Succès ! Fichiers récupérés et vérifiés dans ${TARGET_DIR} :"
ls -lh "${TARGET_DIR}"
