#!/bin/zsh
set -e
cd "$(dirname "$0")"
export PATH="/opt/homebrew/opt/node@22/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
if [[ ! -d node_modules/ws || ! -d node_modules/qrcode ]]; then npm ci --registry=https://registry.npmjs.org; fi
if [[ ! -d phone/node_modules/react-native-webview ]]; then (cd phone && npm ci --registry=https://registry.npmjs.org); fi
node link.cjs --open
