# Mohammed Al-Mousawi Cyber Intelligence

**A free, public, open-source cyber threat intelligence dashboard.**  
**منصة استخبارات سيبرانية مجانية ومفتوحة المصدر ومتاحة للجميع.**

Live site: https://moh07tt.github.io/a/  
Repository: https://github.com/Moh07tt/a

## Project goals | أهداف المشروع

- Publish accessible public cyber threat intelligence for visitors worldwide.
- Provide an Arabic and English interface.
- Surface authoritative vulnerability and security-advisory information with clear source attribution.
- Highlight Iraqi public cybersecurity resources without presenting unverified claims as confirmed incidents.
- Keep the project static-hosting friendly and free to access.

## Current capabilities | الميزات الحالية

- Responsive dashboard with Arabic/English language switching.
- CISA Known Exploited Vulnerabilities (KEV) catalog ingestion.\n- Priority scoring is a transparent heuristic based on KEV matches, CVSS text when present, infrastructure wording, ransomware signals, and recency; it is not a probability of compromise.
- Search, vendor filtering, ransomware-use indicator filtering, and CVE detail panel.
- NVD CVE detail lookup when the public NVD service is available.
- Global Threat Intelligence: scheduled CISA cybersecurity-advisory snapshots with publisher links and publication dates.\n- CVE Intelligence: CISA KEV catalog search plus NVD technical details and CVSS enrichment on demand.\n- Iraq Cyber Watch: curated official Iraqi public-safety and cybersecurity resources, clearly separated from unverified incident claims.\n- Public source directory and methodology/scope notes.\n- Threat Priority Engine: transparent heuristic scoring, reason labels, and priority sorting.\n- Advanced advisory search and filters for infrastructure, KEV matches, ransomware signals, and critical priority.\n- Country-level source coverage map (not incident or victim locations).\n- Browser notifications for new high-priority advisories while the site remains open and permission is enabled.\n- Printable bilingual intelligence reports that can be saved as PDF from the browser print dialog.
- Passive IOC lookup lab for IP addresses, domains and URLs using external reputation services; local browser-only watchlist (no account or backend required).\n- Iraq Cyber Watch curated official resources; Iraqi feeds are linked, not automatically ingested in this version.
- GitHub Pages deployment from the `main` branch root.

## Automated public data mirror | تحديث البيانات تلقائياً

GitHub Actions refreshes `data/kev.json` from the public CISA KEV feed and `data/global-threats.json` from eight public RSS/Atom feeds every two hours. The global feed includes official advisories (CISA and UK NCSC) plus reporting from BleepingComputer, The Hacker News, The Record, Krebs on Security, Dark Reading and Help Net Security. News reports are retained even when they are not independently verified; the UI labels them as reported/unverified and distinguishes them from official advisories. Source class describes publisher type, not proof that an incident occurred. Feed health is recorded per source, and future-dated entries are excluded. The dashboard reads same-origin snapshots from GitHub Pages. Browser alerts poll the published snapshot while the site remains open; they are not background push notifications. The map shows country-level source coverage only, not attack origins or victims.

The workflow uses only GitHub-hosted workflow execution and public data. GitHub Actions usage is subject to the account's current plan limits and GitHub policies.

## Run locally | التشغيل المحلي

This is a static website. From the repository directory:

```bash
python3 -m http.server 8080
```

Open http://localhost:8080.

## Deployment | النشر

The public site is hosted with GitHub Pages from `main` and `/(root)`. Keep `index.html` at the repository root. Changes committed to the published branch are deployed by GitHub Pages.

## Data sources | مصادر البيانات

- CISA Known Exploited Vulnerabilities: https://www.cisa.gov/known-exploited-vulnerabilities-catalog
- NIST National Vulnerability Database: https://nvd.nist.gov/
- MITRE ATT&CK: https://attack.mitre.org/
- Iraqi National Cybersecurity Center: https://ncc.gov.iq/\n- BleepingComputer: https://www.bleepingcomputer.com/feed/\n- The Hacker News: https://feeds.feedburner.com/TheHackersNews\n- The Record: https://therecord.media/feed\n- Krebs on Security: https://krebsonsecurity.com/feed/\n- Dark Reading: https://www.darkreading.com/rss.xml\n- UK NCSC: https://www.ncsc.gov.uk/api/1/services/v1/all-rss-feed.xml\n- Help Net Security: https://www.helpnetsecurity.com/feed/

Each source retains ownership of its own data and content. Review source-specific terms before reusing or redistributing upstream material.

## Scope and responsible use | النطاق والاستخدام المسؤول

This project presents public, defensive cyber intelligence. It is not an intrusion-detection system, does not confirm that a specific organization has been compromised, and does not scan or exploit third-party systems. A public advisory or threat indicator must not be treated as proof of a local incident without independent verification.

Never place API keys, passwords, tokens, or other secrets in browser-delivered files or this public repository.

## Contributing | المساهمة

