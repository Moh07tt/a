import { McpServer } from "@modelcontextprotocol/server";
import { createMcpHandler } from "agents/mcp/server";
import { Client } from "@modelcontextprotocol/client";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { z } from "zod";

interface Env {
  MCP_ACCESS_TOKEN?: string;
  EXTERNAL_MCP_SERVERS?: string;
}

type ExternalServer = {
  id: string;
  name: string;
  url: string;
  headers?: Record<string, string>;
};

const SITE_ORIGIN = "https://mohammed-al-safi-cyber-intelligence.pages.dev";
const NVD_API = "https://services.nvd.nist.gov/rest/json/cves/2.0";
const CISA_KEV = "https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json";

function textResult(value: unknown) {
  return { content: [{ type: "text" as const, text: JSON.stringify(value, null, 2) }] };
}

function safeExternalServers(env: Env): ExternalServer[] {
  if (!env.EXTERNAL_MCP_SERVERS) return [];
  try {
    const parsed = JSON.parse(env.EXTERNAL_MCP_SERVERS);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is ExternalServer =>
      item && typeof item.id === "string" &&
      /^[a-z0-9_-]{2,40}$/i.test(item.id) &&
      typeof item.name === "string" &&
      typeof item.url === "string" &&
      item.url.startsWith("https://") &&
      !/localhost|127\.0\.0\.1|\[::1\]/i.test(item.url)
    ).slice(0, 10);
  } catch {
    return [];
  }
}

