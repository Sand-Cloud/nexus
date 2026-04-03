# Nexus Setup Guide

## Prerequisites

- [Obsidian](https://obsidian.md/) (v1.0+)
- [Node.js](https://nodejs.org/) (v18+ for building plugins)
- Git (for cloning the repo)

## 1. Clone the Repository

```bash
git clone <repo-url> nexus
cd nexus
```

## 2. Build the Plugins

Each plugin is a separate project. Build all three:

```bash
cd nexus-core && npm install && npm run build && cd ..
cd nexus-habits && npm install && npm run build && cd ..
cd nexus-rewards && npm install && npm run build && cd ..
```

Each build produces a `main.js` in the plugin's root directory.

## 3. Deploy to Your Vault

You need to get each plugin folder into your vault's `.obsidian/plugins/` directory. Two options:

### Option A: Symlinks (recommended for development)

Symlinks let you edit and rebuild in place. The vault always sees the latest build.

**Windows (PowerShell as Administrator):**
```powershell
$vault = "C:\path\to\your\vault\.obsidian\plugins"
New-Item -ItemType Junction -Path "$vault\nexus-core" -Target "C:\path\to\nexus\nexus-core"
New-Item -ItemType Junction -Path "$vault\nexus-habits" -Target "C:\path\to\nexus\nexus-habits"
New-Item -ItemType Junction -Path "$vault\nexus-rewards" -Target "C:\path\to\nexus\nexus-rewards"
```

**macOS/Linux:**
```bash
vault="/path/to/your/vault/.obsidian/plugins"
ln -s /path/to/nexus/nexus-core "$vault/nexus-core"
ln -s /path/to/nexus/nexus-habits "$vault/nexus-habits"
ln -s /path/to/nexus/nexus-rewards "$vault/nexus-rewards"
```

### Option B: Copy (for stable production use)

Copy the necessary files into your vault's plugin folders:

```bash
vault="/path/to/your/vault/.obsidian/plugins"

for plugin in nexus-core nexus-habits nexus-rewards; do
  mkdir -p "$vault/$plugin"
  cp "nexus/$plugin/main.js" "$vault/$plugin/"
  cp "nexus/$plugin/manifest.json" "$vault/$plugin/"
  cp "nexus/$plugin/styles.css" "$vault/$plugin/" 2>/dev/null
done
```

## 4. Enable the Plugins

1. Open Obsidian
2. Go to **Settings** > **Community Plugins**
3. If prompted, turn off **Restricted Mode**
4. You should see Nexus Core, Nexus Habits, and Nexus Rewards in the list
5. Enable all three
6. Restart Obsidian (or toggle each plugin off and on)

## 5. Set Up Hotkeys

Go to **Settings** > **Hotkeys** and search for "nexus". Recommended bindings:

| Command | Hotkey |
|---------|--------|
| Nexus Core: Capture a thought | `Ctrl+Shift+C` |
| Nexus Core: Toggle private | `Ctrl+Shift+P` |
| Nexus Core: Open random note | `Ctrl+Shift+R` |

## 6. Vault Folder Structure

On first load, Nexus Core creates these folders automatically:

| Folder | Purpose |
|--------|---------|
| `Inbox/` | Landing zone for captured thoughts |
| `Sources/` | Literature notes (books, articles, videos) |
| `Concepts/` | Atomic idea notes |
| `Private/` | Hard exclusion zone — never read by any plugin |
| `_nexus/` | System data (points, habit logs, milestones) |

Do not rename or move `_nexus/` — all three plugins depend on it.

## 7. Verify It Works

1. Press `Ctrl+Shift+C` — a capture modal should appear
2. Type a thought and submit — check that a file appears in `Inbox/`
3. Open the inbox view (ribbon icon) — your capture should be listed
4. Click the trophy icon — the rewards sidebar should open (empty state is normal)

## 8. After Rebuilding

When you rebuild a plugin after code changes:

1. Run `npm run build` in the plugin directory
2. In Obsidian: **Settings** > **Community Plugins** > toggle the plugin off, then on
3. Or: press `Ctrl+P` and run "Reload app without saving"

## Cowork (Phase 4 — Future)

The Cowork automation layer (auto-linker, challenge injector, weekly digest) runs outside Obsidian as Node.js scripts. Setup instructions will be in `docs/COWORK-SETUP.md` when Phase 4 is implemented.
