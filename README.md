# Pearly

A secure peer-to-peer vault for passwords and notes, and a canvas because why not, built with React Native (Expo) and [Autopass](https://github.com/holepunchto/autopass). 

## Architecture

Pearly runs two JavaScript runtimes side by side:

- **React Native (Hermes)** — handles the UI, navigation, and user interactions
- **Bare (V8)** — runs the P2P networking, storage, and encryption in an isolated worklet

They communicate over an IPC stream using [bare-rpc](https://github.com/holepunchto/bare-rpc) with a simple command protocol defined in `rpc-commands.mjs`.

### Theming

Supports **dark and light mode** in real time — follows the system appearance and updates all screens, navigation bars, tab bars, and the status bar instantly when you toggle your device theme. All colors are centralized in `lib/theme.ts` via a `useTheme()` hook that returns the active palette based on `useColorScheme()`.

### State management

The app uses **Redux Toolkit** for centralized state management. The vault service (`store/vaultService.ts`) manages the Bare worklet lifecycle and dispatches RPC events into the Redux store, keeping the UI layer clean and reactive.

### Navigation

- **Root**: `expo-router` `Stack` — `index` (setup) and `(main)` (authenticated shell)
- **Main**: `Drawer` (`expo-router/drawer`) — vault list, create/join vault in the drawer
- **Tabs**: `NativeTabs` — Vault (stack: list + entry detail), Share, Settings

## Setup

```bash
npm install
```

### Bundle the backend

The P2P backend must be bundled before running the app:

```bash
npm run bundle
```

This runs `bare-pack` to create `app/app.bundle.mjs` from `backend/backend.mjs` with all P2P dependencies included.

### Run on iOS

```bash
npm run ios
```

### Run on Android

```bash
npm run android
```

### Linting & Formatting

The project uses [**Biome**](https://biomejs.dev/) for linting and formatting (configured in `biome.json`), replacing Prettier and ESLint.

```bash
npm run lint        # check
npm run lint:fix    # auto-fix
npm run format      # format
npm run typecheck   # tsc --noEmit
```

### Canvas

The Canvas tab is an experiment in ~pushing~ abusing 😅 Autopass beyond its intended note/password use case. It implements a shared infinite drawing surface (Skia + gesture handler) where each stroke is stored as its own Autopass entry (`__s_{id}`). 

An adaptive "foreground" color token is stored instead of a literal hex value, so strokes drawn with the theme-adaptive color re-resolve correctly when switching between light and dark mode.

### Known Limitations: Display Names & Comments

The current display name and comment system is a pragmatic first pass with known shortcomings:

- **Display names are local-only** — each device stores its own `profile.json`. If a user changes their name, existing comments retain the old name since the author string is baked into the entry value at write time. There's no identity resolution or retroactive update.
- **Comment deletion is trust-based** — any writer with write access can technically remove any comment by upserting the entry with a filtered comments array. The UI only shows the delete button on your own comments, but this is a frontend-only gate — nothing in the protocol enforces it.
- **No cryptographic attribution** — comments are attributed by a plain string, not tied to the writer's public key. A malicious peer could impersonate another user's display name. Proper attribution would require something like signing comments with the writer key and verifying on read.

A more robust approach would store comments as separate Autopass entries (e.g., `comment:{entryKey}:{commentId}`) with the writer key embedded, and resolve display names from the writers list at render time. This was deferred for scope.

### Loading & Error Feedback

Errors surface globally via a **Toast** component mounted at the root layout — it slides in from the top, auto-dismisses after 4 seconds, and is tappable to dismiss early.

Loading indications use **`useDebouncedLoading`** hook that only shows loading after 400ms of continuous loading. If the operation completes within that window, no spinner is shown and the UI feels instant. This avoids flicker on fast operations while still providing feedback on slow ones. 

### Debug Tools (`__DEV__` only)

The Settings screen includes a "Debug" section (dev build only) with:

- **RPC delay (2 s)** — injects a 2-second `setTimeout` before every outgoing RPC call, useful for testing loading states and UI behavior under latency
- **50% RPC failure** — randomly drops half of all outgoing RPC calls and dispatches a simulated error.

## Known issues

Android back button handling not implemented

## License

This repository is under the [PolyForm Noncommercial License 1.0.0](https://polyformproject.org/licenses/noncommercial/1.0.0/) (SPDX: `PolyForm-Noncommercial-1.0.0`). In short: you may use, modify, and redistribute the code for **noncommercial** purposes; **commercial** use (including paid products or services based on this software) is **not** allowed without a separate agreement with the rights holder. The full text is in `LICENSE`.

**License change:** versions previously distributed under Apache-2.0 remain available under that license for anyone who obtained them lawfully; from this change onward, the project is licensed under PolyForm Noncommercial 1.0.0. That does not automatically revoke rights already granted under Apache-2.0 for older copies, but new copies and the current state of the repository follow the terms in `LICENSE`.
