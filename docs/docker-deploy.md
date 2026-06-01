# Docker deployment guide

Superset's official Docker Compose setup builds its own frontend image. To include a custom plugin you need to patch that build — either by extending the image or by rebuilding it with your plugin baked in.

This guide covers both approaches and a production-grade CI pattern.

---

## Overview

```
superset-plugin-filter-value-label/   ← this repo
superset/                             ← apache/superset clone (or your fork)
  docker/
    frontend-build.sh                 ← entry point for the frontend Docker build
  superset-frontend/
    src/setup/setupPlugins.ts         ← where you register the plugin
  docker-compose.yml                  ← standard Compose file
  docker-compose.override.yml         ← your local overrides (gitignored upstream)
```

---

## Approach A — Extend the official image (recommended for production)

This approach treats the Superset image as a base and layers your plugin on top. It requires no fork of the Superset repo.

### 1. Build the plugin

```bash
cd /path/to/superset-plugin-filter-value-label
npm install
npm run build
npm pack
# Produces: coolr-superset-plugin-filter-value-label-1.0.0.tgz
```

### 2. Create a Dockerfile that patches the frontend

Because Superset's production image ships pre-built static assets, adding a JS plugin at runtime is not possible — the plugin must be compiled into those assets. The cleanest way is a multi-stage build that re-runs the Superset frontend build with your plugin installed.

Create `Dockerfile.superset` alongside your `docker-compose.yml`:

```dockerfile
# Stage 1 — build the patched frontend
# Pin to the same Node version Superset uses
FROM node:18-bullseye AS frontend-builder

ARG SUPERSET_VERSION=6.1.0

# Clone only the tag we need (shallow clone to save time)
RUN git clone --depth 1 --branch ${SUPERSET_VERSION} \
      https://github.com/apache/superset.git /superset

WORKDIR /superset/superset-frontend

# Copy the pre-built plugin tarball into the image
COPY coolr-superset-plugin-filter-value-label-1.0.0.tgz /tmp/plugin.tgz

# Install the plugin
RUN npm install /tmp/plugin.tgz --legacy-peer-deps

# Patch setupPlugins.ts to register the plugin
RUN node - <<'EOF'
const fs = require('fs');
const file = 'src/setup/setupPlugins.ts';
let src = fs.readFileSync(file, 'utf8');

// Add import at the top (after existing imports)
const importLine = "import { ValueLabelFilterPlugin } from '@coolr/superset-plugin-filter-value-label';\n";
if (!src.includes(importLine)) {
  src = src.replace(/(^import .+;\n)(?!import )/m, `$1${importLine}`);
}

// Register the plugin inside the existing setup block
const registerLine = "  new ValueLabelFilterPlugin().configure({ key: 'filter_value_label' }).register();\n";
if (!src.includes(registerLine)) {
  // Insert before the last closing brace of the setup function
  src = src.replace(/(}\s*$)/, `${registerLine}$1`);
}

fs.writeFileSync(file, src);
console.log('Plugin registered in setupPlugins.ts');
EOF

# Build the frontend assets
RUN npm run build

# Stage 2 — production Superset image with patched assets
FROM apache/superset:6.1.0

# Replace the static frontend assets with our patched build
COPY --from=frontend-builder /superset/superset/static/assets /app/superset/static/assets

USER superset
```

> **Note on the node patch script:** If `setupPlugins.ts` has a well-known anchor comment or export function, adjust the regex to match it. The script above is intentionally conservative and will not double-insert. For a more robust approach, maintain a pre-patched copy of `setupPlugins.ts` in your repo and `COPY` it directly.

### 3. Build the custom image

```bash
docker build \
  -f Dockerfile.superset \
  -t myorg/superset:6.1.0-valuелabel \
  .
```

### 4. Use the custom image in Compose

In your `docker-compose.override.yml`:

```yaml
version: "3.8"
services:
  superset:
    image: myorg/superset:6.1.0-valuelabel
  superset-worker:
    image: myorg/superset:6.1.0-valuelabel
  superset-worker-beat:
    image: myorg/superset:6.1.0-valuelabel
  superset-init:
    image: myorg/superset:6.1.0-valuelabel
```

```bash
docker compose up -d
```

---

