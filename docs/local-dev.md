# Local development guide

This guide walks through running the plugin against a local Superset instance so you can iterate quickly without touching Docker.

## Prerequisites

| Tool | Version | Notes |
|---|---|---|
| Node.js | 18+ | `node --version` |
| npm | 9+ | `npm --version` |
| Python | 3.10 – 3.11 | For running Superset |
| pip / venv | — | Standard Python tooling |
| Git | any | — |

---

## Step 1 — Build the plugin

From this repo root:

```bash
npm install
npm run build
```

This produces `lib/cjs/` (CommonJS) and `lib/esm/` (ESNext) output.

---

## Step 2 — Clone and set up Superset

```bash
# Clone Superset next to this repo (or anywhere convenient)
git clone https://github.com/apache/superset.git ~/superset
cd ~/superset

# Check out the version matching your production instance
git checkout tags/6.1.0
```

### 2a — Python back-end

```bash
cd ~/superset

python3 -m venv venv
source venv/bin/activate

# Install Superset and its dependencies
pip install -e ".[dev]"

# Initialise the database (SQLite by default for local dev)
superset db upgrade
superset fab create-admin \
  --username admin \
  --firstname Admin \
  --lastname User \
  --email admin@example.com \
  --password admin
superset init

# Start the back-end on port 8088
superset run -p 8088 --with-threads --reload --debugger
```

### 2b — Node front-end

Open a second terminal:

```bash
cd ~/superset/superset-frontend
npm install
```

---

## Step 3 — Link the plugin into Superset's frontend

The easiest approach is `npm link`, which creates a symlink so Superset picks up your live-compiled source without a repeated install step.

```bash
# In this plugin repo — register it as a linkable package
cd /path/to/superset-plugin-filter-value-label
npm link

# In Superset's frontend — consume that link
cd ~/superset/superset-frontend
npm link @coolr/superset-plugin-filter-value-label
```

Alternatively, install directly from a local path (no symlink):

```bash
cd ~/superset/superset-frontend
npm install /path/to/superset-plugin-filter-value-label
```

---

## Step 4 — Register the plugin in Superset's source

Edit `~/superset/superset-frontend/src/setup/setupPlugins.ts` and add:

```ts
import { ValueLabelFilterPlugin } from '@coolr/superset-plugin-filter-value-label';

// Inside the existing plugin registration block:
new ValueLabelFilterPlugin()
  .configure({ key: 'filter_value_label' })
  .register();
```

The `key` value (`filter_value_label`) is what Superset stores in the database as `viz_type`. Use anything unique and URL-safe; just be consistent between development and production.

---

## Step 5 — Start the Superset frontend dev server

```bash
cd ~/superset/superset-frontend
npm run dev
```

The dev server proxies API calls to `localhost:8088` (the Flask back-end from Step 2a) and hot-reloads on source changes.

Open `http://localhost:9000` in your browser and log in with the admin credentials you created.

---

## Step 6 — Test the filter

1. Upload or connect a dataset that has at least two columns — one for the value (e.g. an ID) and one for the label (e.g. a name).
2. Create or open a dashboard.
3. Click **Filters → Add/Edit Filters**.
4. Add a new filter. Under **Filter type**, select **Value/Label Filter**.
5. Choose your dataset, set **Value Column** and **Label Column**, then save.
6. Confirm that the dropdown shows label column values and that charts filter by value column values.

---

## Iterating on the plugin source

Because of the `npm link` symlink, you can recompile the plugin and Superset will pick it up:

```bash
# In the plugin repo — watch mode (recompiles on save)
cd /path/to/superset-plugin-filter-value-label
npx tsc -p tsconfig.cjs.json --watch &
npx tsc -p tsconfig.esm.json --watch &
```

The Superset webpack dev server watches `node_modules/@coolr/superset-plugin-filter-value-label` through the symlink, so changes appear without restarting webpack.

---

## Type-checking only (no full build)

```bash
npm run type-check
```

---

## Troubleshooting

**"Cannot find module '@coolr/superset-plugin-filter-value-label'"**
Run `npm link` again from the plugin repo, then `npm link @coolr/superset-plugin-filter-value-label` from `superset-frontend`.

**Filter type does not appear in the filter modal**
The `configure({ key: '...' }).register()` call in `setupPlugins.ts` was not saved, or the dev server has not recompiled. Check the webpack terminal for errors.

**Dropdown shows values instead of labels**
Confirm that **Label Column** is set in the filter configuration panel. If the two columns are the same, the output looks identical — that is expected.

**`npm install` peer dependency conflicts**
Use `npm install --legacy-peer-deps`. Superset's frontend has several unresolved peer conflicts that are harmless in practice.
