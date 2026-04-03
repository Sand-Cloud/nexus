# Nexus Deployment Guide

## Current Setup: Test/Development Environment

**Vault location:** `/path/to/vault`
**Plugins folder:** `/path/to/vault\.obsidian\plugins`
**Project folder:** `/path/to/nexus`

This is the active development environment. All builds, testing, and feature development happen here. Changes to the plugins are immediately reflected in the vault when you toggle plugins off/on in Obsidian Settings → Community Plugins.

---

## Moving to Production

When ready to move the Nexus suite to production, follow this step-by-step guide.

### Prerequisites

- New vault location prepared: `/path/to/vault`
- Obsidian closed (to avoid file lock issues)
- Administrator access to create symlinks (or copy plugins directly)

### Step 1: Choose Plugin Deployment Strategy

You have two options:

#### Option A: Symlinks (Recommended for Active Development)
Symlinks allow you to edit plugin source code once and have changes reflected in both environments. Requires Windows admin privileges or Developer Mode enabled.

**Requirements:**
- Windows Developer Mode enabled, OR
- Run commands as Administrator, OR
- User account with symlink creation privileges

**Pros:** Single source of truth; changes to `/nexus-core/src/` automatically available in vault
**Cons:** Requires admin; symlinks can break if source moves

#### Option B: Copy (Recommended for Stable Production)
Copy the built plugin files into the vault plugins folder. Updates require manual copying after rebuilds.

**Pros:** Stable, portable, no admin required; vault is completely independent
**Cons:** Manual sync required after each build

**Recommendation:** Use Option B for a stable production environment. Once a feature is complete and tested in dev, rebuild and copy to prod.

---

### Step 2: Prepare the New Vault

1. Create the vault folder structure:
   ```bash
   mkdir "/path/to/vault-parent"
   mkdir "/path/to/vault"
   mkdir "/path/to/vault\.obsidian"
   mkdir "/path/to/vault\.obsidian\plugins"
   ```

2. Set up your Obsidian vault at `/path/to/vault`
   - Open Obsidian
   - Click "Create new vault"
   - Name: `Second Brain`
   - Location: `/path/to/vault-parent`
   - Enable Community Plugins in Settings → Community Plugins (turn off restricted mode)

---

### Step 3A: Deploy with Symlinks

**Only if using Option A (symlinks).**

Run the following commands in PowerShell **as Administrator**:

```powershell
# Create symlinks for each plugin
New-Item -ItemType SymbolicLink `
  -Path "/path/to/vault\.obsidian\plugins\nexus-core" `
  -Target "/path/to/nexus\nexus-core"

New-Item -ItemType SymbolicLink `
  -Path "/path/to/vault\.obsidian\plugins\nexus-habits" `
  -Target "/path/to/nexus\nexus-habits"

New-Item -ItemType SymbolicLink `
  -Path "/path/to/vault\.obsidian\plugins\nexus-rewards" `
  -Target "/path/to/nexus\nexus-rewards"
```

Verify symlinks created:
```powershell
ls "/path/to/vault\.obsidian\plugins" | where {$_.Attributes -like "*ReparsePoint*"}
```

**Note:** Symlinks are shown in Windows Explorer with a small arrow icon.

---

### Step 3B: Deploy with Copy (Recommended)

**Only if using Option B (copy).**

Copy built plugin files to production vault:

```bash
# Create plugin directories
mkdir "/path/to/vault\.obsidian\plugins\nexus-core"
mkdir "/path/to/vault\.obsidian\plugins\nexus-habits"
mkdir "/path/to/vault\.obsidian\plugins\nexus-rewards"

# Copy nexus-core
cp "/path/to/nexus\nexus-core\main.js" \
   "/path/to/vault\.obsidian\plugins\nexus-core\"
cp "/path/to/nexus\nexus-core\manifest.json" \
   "/path/to/vault\.obsidian\plugins\nexus-core\"
cp "/path/to/nexus\nexus-core\styles.css" \
   "/path/to/vault\.obsidian\plugins\nexus-core\"

# Copy nexus-habits
cp "/path/to/nexus\nexus-habits\main.js" \
   "/path/to/vault\.obsidian\plugins\nexus-habits\"
cp "/path/to/nexus\nexus-habits\manifest.json" \
   "/path/to/vault\.obsidian\plugins\nexus-habits\"
cp "/path/to/nexus\nexus-habits\styles.css" \
   "/path/to/vault\.obsidian\plugins\nexus-habits\"

# Copy nexus-rewards (when Phase 3 is complete)
# cp "/path/to/nexus\nexus-rewards\main.js" \
#    "/path/to/vault\.obsidian\plugins\nexus-rewards\"
# cp "/path/to/nexus\nexus-rewards\manifest.json" \
#    "/path/to/vault\.obsidian\plugins\nexus-rewards\"
# cp "/path/to/nexus\nexus-rewards\styles.css" \
#    "/path/to/vault\.obsidian\plugins\nexus-rewards\"
```