Issues, corrections, documentation improvements, and pull requests are welcome. Please include the original source and publication date when proposing intelligence content. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License | الرخصة

The original source code in this repository is released under the MIT License. See [LICENSE](LICENSE). Third-party data, trademarks, images, and other upstream materials remain subject to their respective owners' terms.


## Iraq official advisory snapshot | موجز الإشعارات العراقية

A GitHub Actions workflow checks the official NCC Iraq advisories page every six hours and publishes `data/iraq-watch.json`. The collector records public advisory titles and their linked official PDFs when the source page exposes them. Priority labels in the dashboard are title-keyword triage indicators, not official severity ratings. If the source page cannot be fetched, the workflow preserves the last-known snapshot. These records are published advisories, not proof of an incident or compromise inside Iraq.


## Passive IOC lookup | فحص مؤشرات التهديد

The IOC Lab validates common public IPv4 addresses, domains and HTTP(S) URLs locally, then opens third-party reputation pages such as VirusTotal, AbuseIPDB, urlscan.io and Google Safe Browsing. It does not scan targets or submit lookups through this project's server. A small watchlist is stored in the visitor's browser `localStorage`; it is not synced between devices and is not an account system. Do not enter private URLs, authentication tokens or personal data.


## Overview live intelligence | موجز الصفحة الرئيسية

The overview includes three compact panels: the five highest-scored CISA advisories using the dashboard's heuristic triage score; five recent entries from CISA's Known Exploited Vulnerabilities catalog (prioritizing records marked as associated with ransomware); and five most recent entries from the Iraqi NCC public-advisory snapshot. The KEV list is described as exploited vulnerabilities, not necessarily CVSS-critical. Each panel links to the full relevant section or original public source. The panels update when their corresponding feeds load.


## Threat analysis, remediation and saved intelligence | تحليل التهديدات والحفظ

CVE detail views include general remediation guidance derived from NVD severity, description and weakness terms. Guidance directs operators to vendor advisories for exact affected/fixed versions and does not invent patch versions. Visitors can save CISA advisories and CVE identifiers to a browser-local watchlist (up to 100 entries), remove saved items, and view the list on the overview page. Saved items are per browser/device and are not synced to an account.


## Analyst workspace | مساحة عمل المحلل

The overview includes a browser-local analyst workspace showing saved CVE/threat counts and last successful load times for CISA KEV, CISA advisories, and the NCC Iraq snapshot. A refresh control reloads the public feeds. Status and timestamps are local browser observations and do not guarantee that an upstream publisher has issued new content. This is a static public site and does not provide authenticated accounts or cross-device synchronization; secure accounts require a separate backend and privacy/security configuration.


## Global access, localization and accessibility | الوصول العالمي وإمكانية الاستخدام

The public dashboard supports Arabic and English. On a first visit it follows the browser's preferred language when Arabic is requested, and otherwise uses English. Visitors can switch languages; the selected preference is saved locally and represented in the URL with `?lang=ar` or `?lang=en`. Date and number formatting follow the matching browser locale when available.

The interface includes skip navigation, keyboard-operable tabs, visible focus, responsive layouts and reduced-motion support. These are ongoing accessibility improvements, not a claim of independently audited WCAG conformance. See [Accessibility](https://moh07tt.github.io/a/accessibility.html) and [Privacy](https://moh07tt.github.io/a/privacy.html). The public site remains static and free to access; it does not require an account.

Search engines can discover the main page and public policy pages through `robots.txt` and `sitemap.xml`. The supported interface languages are currently Arabic and English; English is the fallback for other browser languages.


## Public developer API | واجهة API العامة

Bilingual developer documentation and an interactive API playground are published at `https://mohammed-al-safi-cyber-intelligence.pages.dev/api.html` (after the Pages deployment completes). The page includes endpoint descriptions, JavaScript/Python/PHP examples, and a live request tester.

The separate Cloudflare Worker includes a public, read-only REST API v1 for NIST NVD CVE lookups and the CISA KEV catalog. Public API documentation, endpoint examples, response format, and deployment instructions are in [mcp-server/README.md](mcp-server/README.md#public-rest-api-v1). The API is served from the Worker host and is separate from the static Pages website.

## Remote MCP server | خادم MCP

A separate Cloudflare Worker project is available in `mcp-server/`. It exposes read-only defensive-intelligence tools over Streamable HTTP:

- `search_cve` — search the public NIST NVD.
- `get_cisa_kev` — query CISA's Known Exploited Vulnerabilities catalog.
- `list_external_mcp_servers` and `call_external_mcp_tool` — connect through an operator-configured allowlist to approved external MCP servers. The external bridge stays disabled until its Cloudflare Worker secrets are configured.

The MCP Worker is deployed separately from the static Cloudflare Pages dashboard. Follow [the MCP server deployment and security guide](mcp-server/README.md). Never commit API keys, bearer tokens, or external MCP credentials.