function createServer(env: Env) {
  const server = new McpServer({
    name: "Mohammed Al-Safi Cyber Intelligence",
    version: "0.1.0",
  });

  server.registerTool(
    "search_cve",
    {
      description: "Search the public NIST NVD CVE database by CVE ID or keyword. Defensive research only.",
      inputSchema: {
        cve_id: z.string().regex(/^CVE-\d{4}-\d{4,}$/i).optional(),
        keyword: z.string().min(2).max(120).optional(),
        limit: z.number().int().min(1).max(10).default(5),
      },
    },
    async ({ cve_id, keyword, limit }) => {
      if (!cve_id && !keyword) {
        return textResult({ error: "Provide cve_id or keyword." });
      }
      const url = new URL(NVD_API);
      if (cve_id) url.searchParams.set("cveId", cve_id.toUpperCase());
      if (keyword) url.searchParams.set("keywordSearch", keyword);
      url.searchParams.set("resultsPerPage", String(limit));
      const response = await fetch(url, {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(12000),
      });
      if (!response.ok) return textResult({ error: "NVD request failed", status: response.status });
      const data = await response.json() as any;
      const results = (data.vulnerabilities ?? []).slice(0, limit).map((entry: any) => {
        const cve = entry.cve ?? {};
        const description = (cve.descriptions ?? []).find((d: any) => d.lang === "en")?.value ?? "";
        const metric = cve.metrics?.cvssMetricV40?.[0]?.cvssData ??
          cve.metrics?.cvssMetricV31?.[0]?.cvssData ??
          cve.metrics?.cvssMetricV30?.[0]?.cvssData ??
          cve.metrics?.cvssMetricV2?.[0]?.cvssData;
        return {
          id: cve.id,
          published: cve.published,
          lastModified: cve.lastModified,
          status: cve.vulnStatus,
          description: description.slice(0, 1400),
          cvss: metric ? { version: metric.version, baseScore: metric.baseScore, severity: metric.baseSeverity } : null,
          source: "NIST National Vulnerability Database",
          url: `https://nvd.nist.gov/vuln/detail/${encodeURIComponent(cve.id ?? "")}`,
        };
      });
      return textResult({ totalResults: data.totalResults ?? results.length, results, source: NVD_API });
    },
  );

  server.registerTool(
    "get_cisa_kev",
    {
      description: "Retrieve or filter CISA's public Known Exploited Vulnerabilities catalog. This is a public defensive intelligence source.",
      inputSchema: {
        cve_id: z.string().regex(/^CVE-\d{4}-\d{4,}$/i).optional(),
        vendor: z.string().max(80).optional(),
        limit: z.number().int().min(1).max(20).default(10),
      },
    },
    async ({ cve_id, vendor, limit }) => {
      const response = await fetch(CISA_KEV, {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(12000),
      });
      if (!response.ok) return textResult({ error: "CISA KEV request failed", status: response.status });
      const data = await response.json() as any;
      let items = Array.isArray(data.vulnerabilities) ? data.vulnerabilities : [];
      if (cve_id) items = items.filter((x: any) => String(x.cveID).toUpperCase() === cve_id.toUpperCase());
      if (vendor) items = items.filter((x: any) => String(x.vendorProject ?? "").toLowerCase().includes(vendor.toLowerCase()));
      const totalMatches = items.length;
      return textResult({
        catalogVersion: data.catalogVersion,
        dateReleased: data.dateReleased,
        totalMatches,
        results: items.slice(0, limit).map((x: any) => ({
          cveID: x.cveID,
          vendorProject: x.vendorProject,
          product: x.product,
          vulnerabilityName: x.vulnerabilityName,
          dateAdded: x.dateAdded,
          dueDate: x.dueDate,
          knownRansomwareCampaignUse: x.knownRansomwareCampaignUse,
          requiredAction: x.requiredAction,
          notes: x.notes,
        })),
        source: CISA_KEV,
        note: "CISA KEV inclusion indicates known exploitation in the wild; it does not prove compromise of a particular system.",
      });
    },
  );

  server.registerTool(
    "list_external_mcp_servers",
    {
      description: "List external MCP servers explicitly configured by the platform operator. Only configured HTTPS endpoints are eligible for proxy calls.",
      inputSchema: {},
    },
    async () => textResult(safeExternalServers(env).map(({ id, name, url }) => ({ id, name, endpoint: url }))),
  );

  server.registerTool(
    "call_external_mcp_tool",
    {
      description: "Call a tool on an operator-approved external MCP server. Requires MCP_ACCESS_TOKEN to be configured on the Worker. Never pass passwords or private user data.",
      inputSchema: {
        server_id: z.string().regex(/^[a-z0-9_-]{2,40}$/i),
        tool_name: z.string().min(1).max(100),
        arguments: z.record(z.string(), z.unknown()).default({}),
      },
    },
    async ({ server_id, tool_name, arguments: toolArguments }, extra) => {
      if (!env.MCP_ACCESS_TOKEN) {
        return textResult({ error: "External MCP bridge is disabled until the operator configures MCP_ACCESS_TOKEN." });
      }
      const auth = (extra as any)?.http?.req?.headers?.get("authorization") ?? "";
      if (auth !== `Bearer ${env.MCP_ACCESS_TOKEN}`) {
        return textResult({ error: "Unauthorized. Supply the platform MCP access token." });
      }
      const approved = safeExternalServers(env).find((item) => item.id === server_id);
      if (!approved) return textResult({ error: "Unknown or unapproved external MCP server." });

      const client = new Client({ name: "mohammed-al-safi-mcp-bridge", version: "0.1.0" });
      const transport = new StreamableHTTPClientTransport(new URL(approved.url), {
        requestInit: { headers: approved.headers ?? {} },
      });
      try {
        await client.connect(transport);
        const result = await client.callTool({ name: tool_name, arguments: toolArguments });
        return textResult({ server: approved.name, tool: tool_name, result });
      } catch (error) {
        return textResult({ error: "External MCP call failed", detail: String(error).slice(0, 500) });
      } finally {
        await client.close().catch(() => undefined);
      }
    },
  );

  return server;
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext) {
    const origin = request.headers.get("Origin");
    if (origin && origin !== SITE_ORIGIN) {
      return new Response("Forbidden origin", { status: 403 });
    }
    const handler = createMcpHandler(() => createServer(env), { route: "/mcp" });
    return handler(request, env, ctx);
  },
};
