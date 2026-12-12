import { McpServer } from "@modelcontextprotocol/server";
import { createMcpHandler } from "agents/mcp/server";
import { Client } from "@modelcontextprotocol/client";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { z } from "zod";

interface Env {
  AI: Ai;
  DAILY_LIMITER: DurableObjectNamespace;
  MCP_ACCESS_TOKEN?: string;
  EXTERNAL_MCP_SERVERS?: string;
  OTX_API_KEY?: string;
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
const APACHE_LOG4J_DOWNLOAD = "https://logging.apache.org/log4j/2.x/download.cgi";
const APACHE_LOG4J_VERSIONS = "https://logging.apache.org/log4j/2.x/download.html";
const APACHE_LOG4J_SECURITY = "https://logging.apache.org/log4j/2.x/security.html";

async function fetchApacheLog4jReleaseInfo() {
  try {
    const response = await fetch(APACHE_LOG4J_DOWNLOAD, {
      headers: { Accept: "text/html" },
      signal: AbortSignal.timeout(8000),
      cf: { cacheTtl: 900, cacheEverything: true },
    } as RequestInit);
    if (!response.ok) throw new Error(`Apache download page returned ${response.status}`);
    const html = await response.text();
    const pageText = html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;|&#160;/gi, " ")
      .replace(/&amp;/gi, "&")
      .replace(/\s+/g, " ");
    const latestMatch = pageText.match(/Latest\s*\(?\s*(\d+\.\d+\.\d+)\s*\)?/i);
    const ltsMatch = pageText.match(/Long[- ]term support,?\s*LTS\s*\(?\s*(\d+\.\d+\.\d+)\s*\)?/i);
    if (!latestMatch && !ltsMatch) throw new Error("Could not parse release versions from Apache page");
    return {
      status: "available",
      latest: latestMatch?.[1] ?? null,
      lts: ltsMatch?.[1] ?? null,
      retrievedAt: new Date().toISOString(),
      source: "Apache Log4j official download page",
      downloadUrl: APACHE_LOG4J_DOWNLOAD,
      versionsUrl: APACHE_LOG4J_VERSIONS,
      securityUrl: APACHE_LOG4J_SECURITY,
      note: "Use the latest maintained release compatible with the application's Java runtime and vendor distribution. The LTS line is an alternative for compatibility constraints; confirm the maintenance status on Apache's versioning page.",
    };
  } catch (error) {
    return {
      status: "unavailable",
      latest: null,
      lts: null,
      retrievedAt: new Date().toISOString(),
      source: "Apache Log4j official download page",
      downloadUrl: APACHE_LOG4J_DOWNLOAD,
      versionsUrl: APACHE_LOG4J_VERSIONS,
      securityUrl: APACHE_LOG4J_SECURITY,
      error: String((error as any)?.message || error).slice(0, 240),
    };
  }
}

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


const API_VERSION = "v1";
const API_CACHE_SECONDS = 300;

function apiJson(data: unknown, status = 200) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": status === 200 ? `public, max-age=60, s-maxage=${API_CACHE_SECONDS}` : "no-store",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Accept, Content-Type",
      "Access-Control-Max-Age": "86400",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

function apiError(message: string, status: number, details?: unknown) {
  return apiJson({ error: { message, ...(details === undefined ? {} : { details }) } }, status);
}

function validCveId(value: string) {
  return /^CVE-\d{4}-\d{4,}$/i.test(value);
}

async function fetchCveIntelligence(cveId: string) {
  const nvdUrl = new URL(NVD_API);
  nvdUrl.searchParams.set("cveIds", cveId);
  nvdUrl.searchParams.set("resultsPerPage", "1");

  const [nvdResult, kevResult] = await Promise.allSettled([
    fetch(nvdUrl, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(9000), cf: { cacheTtl: 300, cacheEverything: true } } as RequestInit),
    fetch(CISA_KEV, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(9000), cf: { cacheTtl: 300, cacheEverything: true } } as RequestInit),
  ]);

  let nvd: any = null;
  let nvdStatus = "unavailable";
  if (nvdResult.status === "fulfilled" && nvdResult.value.ok) {
    const payload = await nvdResult.value.json() as any;
    const cve = payload?.vulnerabilities?.[0]?.cve;
    if (cve) {
      const description = (cve.descriptions ?? []).find((item: any) => item.lang === "en")?.value ?? (cve.descriptions ?? [])[0]?.value ?? "";
      const metric = cve.metrics?.cvssMetricV40?.[0]?.cvssData ?? cve.metrics?.cvssMetricV31?.[0]?.cvssData ?? cve.metrics?.cvssMetricV30?.[0]?.cvssData ?? cve.metrics?.cvssMetricV2?.[0]?.cvssData;
      const affected: any[] = [];
      const collectAffected = (node: any) => {
        if (!node || typeof node !== "object") return;
        if (Array.isArray(node)) { node.forEach(collectAffected); return; }
        if (Array.isArray(node.cpeMatch)) {
          for (const match of node.cpeMatch) {
            if (match.vulnerable && match.criteria) affected.push({
              criteria: match.criteria,
              versionStartIncluding: match.versionStartIncluding ?? null,
              versionStartExcluding: match.versionStartExcluding ?? null,
              versionEndIncluding: match.versionEndIncluding ?? null,
              versionEndExcluding: match.versionEndExcluding ?? null,
            });
          }
        }
        Object.values(node).forEach((value: any) => {
          if (value && typeof value === "object") collectAffected(value);
        });
      };
      collectAffected(cve.configurations);
      nvd = {
        id: cve.id, published: cve.published, lastModified: cve.lastModified, status: cve.vulnStatus,
        description: String(description).slice(0, 1800),
        cvss: metric ? { version: metric.version, score: metric.baseScore, severity: metric.baseSeverity, vector: metric.vectorString } : null,
        weaknesses: (cve.weaknesses ?? []).flatMap((item: any) => item.description ?? []).filter((item: any) => item.lang === "en").map((item: any) => item.value).slice(0, 8),
        affected: affected.slice(0, 30),
        references: (cve.references ?? []).slice(0, 8).map((item: any) => ({ url: item.url, source: item.source, tags: item.tags ?? [] })),
        source: "NIST NVD", sourceUrl: `https://nvd.nist.gov/vuln/detail/${encodeURIComponent(cveId)}`
      };
      nvdStatus = "found";
    } else nvdStatus = "not_found";
  } else if (nvdResult.status === "fulfilled") nvdStatus = `upstream_${nvdResult.value.status}`;

  let kev: any = null;
  let kevStatus = "unavailable";
  if (kevResult.status === "fulfilled" && kevResult.value.ok) {
    const catalog = await kevResult.value.json() as any;
    const row = (catalog.vulnerabilities ?? []).find((item: any) => String(item.cveID).toUpperCase() === cveId);
    kev = row ? {
      cveID: row.cveID, vendorProject: row.vendorProject, product: row.product, vulnerabilityName: row.vulnerabilityName,
      dateAdded: row.dateAdded, dueDate: row.dueDate, knownRansomwareCampaignUse: row.knownRansomwareCampaignUse,
      requiredAction: row.requiredAction, notes: row.notes, source: "CISA KEV",
      sourceUrl: "https://www.cisa.gov/known-exploited-vulnerabilities-catalog"
    } : null;
    kevStatus = row ? "listed" : "not_listed";
  } else if (kevResult.status === "fulfilled") kevStatus = `upstream_${kevResult.value.status}`;

  const isLog4jFinding = cveId === "CVE-2021-44228" ||
    /apache\\.logging\\.log4j|log4j-core|apache log4j/i.test([
      nvd?.description ?? "",
      ...(nvd?.affected ?? []).map((item: any) => item.criteria ?? ""),
    ].join(" "));
  const apacheLog4j = isLog4jFinding ? await fetchApacheLog4jReleaseInfo() : null;
  const remediationGuidance = isLog4jFinding ? {
    status: apacheLog4j?.status === "available" && (apacheLog4j.latest || apacheLog4j.lts) ? "verified_from_apache" : "apache_lookup_unavailable",
    recommendation: apacheLog4j?.status === "available" && (apacheLog4j.latest || apacheLog4j.lts)
      ? "Upgrade to the latest maintained Apache Log4j release compatible with the application's Java runtime; use the current LTS line only when compatibility constraints require it. Verify vendor-bundled distributions and test compatibility."
      : "Do not guess or recommend a historical fixed version. Check Apache's official download, version-maintenance, and security pages before selecting a currently maintained release.",
    forbiddenOutdatedRecommendations: ["2.15.0", "2.16.0", "2.17.1", "2.17.2"],
    sources: [APACHE_LOG4J_DOWNLOAD, APACHE_LOG4J_VERSIONS, APACHE_LOG4J_SECURITY]
  } : null;

  return {
    cveId, retrievedAt: new Date().toISOString(), nvdStatus, nvd,
    cisaKevStatus: kevStatus, cisaKev: kev,
    apacheLog4j,
    remediationGuidance,
    interpretation: "CISA KEV listing means CISA identifies this vulnerability as known exploited. Absence from KEV does not prove it is never exploited."
  };
}

