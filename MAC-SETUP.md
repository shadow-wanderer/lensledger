# Moving LensLedger to a Mac

## What you need on the Mac
- **Node.js 22.12 or newer** (it was built on Node 24). Easiest: `brew install node`, or `nvm install` which reads `.nvmrc`.
- **Google Chrome**, only for the browser tests (`npm run e2e` and friends). Not needed to run the app.
- **Xcode and an Apple Developer account**, only if you later want a real iPhone app. Not needed now.

## Set it up
```bash
cd lensledger
bash scripts/mac-setup.sh      # installs, type-checks, tests and builds
npm run dev                    # then open http://localhost:5173
```
`mac-setup.sh` uses `npm ci`, which installs the exact versions in `package-lock.json`. If it finishes with "All good", the move worked.

## Do not copy these folders over
`node_modules` (Windows builds, they will not run on a Mac) and `dist` (rebuilt in seconds). `npm ci` recreates the first, `npm run build` the second.

## About your data
Your companies, clients, gear and invoices live in the **browser's storage on the Windows PC, not in this project folder**. Moving the code does not move them. To bring them across:
1. On the Windows PC: open the app, then **Settings, Backup & restore, Download all companies**. That saves one `.json` file.
2. Copy that file to the Mac (AirDrop, email, USB).
3. On the Mac: open the app, then **Settings, Backup & restore, Restore from file**.

The restore merges, so it is safe to do on a Mac that already has data. Photos and signatures are included in the file.

## Good to know
- **Line endings**: everything is stored with Mac-style (LF) line endings. `.gitattributes` and `.editorconfig` keep it that way when edited on either system.
- **Lockfile**: `package-lock.json` contains the macOS builds (Apple Silicon and Intel) of the native tools. `node scripts/checkLockfile.mjs` re-checks that.
- **The `catalog` script** (`npm run catalog`) only needs Node and an internet connection. It is slow on purpose, to respect Wikipedia's rate limits.
- **The browser tests** drive the Google Chrome you have installed (headless, so no window appears). They expect Chrome in its normal place in Applications.
- **Public sharing** (the temporary tunnel used earlier) was a Windows-only helper and is not part of the project.

## If something fails
| Message | Fix |
|---|---|
| `Node ... is too old` | Update Node: `brew upgrade node`, or `nvm install` |
| `EBADENGINE` warning | Same as above |
| A native-module error such as "cannot find module @rolldown/binding-darwin-arm64" | Delete `node_modules` and run `npm ci` again. If it persists: `rm -rf node_modules package-lock.json && npm install` |
| `bad interpreter: /usr/bin/env bash^M` | A script picked up Windows line endings. Run `sed -i '' 's/\r$//' scripts/mac-setup.sh` |
| Browser tests: "Chrome not found" | Install Google Chrome |
