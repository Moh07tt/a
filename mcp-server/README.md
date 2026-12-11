# Mohammed Al-Mousawi Cyber Intelligence — MCP Server

Remote Model Context Protocol server for the public defensive-intelligence platform.

## Endpoint

After deployment: `https://<your-worker-subdomain>.workers.dev/mcp`

The MCP endpoint is separate from the static Pages website. The Pages site remains the public dashboard.

## Included tools

- `search_cve`: search NIST NVD by CVE ID or keyword.
- `get_cisa_kev`: query the CISA Known Exploited Vulnerabilities catalog.
- `list_external_mcp_servers`: list explicitly approved external MCP endpoints.
- `call_external_mcp_tool`: proxy a tool call to an approved external MCP endpoint. This requires a Worker secret and is disabled until configured.

All intelligence lookups are read-only. The server does not scan, exploit, or modify third-party systems.

## Deploy with Cloudflare

1. Create a separate Cloudflare Worker project connected to this repository, with the Worker root directory set to `mcp-server`.
2. Build command: `npm install`; deploy command: `npm run deploy`.
3. Or deploy from a trusted terminal in this directory using `npm install` then `npm run deploy`.
4. Test the deployed `/mcp` endpoint with the MCP Inspector: `npx @modelcontextprotocol/inspector`.

Do not change the existing Pages project root or delete GitHub Pages. This Worker is an additional service.

## Configure external MCP servers

Add the following as a Worker secret named `EXTERNAL_MCP_SERVERS` (JSON array). Only add HTTPS MCP endpoints that you trust:

```json
[
  {
    "id": "approved-service",
    "name": "Approved service",
    "url": "https://trusted.example.com/mcp",
    "headers": {}
  }
]
```

If the remote server requires a bearer token, put its authorization header in the server entry's `headers` value. Store this JSON only as a Worker secret; never commit real credentials to GitHub.

Set another Worker secret named `MCP_ACCESS_TOKEN` to a long random value. Calls to `call_external_mcp_tool` must include `Authorization: Bearer <MCP_ACCESS_TOKEN>`. The access token is not a website visitor password; issue it only to trusted MCP clients.

## Security notes

- Keep `EXTERNAL_MCP_SERVERS` and `MCP_ACCESS_TOKEN` in Cloudflare Worker secrets.
- Only configure HTTPS endpoints that you have permission to use.
- The external bridge is operator-configured and allowlisted; it does not accept arbitrary URLs from visitors.
- The initial NVD and CISA tools are public, read-only data lookups.
- Validate remote server identity, terms, and requested scopes before adding it.
- For a public production deployment, add OAuth-based user authorization and per-client scopes before enabling privileged external services.


## Public REST API v1

The same Worker also exposes public, read-only JSON endpoints for developers worldwide. No API key is required for these public endpoints. They only retrieve public NIST and CISA intelligence; they do not accept arbitrary target URLs or perform scans.

Base URL: `https://mohammed-al-safi-mcp.rswl09202.workers.dev`

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/v1/health` | API status and endpoint list |
| GET | `/api/v1/cve/CVE-2021-44228` | One CVE record with NVD description and CVSS |
| GET | `/api/v1/cves?keyword=Apache&limit=5` | Search NVD by keyword |
| GET | `/api/v1/kev?limit=20` | Browse CISA KEV records |
| GET | `/api/v1/kev?cve_id=CVE-2021-44228` | Find a CVE in CISA KEV |
| GET | `/api/v1/kev?vendor=Microsoft&limit=20` | Filter CISA KEV by vendor |

### Example

```bash
curl "https://mohammed-al-safi-mcp.rswl09202.workers.dev/api/v1/cve/CVE-2021-44228"
```

Responses are JSON. Successful responses include a `data` object or array and a `meta` object. Errors use an `error.message` field. Public endpoints support cross-origin browser requests (CORS) and GET/OPTIONS only. Results are limited to 10 NVD records per search and 100 KEV records per request. Upstream NIST/CISA availability and their own usage policies apply. Do not treat catalog inclusion as proof that a particular system is compromised.

### Deploy the API update

The REST API is part of this Worker source. Deploy from the `mcp-server` directory using the existing Cloudflare Worker account and project. The Wrangler name is aligned with the existing `mohammed-al-safi-mcp` Worker. After deployment, test `/api/v1/health` before using the other endpoints. Keep any Worker secrets configured in Cloudflare; never put them in this repository.

For Git-connected Cloudflare Workers Builds in this repository, set the root directory to `mcp-server` and the deploy command to `npx wrangler deploy`. Keep the existing `/mcp` route intact when updating the Worker.


## AlienVault OTX integration | ربط AlienVault OTX

The Worker exposes `GET /api/v1/otx/status`. It reads the OTX API key only from the Cloudflare Worker secret named `OTX_API_KEY`, calls the subscribed-pulses endpoint with the `X-OTX-API-KEY` header, and returns aggregate connection and pulse statistics only. It does not expose the API key or individual subscription records.

Configure the secret in Cloudflare Dashboard → Workers & Pages → `mohammed-al-safi-mcp` → Settings → Variables and Secrets → Add → Secret, name it `OTX_API_KEY`, and paste a newly rotated OTX key. Do not use a key that has been posted in chat or committed to source control. Redeploy the Worker after committing this update if Cloudflare does not auto-deploy it.
