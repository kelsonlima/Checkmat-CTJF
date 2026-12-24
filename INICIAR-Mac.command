#!/bin/sh
cd "$(dirname "$0")" || exit 1
if ! command -v node >/dev/null 2>&1; then
  echo "Falta instalar o Node.js. Baixe a versao LTS, instale e abra este arquivo de novo."
  open https://nodejs.org/
  exit 1
fi
node servidor.js --abrir
