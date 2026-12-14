# Sapper-v2 integration plan

## Status

This change documents the integration boundary. It does not claim that Sapper is installed, running, or connected yet.

## Existing platform architecture

- The public dashboard is a static site deployed through GitHub Pages / Cloudflare Pages.
- The separate `mcp-server/` Cloudflare Worker serves read-only NVD/CISA intelligence and an operator-configured external-MCP allowlist.
- The browser must never receive Sapper credentials, model-provider keys, shell access, or an unrestricted scan endpoint.

## Why Sapper cannot run inside Pages or a Worker

Sapper-v2 is a Python/CLI and Docker-based multi-agent pentest runtime. Its documented runtime uses local processes, terminal multiplexing, agent CLIs, and a watchdog. Cloudflare Pages is static hosting and Workers are not a persistent Linux/Docker host. The current MCP Worker bridge can call an external MCP server, but Sapper-v2 is not documented as an MCP server. A small authenticated adapter is therefore required between the Worker and a separately hosted Sapper runtime.

Upstream project: https://github.com/N1nEmAn/sapper-v2

## Required deployment topology

```text
Browser dashboard
   | authenticated, same-origin request
Cloudflare Worker (mcp-server)
   | fixed HTTPS adapter URL + server-side secret
Private Sapper adapter (Linux host / VPS)
   | fixed Sapper CLI invocation, no arbitrary shell input
Sapper-v2 Docker runtime
   |
Authorized assessment target only
```

Do not put the adapter URL secret, model keys, or Sapper control token in `index.html`, `assets/app.js`, or any other browser-delivered file.

## Approved initial target

The first assessment must be restricted to the platform's canonical public hostname:

- `mohammed-al-safi-cyber-intelligence.pages.dev`

Do not automatically follow redirects to other hostnames. Do not scan GitHub, Cloudflare, Supabase, visitor IPs, linked social accounts, or any third-party service. If the canonical hostname changes, update the allowlist deliberately.

## Safe rollout sequence

1. **Provision a separate Linux VPS or dedicated Linux machine** with Docker. Do not attempt to host the Sapper runtime in Cloudflare Pages or Workers.
2. **Review upstream files before installation:** `README.md`, `DISCLAIMER.md`, `docker/ENV.md`, and the commander doctrine. Pin a reviewed commit or release rather than tracking an unpinned branch.
3. **Install Sapper in an isolated Docker environment** with a non-root runtime, resource limits, outbound network restrictions, and no access to platform secrets or production databases.
4. **Build a narrow adapter** exposing only health, job status, and start/stop for the one approved hostname. It must use a fixed command template; never accept shell commands, arbitrary URLs, arbitrary flags, or arbitrary agent prompts from the browser.
5. **Start with non-invasive checks only** (TLS certificate/redirect/header review and bounded HTTP availability checks). No exploitation, credential testing, brute force, destructive checks, persistence, lateral movement, or denial-of-service testing.
6. **Require an explicit operator confirmation** for every run. Add authentication, rate limits, job timeouts, audit logs, and a kill switch before exposing any controls in the dashboard.
7. **Connect the adapter to the Cloudflare Worker** using a server-side secret and a fixed HTTPS endpoint. Extend the external-server allowlist only after the adapter is deployed and verified. Do not add arbitrary user-configurable MCP endpoints.
8. **Add a dashboard panel** that displays the adapter health, queued/running/completed state, timestamps, and sanitized findings. Treat all Sapper output as untrusted data and render it as text, not HTML.

## Acceptance tests

- The adapter rejects every hostname except the exact approved hostname.
- Redirects to non-allowlisted hosts are rejected.
- Unauthenticated and cross-origin requests are rejected.
- Duplicate jobs, oversized input, excessive concurrency, and long-running jobs are bounded.
- A dry-run returns the exact approved target and planned non-invasive checks without launching Sapper.
- A first real run is manually approved and limited to non-invasive checks.
- No secrets appear in browser network responses, Git history, logs, or reports.

## Current blocker

A Sapper runtime host and its operator-controlled adapter do not exist in this repository. The GitHub Pages/Cloudflare Pages site alone cannot execute the Sapper Docker/CLI runtime. The next deployment dependency is a Linux VPS or dedicated Linux machine where the runtime can be installed and tested. Until that host and adapter exist, the dashboard must not display a working “Start Sapper scan” button.
