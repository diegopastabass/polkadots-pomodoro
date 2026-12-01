#!/usr/bin/env bash
# Despliega hosting + reglas/índices de Firestore usando .env.local
#   ./scripts/deploy.sh            → todo
#   ./scripts/deploy.sh hosting    → solo hosting
#   ./scripts/deploy.sh firestore  → solo reglas e índices
set -euo pipefail
cd "$(dirname "$0")/.."

ENV_FILE=".env.local"
if [[ ! -f "$ENV_FILE" ]]; then
  echo "✗ No existe $ENV_FILE. Copia .env.example a $ENV_FILE y rellénalo." >&2
  exit 1
fi

set -a
# shellcheck disable=SC1090
source "$ENV_FILE"
set +a

: "${FIREBASE_PROJECT_ID:?Falta FIREBASE_PROJECT_ID en $ENV_FILE}"
: "${VITE_FIREBASE_API_KEY:?Falta VITE_FIREBASE_API_KEY en $ENV_FILE}"

if [[ -n "${GOOGLE_APPLICATION_CREDENTIALS:-}" ]]; then
  if [[ ! -f "$GOOGLE_APPLICATION_CREDENTIALS" ]]; then
    echo "✗ GOOGLE_APPLICATION_CREDENTIALS apunta a un archivo inexistente: $GOOGLE_APPLICATION_CREDENTIALS" >&2
    exit 1
  fi
  export GOOGLE_APPLICATION_CREDENTIALS
  echo "→ Usando cuenta de servicio: $GOOGLE_APPLICATION_CREDENTIALS"
else
  unset GOOGLE_APPLICATION_CREDENTIALS
  echo "→ Usando la sesión de 'firebase login'"
fi

TARGET="${1:-all}"
case "$TARGET" in
  hosting)   ONLY="hosting" ;;
  firestore) ONLY="firestore" ;;
  all)       ONLY="hosting,firestore" ;;
  *) echo "Uso: $0 [all|hosting|firestore]" >&2; exit 1 ;;
esac

if [[ "$ONLY" == *hosting* ]]; then
  echo "→ Compilando…"
  npm run build
fi

echo "→ Desplegando ($ONLY) en $FIREBASE_PROJECT_ID…"
npx firebase deploy --project "$FIREBASE_PROJECT_ID" --only "$ONLY" --non-interactive
echo "✓ Listo: https://$FIREBASE_PROJECT_ID.web.app"