---

### Step 4: Enable Plugins in Production Vault

1. Open Obsidian (it should point to the new vault)
2. Go to Settings → Community Plugins
3. Toggle on: `nexus-core`, `nexus-habits`, `nexus-rewards` (when ready)
4. Restart Obsidian

**Expected behavior:**
- Capture hotkey works
- "Log reading session" command available
- Inbox view opens in sidebar
- Random note button visible

---

### Step 5: Configure Cowork (Phase 4)

When Phase 4 (Cowork automation) is complete:

1. Open Claude desktop app
2. Go to Settings → Cowork
3. Add your production vault path: `/path/to/vault`
4. Grant read/write permissions
5. Add the three cron scripts from `cowork/scripts/`:
   - Auto-linker (daily)
   - Challenge injector (every 2-3 days)
   - Weekly digest (Sundays)

---

### Step 6: Update Documentation Files

Update these files to reflect production:

**BUILD-STATUS.md:**
- Change "Vault deployment" section:
  ```
  ### Vault deployment (Production)
  - Vault: /path/to/vault
  - Plugins: /path/to/vault\.obsidian\plugins\
  - Deployment method: [Symlinks / Copy]
  ```

**Update memory file:** `/path/to/nexus/memory/project_nexus_status.md`
- Change vault path to production location

---

## Ongoing Maintenance

### After Each Build (Option B: Copy)

When you make changes to plugins and rebuild:

```bash
# Rebuild nexus-core
cd /path/to/nexus\nexus-core
npm run build

# Copy to production
cp main.js "/path/to/vault\.obsidian\plugins\nexus-core\"
cp styles.css "/path/to/vault\.obsidian\plugins\nexus-core\"

# Reload plugin: Obsidian Settings → Community Plugins → toggle off/on
```

### After Each Build (Option A: Symlinks)

Simply rebuild. Changes are immediately available via symlink:

```bash
cd /path/to/nexus\nexus-core
npm run build

# Reload plugin: Obsidian Settings → Community Plugins → toggle off/on
```

---

## Troubleshooting

### "Plugin failed to load" in Obsidian

**Solution:**
- Check that `main.js`, `manifest.json`, and `styles.css` exist in the plugin folder
- Verify manifest.json has valid JSON (use https://jsonlint.com/)
- Rebuild the plugin and copy files again
- Restart Obsidian completely

### Symlink shows as folder instead of link

**Windows Explorer issue** — symlinks still work, just not visually obvious. Test:
```powershell
# This will show the target if it's a real symlink
Get-Item "/path/to/vault\.obsidian\plugins\nexus-core" | Select-Object LinkTarget
```

### Changes in dev not reflecting in prod (with symlinks)

- Rebuild the plugin: `npm run build`
- Toggle plugin off/on in Obsidian Settings
- Check browser console for errors: Settings → About → Show debug info → Open developer tools

### "Access Denied" when creating symlinks

**You need admin privileges.** Either:
- Run PowerShell as Administrator, OR
- Enable Windows Developer Mode:
  1. Settings → Update & Security → For developers
  2. Toggle "Developer Mode" on
  3. Restart
  4. Symlinks can now be created without admin

---

## Rollback Plan

If production vault has issues:

1. **Disable plugins:** Settings → Community Plugins → toggle off all Nexus plugins
2. **Keep dev environment:** Dev vault at `/path/to/vault` is untouched
3. **Restore to dev:** Point Obsidian back to dev vault, continue debugging
4. **Redeploy when ready:** Once fixed, copy/symlink to prod again

---

## Timeline

- **Now:** Dev environment at `/path/to/vault`
- **Phase 3 complete:** Ready to deploy Phase 3 (nexus-rewards) to prod
- **Phase 4 complete:** Ready to deploy Cowork automation
- **Production live:** All three plugins + Cowork automation running in `/path/to/vault`