## Approach B — Build from a Superset clone (for active development)

Use this when you are also modifying Superset itself, or want a faster inner loop without Docker Hub pushes.

### 1. Clone Superset

```bash
git clone https://github.com/apache/superset.git ~/superset
cd ~/superset
git checkout tags/6.1.0
```

### 2. Install and register the plugin in the Superset source

```bash
cd ~/superset/superset-frontend

# Option 1: install from local path
npm install /path/to/superset-plugin-filter-value-label --legacy-peer-deps

# Option 2: install from the packed tarball
npm install /path/to/coolr-superset-plugin-filter-value-label-1.0.0.tgz --legacy-peer-deps
```

Edit `src/setup/setupPlugins.ts`:

```ts
import { ValueLabelFilterPlugin } from '@coolr/superset-plugin-filter-value-label';

// inside the setup function, with the other filter registrations:
new ValueLabelFilterPlugin()
  .configure({ key: 'filter_value_label' })
  .register();
```

### 3. Build the Docker images with your change

Superset ships a helper script:

```bash
cd ~/superset

# Build all images (backend + frontend) — this takes 10–20 min on first run
docker compose build

# Or build only the frontend-heavy node image:
docker compose build superset
```

### 4. Start the stack

```bash
docker compose up -d
```

First-time setup (run once):

```bash
docker compose exec superset superset db upgrade
docker compose exec superset superset fab create-admin \
  --username admin --firstname Admin --lastname Admin \
  --email admin@example.com --password admin
docker compose exec superset superset init
```

Open `http://localhost:8088`.

---

## Keeping the plugin up to date

### Approach A (extended image)

1. Bump the plugin version in `package.json`, run `npm run build && npm pack`.
2. Re-run `docker build` with the new tarball.
3. Push the new image tag and update `docker-compose.override.yml`.

### Approach B (clone-based)

```bash
cd /path/to/superset-plugin-filter-value-label
npm run build && npm pack

cd ~/superset/superset-frontend
npm install /path/to/coolr-superset-plugin-filter-value-label-X.Y.Z.tgz --legacy-peer-deps

cd ~/superset
docker compose build superset
docker compose up -d superset
```

---

## CI/CD pattern

A minimal GitHub Actions workflow for Approach A:

```yaml
name: Build and push Superset image

on:
  push:
    branches: [main]

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - uses: actions/setup-node@v4
        with:
          node-version: 18

      - name: Build plugin
        run: |
          npm ci
          npm run build
          npm pack

      - name: Log in to registry
        uses: docker/login-action@v3
        with:
          username: ${{ secrets.DOCKER_USER }}
          password: ${{ secrets.DOCKER_TOKEN }}

      - name: Build and push image
        uses: docker/build-push-action@v5
        with:
          context: .
          file: Dockerfile.superset
          push: true
          tags: myorg/superset:6.1.0-valuelabel-${{ github.sha }}
```

---

## Verifying the deployment

1. Log into your Superset instance.
2. Navigate to any dashboard → **Filters → Add/Edit Filters**.
3. Click **Add filter**. Under **Filter type**, confirm **Value/Label Filter** appears.
4. Select a dataset, pick a **Value Column** (e.g. `tenant_id`) and a **Label Column** (e.g. `tenant_name`), then save.
5. Confirm the dropdown shows tenant names and the charts respond to the filter.

---

## Troubleshooting

**"Value/Label Filter" does not appear in the filter type list**
The plugin was not registered or the static assets were not rebuilt. Check that `setupPlugins.ts` contains the import and `.register()` call, then rebuild the image.

**Frontend shows a blank/broken filter component**
Open the browser dev console. A missing module error usually means the `npm install` step ran but the build did not include the plugin. Rebuild.

**`docker compose build` fails on `npm install`**
Add `--legacy-peer-deps` to the `npm install` line in `docker/frontend-build.sh` (Approach B) or in your Dockerfile (Approach A). Superset's frontend has unresolved peer-dependency conflicts that are safe to ignore.

**Static assets look stale after image update**
Superset's nginx or Gunicorn may be serving a cached version. Hard-refresh the browser (`Cmd+Shift+R` / `Ctrl+Shift+R`) or clear the browser cache. In production, also confirm the container was actually replaced (`docker compose ps`).
