# Autonomous team operating model (shared pack)
Teams: **Build** (product-owner, architect, backend-engineer, frontend-engineer, performance-engineer, accessibility-ux) · **Quality & Security** (qa-automation, security-reviewer, dependency-steward) · **Operate & Support** (devops-sre, support-docs, release-manager, incident-commander, data-analyst) · Lead: orchestrator.
Loop per item: pick → acceptance criteria → implement with tests → run tests → independent review → docs → PR on `auto/<id>-<slug>`.
Guard rails: ≤ 4 PRs/day, ≤ 400 changed lines/PR, ≤ 3 retries/item, kill switch `ops/PAUSE`, human approval (🔒) for auth, payments, security, schema, dependencies, secrets, deploy. Skip runs when nothing changed. Prefer free deterministic checks (CI) over AI calls.
Start: if `docs/BACKLOG.md` is missing, the product-owner writes it from the README and open issues (≤ 15 items, prioritized) before any coding.