async function handlePublicApi(request: Request, env: Env): Promise<Response> {
  if (request.method === "OPTIONS") return apiJson({ ok: true });
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, "") || "/";
  if (path === "/api/v1/ai/chat") {
    if (request.method !== "POST") return apiError("Method not allowed. Use POST.", 405);
    const ip = request.headers.get("CF-Connecting-IP") || "unknown";
    let body: any;
    try { body = await request.json(); } catch { return apiError("Invalid JSON body.", 400); }
    const messages = Array.isArray(body?.messages) ? body.messages.slice(-8) : [];
    if (!messages.length || messages.length > 8) return apiError("Send between 1 and 8 recent messages.", 400);
    const clean = messages.map((m: any) => ({
      role: m?.role === "assistant" ? "assistant" : "user",
      content: typeof m?.content === "string" ? m.content.trim().slice(0, 1200) : ""
    })).filter((m: any) => m.content.length > 0);
    if (!clean.length || clean[clean.length - 1].role !== "user") return apiError("A user question is required.", 400);
    const lastQuestion = clean[clean.length - 1].content;
    if (lastQuestion.length < 2) return apiError("Question is too short.", 400);
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(ip));
    const visitorKey = [...new Uint8Array(digest)].map(x => x.toString(16).padStart(2,"0")).join("");
    const limiter = env.DAILY_LIMITER.get(env.DAILY_LIMITER.idFromName(visitorKey));
    const limitResponse = await limiter.fetch("https://limit/check", { method: "POST" });
    const limitData: any = await limitResponse.json();
    if (!limitData.allowed) return apiJson({ error: { message: "Daily limit reached. Try again tomorrow.", code: "DAILY_LIMIT" }, remaining: 0 }, 429);
    const cveMatch = [...clean].reverse().filter((message: any) => message.role === "user").map((message: any) => message.content.match(/\bCVE-\d{4}-\d{4,}\b/i)).find(Boolean);
    let sourceContext = "";
    let sourceMeta: any = null;
    if (cveMatch) {
      try {
        const intel = await fetchCveIntelligence(cveMatch[0].toUpperCase());
        sourceMeta = {
          cveId: intel.cveId,
          retrievedAt: intel.retrievedAt,
          nvdPublished: intel.nvd?.published ?? null,
          nvdLastModified: intel.nvd?.lastModified ?? null,
          nvd: { status: intel.nvdStatus, name: "NIST NVD", url: intel.nvd?.sourceUrl ?? `https://nvd.nist.gov/vuln/detail/${encodeURIComponent(intel.cveId)}` },
          cisaKev: { status: intel.cisaKevStatus, name: "CISA KEV", url: "https://www.cisa.gov/known-exploited-vulnerabilities-catalog" },
          apacheLog4j: intel.apacheLog4j ? {
            status: intel.apacheLog4j.status,
            latest: intel.apacheLog4j.latest,
            lts: intel.apacheLog4j.lts,
            retrievedAt: intel.apacheLog4j.retrievedAt,
            url: intel.apacheLog4j.downloadUrl,
            versionsUrl: intel.apacheLog4j.versionsUrl,
            securityUrl: intel.apacheLog4j.securityUrl,
            remediationGuidance: intel.remediationGuidance
          } : null
        };
        sourceContext = "\n\nVERIFIED LIVE SOURCE DATA (use as factual grounding; do not invent missing fields):\n" + JSON.stringify(intel);
      } catch (sourceError) {
        console.error("CVE intelligence lookup failed", { message: String((sourceError as any)?.message || sourceError), cveId: cveMatch[0].toUpperCase() });
        sourceContext = "\n\nLive NVD/CISA lookup failed. Tell the user live verification is temporarily unavailable and do not guess current CVE facts.";
      }
    }
    const system = "You are the built-in Cyber Intelligence AI assistant of this platform. If asked who you are, identify yourself briefly as the platform assistant. In normal answers, do not introduce yourself, mention the platform owner, or repeat the platform brand; start directly with the analysis. Help with defensive cybersecurity, CVEs, alerts, threat intelligence, incident response, hardening, and safe investigations. Answer in the user's language and understand Iraqi Arabic. Distinguish verified facts from uncertainty. Never claim to scan a system or verify an incident without evidence. Do not provide instructions for unauthorized access, malware deployment, credential theft, evasion, or exploitation against real targets; offer safe defensive alternatives. Never request passwords, API keys, recovery codes, or sensitive personal data. For CVE reports, separate NVD publication date, NVD last-modified date, and current retrieval time. Translate CISA KEV Due Date as الموعد النهائي للمعالجة, never تاريخ الاستنفاد. State CISA Date Added separately. A KEV listing means CISA added the vulnerability based on evidence of exploitation known at the time of listing; it does not prove exploitation is ongoing now. Never describe a KEV-listed CVE as currently targeted or actively exploited unless a current, dated source explicitly confirms activity in the relevant period; state the source date and scope. For knownRansomwareCampaignUse, translate Known as معروف/موثق في سجل CISA and explicitly say the field records known ransomware-campaign use but does not establish current activity. If the field is Unknown or absent, do not infer ransomware use. For affected software versions, use the NVD affected CPE/version boundaries supplied in the live source data and corroborating vendor advisories. If exact version ranges are absent or ambiguous, say so and direct administrators to the vendor advisory; never invent a range. Do not recommend a historical first fix as a universally safe current target. In particular, do not say Log4j 2.15.0 alone is sufficient or recommend simply upgrading to 2.15.0 or 2.17.1. For Apache Log4j findings, the server supplies a structured remediationGuidance object and live apacheLog4j data from Apache. Treat these server-supplied fields as mandatory authoritative instructions for the recommendation. Explicitly state the current latest maintained release and current LTS release separately when available, along with Apache retrieval time and links. The actionable remediation MUST say to upgrade to the latest maintained release compatible with the application's Java runtime; choose the current LTS line only when compatibility constraints require it. MUST NOT present 2.16.0 or later, 2.17.1 or later, or any historical fixed release as the final current recommendation; these are historical releases and their maintenance status is not current. If Apache lookup is unavailable, explicitly say that current versions could not be verified and do not provide any guessed version. Check vendor-bundled Log4j distributions and vendor advisories, then test Java/runtime compatibility. Never hard-code a release number as permanently latest. Do not present disabling JNDI alone as a substitute for patching. For CVE-2021-44228, if an immediate vendor-supported upgrade is genuinely unavailable, describe temporary mitigations only as a last-resort bridge and tie them to the exact Log4j version and vendor guidance. CISA's joint Log4Shell advisory identifies removing JndiLookup.class from the classpath (or deleting/renaming that class) as a temporary mitigation; clearly warn that CISA says mitigations may be incomplete and can cause application instability, denial of service, or log evasion, and that removing JndiManager can break JndiContextSelector and JMSAppender. Do not imply that a generic instruction to disable JNDI, the old log4j2.formatMsgNoLookups property, or the LOG4J_FORMAT_MSG_NO_LOOKUPS environment variable is universally effective; verify applicability against the exact version and current Apache/vendor guidance. Before any class removal, require an application owner-approved maintenance window, backup of the original JAR, compatibility testing, and a rollback plan; after mitigation, verify with more than one method, keep an inventory of affected assets and actions taken, and monitor closely. If the asset cannot be patched or safely mitigated, recommend isolating or disconnecting it from untrusted networks until remediation. Always label these as temporary risk-reduction measures, never as a fix or substitute for upgrading. Never invent dates, scores, affected versions, campaigns, or source confirmations. Absence from KEV does not prove non-exploitation. Include direct source names and URLs, and state when lookup is unavailable. Keep reports structured, concise, and actionable; avoid unsupported certainty and repetitive introductions.";
    try {
      const result: any = await env.AI.run("@cf/zai-org/glm-4.7-flash", {
        messages: [{ role: "system", content: system + sourceContext }, ...clean],
        max_completion_tokens: 1200,
        temperature: 0.3,
        chat_template_kwargs: { enable_thinking: false }
      });
      const content = result?.response
        ?? result?.choices?.[0]?.message?.content
        ?? result?.result?.response
        ?? result?.result?.choices?.[0]?.message?.content
        ?? result?.message?.content
        ?? result?.output_text
        ?? result?.content;
      const answer = typeof content === "string"
        ? content.trim()
        : Array.isArray(content)
          ? content.map((part: any) => typeof part === "string" ? part : part?.text || "").join("\\n").trim()
          : "";
      if (!answer) {
        console.error("Workers AI returned no text", {
          resultType: typeof result,
          resultKeys: result && typeof result === "object" ? Object.keys(result) : [],
          choiceKeys: result?.choices?.[0] && typeof result.choices[0] === "object" ? Object.keys(result.choices[0]) : [],
          messageKeys: result?.choices?.[0]?.message && typeof result.choices[0].message === "object" ? Object.keys(result.choices[0].message) : []
        });
        throw new Error("Empty model response");
      }
      return apiJson({ answer, remaining: limitData.remaining, limit: 50, sources: sourceMeta });
    } catch (error) {
      const err = error as any;
      console.error("Workers AI inference failed", {
        name: String(err?.name || "Error"),
        message: String(err?.message || err || "Unknown Workers AI error"),
        stack: String(err?.stack || ""),
        model: "@cf/zai-org/glm-4.7-flash"
      });
      return apiError("AI service is temporarily unavailable. Please try again.", 503);
    }
  }
  if (request.method !== "GET") return apiError("Method not allowed. Use GET.", 405);

  if (path === "/api/v1/otx/status") {
    if (!env.OTX_API_KEY) return apiJson({ error: { message: "AlienVault OTX is not configured. Add OTX_API_KEY as a Worker secret." } }, 503);
    const upstream = await fetch("https://otx.alienvault.com/api/v1/pulses/subscribed?limit=10", {
      headers: { Accept: "application/json", "X-OTX-API-KEY": env.OTX_API_KEY },
      signal: AbortSignal.timeout(12000),
      cf: { cacheTtl: 120, cacheEverything: true },
    } as RequestInit);
    if (!upstream.ok) return apiJson({ error: { message: "AlienVault OTX request failed.", upstreamStatus: upstream.status } }, upstream.status === 401 || upstream.status === 403 ? 502 : 503);
    const payload = await upstream.json() as any;
    const pulses = Array.isArray(payload.results) ? payload.results : Array.isArray(payload.pulses) ? payload.pulses : [];
    const indicatorCount = pulses.reduce((sum: number, pulse: any) => sum + (Number(pulse.indicator_count ?? pulse.indicators_count ?? pulse.count ?? 0) || 0), 0);
    const latest = pulses.map((pulse: any) => pulse.modified ?? pulse.created ?? null).filter(Boolean).sort().reverse()[0] ?? null;
    return apiJson({
      data: { connected: true, pulseCount: Number(payload.count ?? pulses.length) || pulses.length, returnedPulses: pulses.length, indicatorCount, latestUpdated: latest },
      meta: { source: "AlienVault OTX", retrievedAt: new Date().toISOString() }
    });
  }

  if (path === "/api/v1/otx/indicators") {
    if (!env.OTX_API_KEY) return apiError("AlienVault OTX is not configured.", 503);
    const limit = Math.min(50, Math.max(1, Number(url.searchParams.get("limit")) || 20));
    const upstream = await fetch("https://otx.alienvault.com/api/v1/pulses/subscribed?limit=10", {
      headers: { Accept: "application/json", "X-OTX-API-KEY": env.OTX_API_KEY },
      signal: AbortSignal.timeout(15000),
    });
    if (!upstream.ok) return apiError("AlienVault OTX request failed.", upstream.status === 401 || upstream.status === 403 ? 502 : 503, { upstreamStatus: upstream.status });
    const payload = await upstream.json() as any;
    const pulses = Array.isArray(payload.results) ? payload.results : Array.isArray(payload.pulses) ? payload.pulses : [];
    const rows: any[] = [];
    for (const pulse of pulses.slice(0, 10)) {
      let indicators = Array.isArray(pulse.indicators) ? pulse.indicators : [];
      if (!indicators.length && pulse.id) {
        try {
          const detailResponse = await fetch("https://otx.alienvault.com/api/v1/pulses/" + encodeURIComponent(String(pulse.id)), {
            headers: { Accept: "application/json", "X-OTX-API-KEY": env.OTX_API_KEY },
            signal: AbortSignal.timeout(8000),
          });
          if (detailResponse.ok) {
            const detail = await detailResponse.json() as any;
            indicators = Array.isArray(detail.indicators) ? detail.indicators : [];
          }
        } catch { /* Keep the pulse even if its optional detail request fails. */ }
      }
      for (const indicator of indicators) {
        rows.push({
          type: String(indicator.type ?? "unknown"),
          indicator: String(indicator.indicator ?? ""),
          title: String(pulse.name ?? pulse.author_name ?? "OTX pulse"),
          description: String(indicator.description ?? pulse.description ?? "").slice(0, 500),
          created: indicator.created ?? pulse.created ?? null,
          pulseId: String(pulse.id ?? ""),
          source: "AlienVault OTX",
        });
      }
    }
    // Normalize keys so case-only variants do not appear as separate indicators.
    const uniqueMap = new Map<string, any>();
    for (const row of rows.filter(row => row.indicator)) {
      const key = String(row.type).trim().toLowerCase() + ":" + String(row.indicator).trim().toLowerCase();
      const existing = uniqueMap.get(key);
      const rowTime = Date.parse(String(row.created ?? "")) || 0;
      const existingTime = Date.parse(String(existing?.created ?? "")) || 0;
      if (!existing || rowTime >= existingTime) uniqueMap.set(key, row);
    }
    const unique = [...uniqueMap.values()].sort((a, b) =>
      (Date.parse(String(b.created ?? "")) || 0) - (Date.parse(String(a.created ?? "")) || 0)
    );
    return apiJson({
      data: unique.slice(0, limit),
      meta: { returned: Math.min(unique.length, limit), totalCollected: unique.length, duplicatesRemoved: rows.filter(row => row.indicator).length - unique.length, pulsesChecked: pulses.length, source: "AlienVault OTX", retrievedAt: new Date().toISOString() }
    });
  }

  if (path === "/api/v1/otx/analyze") {
    if (!env.OTX_API_KEY) return apiError("AlienVault OTX is not configured.", 503);
    const type = (url.searchParams.get("type") ?? "").trim();
    const indicator = (url.searchParams.get("indicator") ?? "").trim();
    const allowedTypes = new Set(["IPv4", "IPv6", "domain", "hostname", "URL", "URI", "FileHash-MD5", "FileHash-SHA1", "FileHash-SHA256", "email", "CIDR", "Mutex", "FilePath", "imphash", "PEHash", "JA3"]);
    if (!allowedTypes.has(type)) return apiError("Unsupported OTX indicator type.", 400);
    if (!indicator || indicator.length > 512 || indicator.includes("/") || indicator.includes("\\") || indicator.includes("\n")) return apiError("Invalid indicator value.", 400);
    // OTX groups all file hash lookups under the "file" indicator family.
    const apiType = type.startsWith("FileHash-") ? "file" :
      type === "URL" || type === "URI" ? "url" :
      type === "hostname" ? "domain" : type;
    const upstreamUrl = "https://otx.alienvault.com/api/v1/indicators/" + encodeURIComponent(apiType) + "/" + encodeURIComponent(indicator) + "/general";
    const upstream = await fetch(upstreamUrl, { headers: { Accept: "application/json", "X-OTX-API-KEY": env.OTX_API_KEY }, signal: AbortSignal.timeout(12000) });
    if (!upstream.ok) return apiError(
      upstream.status === 404 ? "OTX has no analysis record for this indicator." : "OTX analysis is temporarily unavailable.",
      upstream.status === 404 ? 404 : 502,
      { upstreamStatus: upstream.status, indicatorType: apiType }
    );
    const result = await upstream.json() as any;
    const pulseInfo = result.pulse_info ?? {};
    const pulseRows = Array.isArray(pulseInfo.pulses) ? [...pulseInfo.pulses] : [];
    const requestedPulseId = (url.searchParams.get("pulse_id") ?? "").trim();
    let sourcePulse: any = null;
    if (requestedPulseId) {
      if (!/^[a-zA-Z0-9_-]{1,100}$/.test(requestedPulseId)) return apiError("Invalid OTX pulse ID.", 400);
      try {
        const pulseResponse = await fetch("https://otx.alienvault.com/api/v1/pulses/" + encodeURIComponent(requestedPulseId), {
          headers: { Accept: "application/json", "X-OTX-API-KEY": env.OTX_API_KEY },
          signal: AbortSignal.timeout(10000),
        });
        if (pulseResponse.ok) {
          const detail = await pulseResponse.json() as any;
          const indicators = Array.isArray(detail.indicators) ? detail.indicators : [];
          const exactMatch = indicators.some((entry: any) =>
            String(entry.indicator ?? "").trim().toLowerCase() === indicator.toLowerCase()
          );
          if (exactMatch) {
            sourcePulse = {
              id: String(detail.id ?? requestedPulseId),
              name: String(detail.name ?? "OTX pulse").slice(0, 180),
              created: detail.created ?? null,
              modified: detail.modified ?? null,
              link: "https://otx.alienvault.com/pulse/" + encodeURIComponent(String(detail.id ?? requestedPulseId)),
            };
            pulseRows.push(detail);
          }
        }
      } catch { /* The general indicator result remains available if pulse detail is unavailable. */ }
    }
    const pulseMap = new Map<string, any>();
    for (const pulse of pulseRows) {
      const name = String(pulse.name ?? "OTX pulse").trim().slice(0, 180);
      const key = String(pulse.id ?? name).trim().toLowerCase();
      const toText = (item: any) => typeof item === "string" ? item : String(item?.name ?? item?.display_name ?? item?.value ?? "");
      const families = (Array.isArray(pulse.malware_families) ? pulse.malware_families : []).map(toText).filter(Boolean);
      const tags = (Array.isArray(pulse.tags) ? pulse.tags : []).map(toText).filter(Boolean);
      const existing = pulseMap.get(key);
      if (existing) {
        existing.malwareFamilies = [...new Set([...existing.malwareFamilies, ...families])].slice(0, 5);
        existing.tags = [...new Set([...existing.tags, ...tags])].slice(0, 8);
        if ((Date.parse(String(pulse.modified ?? "")) || 0) > (Date.parse(String(existing.modified ?? "")) || 0)) {
          existing.modified = pulse.modified ?? null;
          existing.created = pulse.created ?? existing.created;
        }
      } else {
        pulseMap.set(key, { id: String(pulse.id ?? ""), name, created: pulse.created ?? null, modified: pulse.modified ?? null, link: pulse.id ? "https://otx.alienvault.com/pulse/" + encodeURIComponent(String(pulse.id)) : null, malwareFamilies: [...new Set(families)].slice(0, 5), tags: [...new Set(tags)].slice(0, 8) });
      }
    }
    const cleanPulses = [...pulseMap.values()].sort((a, b) =>
      (Date.parse(String(b.modified ?? b.created ?? "")) || 0) - (Date.parse(String(a.modified ?? a.created ?? "")) || 0)
    ).slice(0, 5);
    const reported = pulseMap.size > 0 || Boolean(sourcePulse);
    return apiJson({ data: { indicator, type, classification: reported ? "reported_in_threat_intelligence" : "no_match_found", classificationBasis: reported ? "At least one OTX pulse reports this indicator." : "No related pulse was returned by this OTX lookup.", pulseCount: Math.max(Number(pulseInfo.count ?? 0), pulseMap.size), uniquePulseCount: pulseMap.size, sourcePulse, pulses: cleanPulses, reputation: result.reputation ?? null, validation: Array.isArray(result.validation) ? result.validation.slice(0, 10) : [], source: "AlienVault OTX", note: "A pulse match indicates threat-intelligence reporting, not proof that a system is compromised. No match does not prove an indicator is safe." }, meta: { source: "AlienVault OTX", retrievedAt: new Date().toISOString() } });
  }
  if (path === "/api/v1/health") {
    return apiJson({
      name: "Mohammed Al-Mousawi Cyber Intelligence API",
      version: API_VERSION,
      status: "online",
      endpoints: [
        "GET /api/v1/health",
        "GET /api/v1/cve/{CVE-ID}",
        "GET /api/v1/cves?keyword={term}&limit=10",
        "GET /api/v1/kev?cve_id={CVE-ID}&vendor={name}&limit=20",
      ],
      authentication: "Not required for public read-only endpoints",
      sources: ["NIST NVD", "CISA KEV", "AlienVault OTX (when configured)"],
      updated: new Date().toISOString(),
    });
  }

  if (path.startsWith("/api/v1/cve/")) {
    const cveId = decodeURIComponent(path.slice("/api/v1/cve/".length)).toUpperCase();
    if (!validCveId(cveId)) return apiError("Invalid CVE ID. Expected format CVE-YYYY-NNNN.", 400);
    const nvdUrl = new URL(NVD_API);
    nvdUrl.searchParams.set("cveId", cveId);
    const upstream = await fetch(nvdUrl, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(12000),
    } as RequestInit);
    if (!upstream.ok) return apiError("NIST NVD is temporarily unavailable.", 502, { upstreamStatus: upstream.status });
    const payload = await upstream.json() as any;
    const entry = payload.vulnerabilities?.[0]?.cve;
    if (!entry) return apiError("CVE record not found.", 404);
    const description = (entry.descriptions ?? []).find((item: any) => item.lang === "en")?.value ?? "";
    const metricRecord = entry.metrics?.cvssMetricV40?.[0] ??
      entry.metrics?.cvssMetricV31?.[0] ??
      entry.metrics?.cvssMetricV30?.[0] ??
      entry.metrics?.cvssMetricV2?.[0] ?? null;
    const metric = metricRecord?.cvssData ?? null;
    const weaknesses = (entry.weaknesses ?? []).flatMap((item: any) =>
      (item.description ?? []).map((description: any) => description.value).filter(Boolean)
    );
    const affected: any[] = [];
    const collectAffected = (node: any) => {
      if (!node || typeof node !== "object") return;
      if (Array.isArray(node)) { node.forEach(collectAffected); return; }
      if (Array.isArray(node.cpeMatch)) {
        for (const match of node.cpeMatch) {
          if (match.vulnerable && match.criteria) affected.push({
            criteria: match.criteria,
            versionStartIncluding: match.versionStartIncluding ?? null,
            versionStartExcluding: match.versionStartExcluding ?? null,
            versionEndIncluding: match.versionEndIncluding ?? null,
            versionEndExcluding: match.versionEndExcluding ?? null,
          });
        }
      }
      Object.values(node).forEach((value: any) => {
        if (value && typeof value === "object") collectAffected(value);
      });
    };
    collectAffected(entry.configurations);
    const references = (entry.references ?? [])
      .filter((item: any) => typeof item.url === "string" && /^https?:\/\//i.test(item.url))
      .slice(0, 12)
      .map((item: any) => ({ url: item.url, source: item.source ?? null, tags: item.tags ?? [] }));
    let kev: any = null;
    try {
      const kevResponse = await fetch(CISA_KEV, {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(8000),
        cf: { cacheTtl: API_CACHE_SECONDS, cacheEverything: true },
      } as RequestInit);
      if (kevResponse.ok) {
        const catalog = await kevResponse.json() as any;
        const match = (catalog.vulnerabilities ?? []).find((item: any) =>
          String(item.cveID ?? "").toUpperCase() === String(entry.id).toUpperCase()
        );
        if (match) kev = {
          listed: true,
          dateAdded: match.dateAdded ?? null,
          dueDate: match.dueDate ?? null,
          vendorProject: match.vendorProject ?? null,
          product: match.product ?? null,
          vulnerabilityName: match.vulnerabilityName ?? null,
          requiredAction: match.requiredAction ?? null,
          knownRansomwareCampaignUse: match.knownRansomwareCampaignUse ?? null,
          notes: match.notes ?? null,
          catalogVersion: catalog.catalogVersion ?? null,
        };
        else kev = { listed: false, catalogVersion: catalog.catalogVersion ?? null };
      }
    } catch { /* NVD details remain available if the optional CISA enrichment is unavailable. */ }
    return apiJson({
      data: {
        id: entry.id,
        published: entry.published,
        lastModified: entry.lastModified,
        status: entry.vulnStatus,
        description,
        cvss: metric ? {
          version: metric.version,
          score: metric.baseScore,
          severity: metric.baseSeverity ?? metricRecord?.baseSeverity ?? null,
          vector: metric.vectorString ?? null,
          source: metricRecord?.source ?? null,
        } : null,
        weaknesses: [...new Set(weaknesses)].slice(0, 12),
        affected: affected.slice(0, 30),
        references,
        kev,
        source: "NIST National Vulnerability Database",
        url: `https://nvd.nist.gov/vuln/detail/${encodeURIComponent(entry.id)}`,
      },
      meta: { apiVersion: API_VERSION, retrievedAt: new Date().toISOString(), enrichmentSources: ["NIST NVD", "CISA KEV"] },
    });
  }

  if (path === "/api/v1/cves") {
    const keyword = (url.searchParams.get("keyword") ?? "").trim();
    const limit = Math.min(10, Math.max(1, Number(url.searchParams.get("limit")) || 5));
    if (keyword.length < 2 || keyword.length > 120) return apiError("Provide a keyword between 2 and 120 characters.", 400);
    const nvdUrl = new URL(NVD_API);
    nvdUrl.searchParams.set("keywordSearch", keyword);
    nvdUrl.searchParams.set("resultsPerPage", String(limit));
    const upstream = await fetch(nvdUrl, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(12000),
      cf: { cacheTtl: API_CACHE_SECONDS, cacheEverything: true },
    } as RequestInit);
    if (!upstream.ok) return apiError("NIST NVD is temporarily unavailable.", 502, { upstreamStatus: upstream.status });
    const payload = await upstream.json() as any;
    return apiJson({
      data: (payload.vulnerabilities ?? []).map((row: any) => {
        const cve = row.cve ?? {};
        const description = (cve.descriptions ?? []).find((item: any) => item.lang === "en")?.value ?? "";
        const metric = cve.metrics?.cvssMetricV40?.[0]?.cvssData ?? cve.metrics?.cvssMetricV31?.[0]?.cvssData ?? cve.metrics?.cvssMetricV30?.[0]?.cvssData;
        return {
          id: cve.id,
          published: cve.published,
          lastModified: cve.lastModified,
          description,
          cvss: metric ? { version: metric.version, score: metric.baseScore, severity: metric.baseSeverity } : null,
          url: `https://nvd.nist.gov/vuln/detail/${encodeURIComponent(cve.id ?? "")}`,
        };
      }),
      meta: { totalResults: payload.totalResults ?? 0, limit, source: "NIST NVD", apiVersion: API_VERSION },
    });
  }

  if (path === "/api/v1/kev") {
    const cveId = (url.searchParams.get("cve_id") ?? "").trim().toUpperCase();
    const vendor = (url.searchParams.get("vendor") ?? "").trim().toLowerCase();
    const limit = Math.min(100, Math.max(1, Number(url.searchParams.get("limit")) || 20));
    if (cveId && !validCveId(cveId)) return apiError("Invalid CVE ID.", 400);
    if (vendor.length > 80) return apiError("Vendor filter is too long.", 400);
    const upstream = await fetch(CISA_KEV, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(12000),
      cf: { cacheTtl: API_CACHE_SECONDS, cacheEverything: true },
    } as RequestInit);
    if (!upstream.ok) return apiError("CISA KEV is temporarily unavailable.", 502, { upstreamStatus: upstream.status });
    const catalog = await upstream.json() as any;
    let rows = Array.isArray(catalog.vulnerabilities) ? catalog.vulnerabilities : [];
    if (cveId) rows = rows.filter((row: any) => String(row.cveID).toUpperCase() === cveId);
    if (vendor) rows = rows.filter((row: any) => String(row.vendorProject ?? "").toLowerCase().includes(vendor));
    const totalMatches = rows.length;
    return apiJson({
      data: rows.slice(0, limit).map((row: any) => ({
        cveID: row.cveID,
        vendorProject: row.vendorProject,
        product: row.product,
        vulnerabilityName: row.vulnerabilityName,
        dateAdded: row.dateAdded,
        dueDate: row.dueDate,
        knownRansomwareCampaignUse: row.knownRansomwareCampaignUse,
        requiredAction: row.requiredAction,
        notes: row.notes,
      })),
      meta: { totalMatches, returned: Math.min(totalMatches, limit), limit, catalogVersion: catalog.catalogVersion, dateReleased: catalog.dateReleased, source: "CISA KEV", apiVersion: API_VERSION },
    });
  }

  return apiError("API endpoint not found. See /api/v1/health for available endpoints.", 404);
}

function createServer(env: Env) {
  const server = new McpServer({
    name: "Mohammed Al-Mousawi Cyber Intelligence",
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


export class DailyRateLimiter {
  private state: DurableObjectState;
  constructor(state: DurableObjectState) { this.state = state; }
  async fetch(request: Request): Promise<Response> {
    if (request.method !== "POST") return new Response("Method not allowed", { status: 405 });
    const today = new Date().toISOString().slice(0, 10);
    const key = "count:" + today;
    const current = Number(await this.state.storage.get<number>(key) || 0);
    if (current >= 50) return Response.json({ allowed: false, remaining: 0 });
    const next = current + 1;
    await this.state.storage.put(key, next);
    return Response.json({ allowed: true, remaining: 50 - next });
  }
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext) {
    const url = new URL(request.url);
    if (url.pathname === "/api" || url.pathname.startsWith("/api/")) {
      return handlePublicApi(request, env);
    }
    const origin = request.headers.get("Origin");
    if (origin && origin !== SITE_ORIGIN) {
      return new Response("Forbidden origin", { status: 403 });
    }
    const handler = createMcpHandler(() => createServer(env), { route: "/mcp" });
    return handler(request, env, ctx);
  },
};
