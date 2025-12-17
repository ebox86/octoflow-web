# OctoFlow Viewer Template

This repository builds a static GitHub Pages dashboard that visualizes workflow runs, environments, and deployments for a target repository. It is meant to be checked out by the target repo’s workflow, populated with a snapshot from the GitHub API (`public/octoflow-data/snapshot.json`), exported with `next export`, and deployed to GitHub Pages.

## Snapshot generation (build-time data)

- `scripts/snapshot.mjs` queries the GitHub REST API using `GITHUB_TOKEN`, `OCTOFLOW_OWNER`, and `OCTOFLOW_REPO`.
- Optional environment variables:
  - `OCTOFLOW_RUNS_LIMIT` (default `25`)
  - `OCTOFLOW_DEPLOYMENT_STATUS_LIMIT` (default `25`)
- The script stores normalized metadata in `public/octoflow-data/snapshot.json` and a small `meta.json` alongside it. These files are read at build time by the dashboard.
- Run `OCTOFLOW_OWNER=org OCTOFLOW_REPO=repo GITHUB_TOKEN=... npm run snapshot` locally to refresh the sample data before exporting.

## Running locally

1. Install dependencies: `npm ci`
2. Generate a snapshot (the script will fail if the required env vars are missing).
3. Run `npm run build`; `next.config.ts` sets `output: "export"`, so `npm run build` produces an `out/` folder that can be deployed statically.
4. `npm run dev` still works for iterative design; it uses the committed sample snapshot data until you write your own `public/octoflow-data/snapshot.json`.

## Deploying for a target repository

1. Target repo should store the generated snapshot inside the checked-out template before building.
2. Ensure GitHub Pages is configured under **Settings > Pages** with **Source = GitHub Actions**.
3. When the workflow builds the template for Pages, set `GITHUB_PAGES: "true"` so the extra base path (`/<repo>`) is injected via `next.config.ts`.

### Example workflow

Copy the following workflow into your target repository (do not edit this snippet—replace `YOUR_GH/octoflow-web` with the template location):

```
name: OctoFlow Pages

on:
  workflow_dispatch:
  schedule:
    - cron: "*/15 * * * *"

permissions:
  actions: read
  deployments: read
  contents: read
  pages: write
  id-token: write

concurrency:
  group: octoflow-pages
  cancel-in-progress: true

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - uses: actions/checkout@v4
        with:
          repository: YOUR_GH/octoflow-web
          path: .octoflow-web

      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm
          cache-dependency-path: .octoflow-web/package-lock.json

      - name: Generate snapshot
        working-directory: .octoflow-web
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
          OCTOFLOW_OWNER: ${{ github.repository_owner }}
          OCTOFLOW_REPO: ${{ github.event.repository.name }}
        run: |
          npm ci
          npm run snapshot

      - name: Build site
        working-directory: .octoflow-web
        run: npm run build

      - uses: actions/upload-pages-artifact@v3
        with:
          path: .octoflow-web/out

  deploy:
    needs: build
    runs-on: ubuntu-latest
    steps:
      - uses: actions/deploy-pages@v4
```

After the workflow succeeds, GitHub Pages deploys the `out/` folder that already contains `octoflow-data/snapshot.json`.

## Limitations

- The dashboard is fully static; it reflects the snapshot generated during the workflow. To refresh data you must rerun `npm run snapshot` (or rerun the workflow).
- No backend or serverless functions are shipped. All data needed for the dashboard is baked into the exported assets.
