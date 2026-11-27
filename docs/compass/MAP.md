# Living Codebase Map

Read this file first before searching the codebase. Open a module map only for the area you need.

Decision memory: [DECISIONS.md](./DECISIONS.md)

## Modules

<!-- compass:map:start -->
| Module | Purpose | Files | Map |
| :--- | :--- | :---: | :--- |
| `backend` | <!-- summary:backend --> FastAPI API routers, PostgreSQL repositories, SME analytics (runway, break-even, forecast), scenario engine, and deterministic AI fallbacks. | 26 | [backend.md](./modules/backend.md) |
| `frontend` | <!-- summary:frontend --> React/Vite SME Editorial Financial Workspace: Decision Cockpit, 2-step CSV/Excel mapper, 6-scenario simulator, payroll, menu, and exports. | 23 | [frontend.md](./modules/frontend.md) |
| `tests` | <!-- summary:tests --> FastAPI integration test suite covering multi-tenant isolation, zero-fabrication guarantees, upload mapping, scenarios, and cache invalidation. | 1 | [tests.md](./modules/tests.md) |
<!-- compass:map:end -->
