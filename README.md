# superset-plugin-filter-value-label

A Superset native filter plugin that lets you display one column to users (e.g. `TenantName`) while filtering on a different column (e.g. `TenantId`).

Superset's built-in Value filter forces both the display value and the `WHERE` clause value to be the same column. This plugin removes that restriction.

## How it works

| Control panel field | Role |
|---|---|
| **Value Column** | Written into `WHERE col IN (...)` — never shown to end users |
| **Label Column** | Shown in the dropdown — what users search and select |

The query fetches both columns, deduplicates by value, and automatically disambiguates rows that share the same label by appending the value in parentheses.

## Features

- Separate value column (WHERE clause) and label column (dropdown display)
- Multi-select or single-select mode
- Live search/filter within the dropdown
- Duplicate label disambiguation
- Configurable placeholder text and sort order

## Documentation

| Guide | Description |
|---|---|
| [docs/local-dev.md](docs/local-dev.md) | Run and test the plugin locally against a local Superset instance |
| [docs/docker-deploy.md](docs/docker-deploy.md) | Deploy the plugin into a Docker-based Superset setup |

## Quick reference

```
src/
  plugin/
    buildQuery.ts       # What columns to fetch from the dataset
    controlPanel.ts     # Config fields shown in the filter sidebar
    transformProps.ts   # Maps raw rows → { value, label } options
    index.ts            # Registers the plugin with Superset
  components/
    SelectWithLabel/
      index.tsx         # The dropdown React component
  types/
    index.ts            # Shared TypeScript types
```

## Compatibility

- Superset 6.x
- `@superset-ui/core` ≥ 0.18.x
- Node 18+, npm 9+
