#!/usr/bin/env bash
# One-command setup for a Mac (also works on Linux).
#   cd lensledger && bash scripts/mac-setup.sh
# Installs the exact dependency versions from package-lock.json, then checks that everything works.
set -euo pipefail
cd "$(dirname "$0")/.."

say() { printf '\n\033[1m==> %s\033[0m\n' "$1"; }
fail() { printf '\n\033[31mERROR: %s\033[0m\n' "$1" >&2; exit 1; }

say "Checking Node.js"
command -v node >/dev/null 2>&1 || fail "Node.js is not installed.
Install it with Homebrew:  brew install node
or with nvm:               nvm install   (reads the version from .nvmrc)"
NODE_VERSION="$(node -v | sed 's/^v//')"
MAJOR="${NODE_VERSION%%.*}"
MINOR="$(echo "$NODE_VERSION" | cut -d. -f2)"
# package.json asks for >= 22.12 (Vite and Vitest need it).
if [ "$MAJOR" -lt 22 ] || { [ "$MAJOR" -eq 22 ] && [ "$MINOR" -lt 12 ]; }; then
  fail "Node $NODE_VERSION is too old. This project needs Node 22.12 or newer (24 is what it was built on)."
fi
echo "Node $NODE_VERSION, npm $(npm -v)"

say "Installing dependencies (npm ci uses package-lock.json exactly)"
npm ci

say "Type-checking"
npm run typecheck

say "Running the unit tests"
npm test

say "Building"
npm run build

say "All good"
cat <<'EOF'
Start the app:      npm run dev        (then open http://localhost:5173)
Browser tests:      npm run build && npm run preview -- --port 4173   (one terminal)
                    npm run e2e                                          (another terminal)
                    The browser tests drive Google Chrome, so Chrome must be installed.
EOF
