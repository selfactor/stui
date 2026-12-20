---
section: Changed
---
Development now uses pnpm 10 with a single root workspace and lockfile for every JavaScript package (web, VS Code extension, telemetry workers, chat bridges, extension host, and the published npm packages' sources). Contributors install with `pnpm install --frozen-lockfile` from the repository root; the published `stui` npm package is unchanged for end users.
