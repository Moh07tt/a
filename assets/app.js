let showRecentOnly=false;
const KEV_URLS = [
  { label: "GitHub Pages local snapshot", url: "./data/kev.json" },
  { label: "jsDelivr CISA mirror", url: "https://cdn.jsdelivr.net/gh/CISAGov/kev-data@develop/known_exploited_vulnerabilities.json" },
  { label: "GitHub CISA mirror", url: "https://raw.githubusercontent.com/CISAGov/kev-data/develop/known_exploited_vulnerabilities.json" },
  { label: "CISA official feed", url: "https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json" }
];
const $ = (id) => document.getElementById(id);
let kevItems = [];
function detectInitialLanguage(){
  const requested=new URLSearchParams(window.location.search).get("lang");
  if(requested==="ar"||requested==="en")return requested;
  const saved=localStorage.getItem("kgt-lang");
  if(saved==="ar"||saved==="en")return saved;
  const preferences=(Array.isArray(navigator.languages)&&navigator.languages.length)?navigator.languages:[navigator.language||"en"];
  return preferences.some(value=>/^ar(?:-|$)/i.test(value))?"ar":"en";
}
let lang=detectInitialLanguage();
function getDisplayLocale(){
  const preferences=(Array.isArray(navigator.languages)&&navigator.languages.length)?navigator.languages:[navigator.language||""];
  const match=preferences.find(value=>new RegExp("^"+lang+"(?:-|$)","i").test(value));
  return match|| (lang==="ar"?"ar":"en-GB");
}
function formatNumber(value){return new Intl.NumberFormat(getDisplayLocale()).format(value);}

const translations = {
  en: {
    workspace:"WORKSPACE", overview:"Overview", vulnerabilities:"Vulnerabilities", alerts:"Security alerts", sources:"Intelligence sources", iraqWatch:"Iraq Cyber Watch", methodology:"Methodology",
    skipToContent:"Skip to main content", mainNavigation:"Main navigation", sectionNavigation:"Dashboard sections", metaDescription:"Free public cyber threat intelligence dashboard with Arabic and English support.", privacyLink:"Privacy", accessibilityLink:"Accessibility",
    systemOperational:"System operational", publicFeeds:"Public data feeds", liveMonitoring:"LIVE MONITORING", globalThreatMonitor:"GLOBAL THREAT MONITOR",
    dashboardTitle:"Cyber threat intelligence,<br>in one place.", dashboardSubtitle:"Monitor exploited vulnerabilities and security advisories from trusted public sources.",
    publicIntel:"PUBLIC INTELLIGENCE", waitingForData:"Waiting for data…", threatSnapshot:"THREAT SNAPSHOT", securityOverview:"Security overview", refreshData:"Refresh data",
    knownExploited:"Known exploited CVEs", cisaCatalog:"CISA KEV catalog", recentAdditions:"Recent additions", last30Days:"Added in the last 30 days",
    criticalItems:"Ransomware-linked CVEs", fromLoadedCves:"Flagged in CISA KEV records", dataSources:"Linked sources", publicSources:"Sources listed in this dashboard",
    exposureWatch:"EXPOSURE WATCH", exploitedVulnerabilities:"Known exploited vulnerabilities", exploitedDescription:"Vulnerabilities listed by CISA as exploited in the wild.",
    openCisa:"Open CISA ↗", searchPlaceholder:"Search CVE, vendor or product…", allVendors:"All vendors", cveId:"CVE ID", vendorProduct:"VENDOR / PRODUCT",
    vulnerabilityName:"VULNERABILITY", dateAdded:"DATE ADDED", dueDate:"DUE DATE", loadingIntel:"Loading intelligence feed…", cisaFootnote:"Source: CISA Known Exploited Vulnerabilities catalog.",
    priorityFeed:"PRIORITY FEED", securityAlerts:"Security alerts", verifiedSource:"Verified source", cisaAlertTitle:"CISA exploited vulnerability catalog",
    cisaAlertDesc:"Prioritize remediation for vulnerabilities known to be exploited.", nvdAlertTitle:"NVD vulnerability intelligence",
    nvdAlertDesc:"Use CVSS and CVE records to assess technical severity.", scopeNotice:"Scope note",
    scopeText:"This starter dashboard displays public vulnerability intelligence. It does not identify live victims, verify active intrusions, or execute scans.",
    intelNetwork:"INTELLIGENCE NETWORK", sourceHealth:"Source health", openData:"Open data", exploitedCatalog:"Known exploited vulnerabilities",
    connecting:"Connecting", planned:"Planned", vulnerabilityDatabase:"National Vulnerability Database", adversaryTactics:"Adversary tactics and techniques",
    threatIndicators:"Open threat indicators", openSource:"Open source ↗", apiKeyRequired:"API key required", sourceNote:"NVD and MITRE are linked as public references. Automated AlienVault OTX ingestion requires a server-side API key; no secret is stored in this public website.",
    iraqIntel:"IRAQ CYBER INTELLIGENCE", iraqWatchTitle:"Iraq Cyber Watch", iraqWatchDesc:"Official Iraqi cybersecurity notices and public digital-safety resources.", nationalSources:"National sources", nccName:"National Cybersecurity Center of Iraq", nccDesc:"Official national cybersecurity information and advisories", nccAdvisories:"Iraqi security advisories", nccAdvisoriesDesc:"Published alerts, reports and technical guidance", amanName:"AMAN – Digital Protection", amanDesc:"Iraqi public digital-protection platform", visit:"Visit ↗", read:"Read ↗", iraqScopeTitle:"Coverage note", iraqScopeText:"This section links to official Iraqi resources. It does not yet aggregate or independently verify incidents inside Iraq.", transparency:"TRANSPARENCY", methodologyTitle:"Sources & methodology", methodologyDesc:"How this public intelligence dashboard handles information.", connectedData:"Connected data", connectedDataDesc:"CISA KEV is retrieved from its public JSON feed when the page loads. The dashboard shows the source status and refresh time.", externalReferences:"External references", externalReferencesDesc:"NVD, MITRE ATT&CK and Iraqi resources currently open their publishers websites; they are not imported into this dashboard.", editorialRule:"Editorial rule", editorialRuleDesc:"A public advisory is not proof of a local incident. Every future report should include its publisher, publication date and original link.", footerDisclaimer:"Independent project · Data belongs to its respective publishers.", failed:"Both KEV data sources are unavailable — retry later.", loaded:"CISA KEV feed updated", cveDetailEyebrow:"VULNERABILITY INTELLIGENCE", cveLoading:"Loading CVE details from NVD…", cveUnavailable:"NVD details are temporarily unavailable. Open the original CVE record instead.", description:"Description", severity:"Severity", cvssScore:"CVSS score", published:"Published", lastModified:"Last modified", weaknesses:"Weaknesses", references:"References", affectedProducts:"Affected configurations", noDescription:"No description supplied by NVD.", notScored:"Not scored by NVD", noReferences:"No references supplied.", openNvd:"Open NVD record ↗", openCve:"Open CVE.org ↗", close:"Close",
    noResults:"No matching records.", records:"records", cisaConnected:"Connected", cisaFailed:"Unavailable", allCampaigns:"All campaign indicators", ransomwareYes:"Ransomware: Known", ransomwareNo:"Ransomware: Not reported", ransomwareUse:"RANSOMWARE USE", requiredAction:"REQUIRED ACTION", ransomwareKnown:"Known", ransomwareUnknown:"Not reported", actionUnavailable:"No action specified"
  },
  ar: {
    workspace:"مساحة العمل", overview:"نظرة عامة", vulnerabilities:"الثغرات", alerts:"التنبيهات الأمنية", sources:"مصادر الاستخبارات", iraqWatch:"مراقبة العراق السيبرانية", methodology:"المنهجية والمصادر",
    skipToContent:"انتقل إلى المحتوى الرئيسي", mainNavigation:"التنقل الرئيسي", sectionNavigation:"أقسام لوحة المعلومات", metaDescription:"منصة استخبارات سيبرانية عامة ومجانية تدعم العربية والإنجليزية.", privacyLink:"الخصوصية", accessibilityLink:"إمكانية الوصول",
    systemOperational:"النظام يعمل", publicFeeds:"مصادر بيانات عامة", liveMonitoring:"مراقبة مباشرة", globalThreatMonitor:"مراقبة التهديدات العالمية",
    dashboardTitle:"استخبارات التهديدات<br>السيبرانية في مكان واحد.", dashboardSubtitle:"تابع الثغرات المستغلة والتحذيرات الأمنية من مصادر عامة موثوقة.",
    publicIntel:"استخبارات مفتوحة", waitingForData:"بانتظار البيانات…", threatSnapshot:"ملخص التهديدات", securityOverview:"نظرة أمنية عامة", refreshData:"تحديث البيانات",
    knownExploited:"ثغرات مستغلة معروفة", cisaCatalog:"كتالوج CISA KEV", recentAdditions:"إضافات حديثة", last30Days:"أضيفت خلال آخر 30 يوماً",
    criticalItems:"ثغرات مرتبطة بالفدية", fromLoadedCves:"وفق مؤشر CISA KEV", dataSources:"المصادر المضافة", publicSources:"مصادر مدرجة في لوحة التحكم",
    exposureWatch:"مراقبة التعرض", exploitedVulnerabilities:"الثغرات المستغلة المعروفة", exploitedDescription:"ثغرات أدرجتها CISA باعتبارها مستغلة فعلياً.",
    openCisa:"فتح CISA ↗", searchPlaceholder:"ابحث عن CVE أو شركة أو منتج…", allVendors:"كل الشركات", cveId:"معرّف CVE", vendorProduct:"الشركة / المنتج",
    vulnerabilityName:"الثغرة", dateAdded:"تاريخ الإضافة", dueDate:"الموعد النهائي", loadingIntel:"جارٍ تحميل موجز الاستخبارات…", cisaFootnote:"المصدر: كتالوج الثغرات المستغلة المعروف لدى CISA.",
    priorityFeed:"موجز الأولوية", securityAlerts:"تنبيهات أمنية", verifiedSource:"مصدر موثوق", cisaAlertTitle:"كتالوج CISA للثغرات المستغلة",
    cisaAlertDesc:"أعطِ أولوية لمعالجة الثغرات المعروفة باستغلالها.", nvdAlertTitle:"استخبارات الثغرات من NVD",
    nvdAlertDesc:"استخدم سجلات CVE ودرجات CVSS لتقييم الخطورة التقنية.", scopeNotice:"نطاق المنصة",
    scopeText:"تعرض هذه النسخة معلومات عامة عن الثغرات. لا تحدد ضحايا مباشرين، ولا تؤكد الاختراقات النشطة، ولا تنفذ عمليات فحص.",
    intelNetwork:"شبكة الاستخبارات", sourceHealth:"حالة المصادر", openData:"بيانات مفتوحة", exploitedCatalog:"الثغرات المستغلة المعروفة",
    connecting:"جارٍ الاتصال", planned:"مخطط لاحقاً", vulnerabilityDatabase:"قاعدة بيانات الثغرات الوطنية", adversaryTactics:"تكتيكات وتقنيات الخصوم",
    threatIndicators:"مؤشرات تهديد مفتوحة", openSource:"فتح المصدر ↗", apiKeyRequired:"يتطلب مفتاح API", sourceNote:"تم ربط NVD وMITRE كمراجع عامة. يتطلب جلب بيانات AlienVault OTX تلقائياً مفتاح API محفوظاً في الخادم؛ لا نضع أي مفتاح سري في موقع عام.",
    iraqIntel:"استخبارات العراق السيبرانية", iraqWatchTitle:"مراقبة العراق السيبرانية", iraqWatchDesc:"الإشعارات العراقية الرسمية ومصادر السلامة الرقمية العامة.", nationalSources:"مصادر وطنية", nccName:"المركز الوطني للأمن السيبراني في العراق", nccDesc:"المعلومات والإشعارات الوطنية الرسمية للأمن السيبراني", nccAdvisories:"الإشعارات الأمنية العراقية", nccAdvisoriesDesc:"تنبيهات وتقارير وإرشادات تقنية منشورة", amanName:"أمان – الحماية الرقمية", amanDesc:"منصة عراقية عامة للحماية الرقمية", visit:"زيارة ↗", read:"قراءة ↗", iraqScopeTitle:"ملاحظة حول التغطية", iraqScopeText:"يربط هذا القسم بالمصادر العراقية الرسمية. لا يجمع أو يتحقق بشكل مستقل من الحوادث داخل العراق حتى الآن.", transparency:"الشفافية", methodologyTitle:"المصادر ومنهجية العمل", methodologyDesc:"كيف تتعامل لوحة الاستخبارات العامة مع المعلومات.", connectedData:"البيانات المتصلة", connectedDataDesc:"يتم جلب CISA KEV من موجز JSON العام عند تحميل الصفحة، وتعرض اللوحة حالة المصدر ووقت التحديث.", externalReferences:"المراجع الخارجية", externalReferencesDesc:"تفتح روابط NVD وMITRE ATT&CK والمصادر العراقية مواقعها الأصلية حالياً، ولا تُستورد بياناتها إلى هذه اللوحة.", editorialRule:"القاعدة التحريرية", editorialRuleDesc:"الإشعار العام لا يثبت وقوع حادث محلي. يجب أن يتضمن كل تقرير مستقبلي الجهة الناشرة وتاريخ النشر والرابط الأصلي.", footerDisclaimer:"مشروع مستقل · البيانات ملك للجهات الناشرة.", failed:"تعذر الوصول إلى مصدري بيانات KEV — أعد المحاولة لاحقاً.", loaded:"تم تحديث بيانات CISA KEV", cveDetailEyebrow:"استخبارات الثغرات", cveLoading:"جارٍ تحميل تفاصيل الثغرة من NVD…", cveUnavailable:"تعذر جلب تفاصيل NVD مؤقتاً. يمكنك فتح سجل CVE الأصلي.", description:"الوصف", severity:"درجة الخطورة", cvssScore:"درجة CVSS", published:"تاريخ النشر", lastModified:"آخر تحديث", weaknesses:"أنواع الضعف", references:"المراجع", affectedProducts:"الأنظمة/المنتجات المتأثرة", noDescription:"لا يتوفر وصف من NVD.", notScored:"لم تُقيّم NVD الخطورة", noReferences:"لا توجد مراجع منشورة.", openNvd:"فتح سجل NVD ↗", openCve:"فتح CVE.org ↗", close:"إغلاق",
    noResults:"لا توجد نتائج مطابقة.", records:"سجلات", cisaConnected:"متصل", cisaFailed:"غير متاح", allCampaigns:"كل مؤشرات الحملات", ransomwareYes:"استخدام الفدية: معروف", ransomwareNo:"لم يُذكر استخدام الفدية", ransomwareUse:"استخدام برمجيات الفدية", requiredAction:"الإجراء المطلوب", ransomwareKnown:"مذكور", ransomwareUnknown:"غير مذكور", actionUnavailable:"لم يحدد إجراء"
  }
};
Object.assign(translations.en,{criticalAlertTitle:"New critical vulnerability detected",criticalAlertBody:"A newly added CISA KEV record has a critical CVSS score.",newCritical:"NEW · CRITICAL",livePriorityEyebrow:"LIVE THREAT UPDATES",livePriorityTitle:"Latest exploited vulnerabilities",livePriorityDescription:"Latest CISA KEV additions with CVSS enrichment from NIST NVD when available.",liveFeed:"Live feed",catalogUpdated:"Catalog updated",checkedAt:"Checked",dataSourcesLabel:"Sources",cvssPending:"CVSS not available",kevListed:"Listed in CISA KEV",viewDetails:"View details",noPriorityItems:"No recent records available.",critical:"Critical",high:"High",medium:"Medium",low:"Low",unknownSeverity:"Not scored"});
Object.assign(translations.en,{
  heroToolsButton:"🛡 Open Security Tools",
  socialMedia:"Social media",siteVisitors:"SITE VISITORS",visitorCounterDescription:"Total visits to this platform",
  visitorLoading:"Loading visitor count…",visitorError:"Visitor count is temporarily unavailable — open statistics",
  visitorTotal:"Total visits",visitorUpdated:"Updated via GoatCounter",
  developerApi:"Developer API",github:"GitHub",instagram:"Instagram",facebook:"Facebook",telegram:"Telegram",
  footerCopyright:"© 2026 Mohammed Al-Mousawi · Cyber Intelligence"
});
Object.assign(translations.ar,{criticalAlertTitle:"اكتشاف ثغرة حرجة جديدة",criticalAlertBody:"سُجلت ثغرة جديدة في كتالوج CISA KEV وحصلت على تقييم خطورة حرج من NIST NVD.",newCritical:"جديد · حرج",livePriorityEyebrow:"تحديثات التهديدات المباشرة",livePriorityTitle:"أحدث الثغرات المستغلة",livePriorityDescription:"أحدث إضافات CISA KEV مع بيانات CVSS من NIST NVD عند توفرها.",liveFeed:"تغذية مباشرة",catalogUpdated:"آخر تحديث للكتالوج",checkedAt:"وقت الفحص",dataSourcesLabel:"المصادر",cvssPending:"درجة CVSS غير متاحة",kevListed:"مدرجة في CISA KEV",viewDetails:"عرض التفاصيل",noPriorityItems:"لا تتوفر سجلات حديثة حالياً.",critical:"حرج",high:"مرتفع",medium:"متوسط",low:"منخفض",unknownSeverity:"غير مصنّف"});
Object.assign(translations.ar,{
  heroToolsButton:"🛡 ابدأ بأدوات الفحص الأمني",
  socialMedia:"وسائل التواصل الاجتماعي",siteVisitors:"زوار المنصة",visitorCounterDescription:"إجمالي الزيارات إلى هذه المنصة",
  visitorLoading:"جارٍ تحميل عدد الزيارات…",visitorError:"عدد الزيارات غير متاح مؤقتاً — افتح لوحة الإحصائيات",
  visitorTotal:"إجمالي الزيارات",visitorUpdated:"محدّث عبر GoatCounter",
  developerApi:"واجهة المطورين",github:"GitHub",instagram:"Instagram",facebook:"Facebook",telegram:"Telegram",
  footerCopyright:"© 2026 محمد الموسوي · الاستخبارات السيبرانية"
});
translations.en.threatType="Threat type";translations.ar.threatType="نوع التهديد";
translations.en.severitySignal="Severity signal";translations.ar.severitySignal="مؤشر الخطورة";
translations.en.infrastructure="Critical infrastructure";translations.ar.infrastructure="بنية تحتية حيوية";
translations.en.relatedCves="Related CVEs";translations.ar.relatedCves="الثغرات المرتبطة";
translations.en.knownExploited="Known exploited (KEV)";translations.ar.knownExploited="استغلال معروف (KEV)";
translations.en.ransomwareSignal="Ransomware indicator";translations.ar.ransomwareSignal="مؤشر برمجيات فدية";
translations.en.noScore="Not stated in advisory";translations.ar.noScore="غير محدد في التحذير";
translations.en.sevCritical="Critical";translations.ar.sevCritical="حرج";
translations.en.sevHigh="High";translations.ar.sevHigh="عالٍ";
translations.en.sevMedium="Medium";translations.ar.sevMedium="متوسط";
translations.en.sevLow="Low";translations.ar.sevLow="منخفض";
translations.en.catRce="Remote code execution";translations.ar.catRce="تنفيذ أوامر عن بُعد";
translations.en.catAuth="Authentication / access control";translations.ar.catAuth="مصادقة / التحكم بالوصول";
translations.en.catInjection="Injection";translations.ar.catInjection="حقن";
translations.en.catTraversal="Path traversal";translations.ar.catTraversal="اجتياز المسارات";
translations.en.catDos="Denial of service";translations.ar.catDos="حجب الخدمة";
translations.en.catInfo="Information disclosure";translations.ar.catInfo="كشف معلومات";
translations.en.catMemory="Memory corruption";translations.ar.catMemory="فساد الذاكرة";
translations.en.catIcs="Industrial / OT security";translations.ar.catIcs="أمن صناعي / تقنيات تشغيلية";
translations.en.catGeneral="General vulnerability advisory";translations.ar.catGeneral="تحذير ثغرة عام";
translations.en.infrastructureFlag="Infrastructure exposure signal";translations.ar.infrastructureFlag="مؤشر ارتباط بالبنية التحتية";
translations.en.classificationNote="Automatic rule-based indicators from advisory text and CISA KEV matches. They are triage hints, not a verified incident or a substitute for vendor guidance.";translations.ar.classificationNote="مؤشرات آلية أولية مستخرجة من نص التحذير ومطابقات CISA KEV. هي للمساعدة في الفرز وليست إثباتاً لحادث أو بديلاً عن إرشادات الشركة المصنّعة.";
translations.en.globalThreats="Global Threats";translations.ar.globalThreats="التهديدات العالمية";
translations.en.cveIntelligence="CVE Intelligence";translations.ar.cveIntelligence="استخبارات الثغرات";
translations.en.globalThreatEyebrow="GLOBAL THREAT INTELLIGENCE";translations.ar.globalThreatEyebrow="استخبارات التهديدات العالمية";
translations.en.globalThreatTitle="Global threat briefings";translations.ar.globalThreatTitle="موجز التهديدات العالمية";
translations.en.globalThreatDesc="Recent public advisories from trusted cybersecurity publishers.";translations.ar.globalThreatDesc="أحدث التحذيرات العامة من جهات موثوقة في الأمن السيبراني.";
translations.en.feedConnecting="Connecting";translations.ar.feedConnecting="جارٍ الاتصال";
translations.en.globalThreatSource="Sources: CISA, UK NCSC and established cybersecurity news publishers.";translations.ar.globalThreatSource="المصادر: CISA وUK NCSC وناشرون متخصصون في الأمن السيبراني.";
translations.en.reportedStatus="Reported · not independently verified";translations.ar.reportedStatus="تقرير منشور · لم نتحقق منه مستقلاً";
translations.en.officialStatus="Official advisory";translations.ar.officialStatus="تحذير رسمي";

translations.en.intelCautionTitle="Verification note";translations.ar.intelCautionTitle="ملاحظة التحقق";
translations.en.intelCautionText="News reports may be unconfirmed. Publisher reputation is not proof of an incident; verify primary sources before acting.";translations.ar.intelCautionText="قد تكون التقارير الإخبارية غير مؤكدة. سمعة الناشر لا تثبت وقوع الحادثة؛ تحقق من المصادر الأولية قبل اتخاذ أي إجراء.";
translations.en.cveIntelEyebrow="CVE INTELLIGENCE";translations.ar.cveIntelEyebrow="استخبارات الثغرات";
translations.en.cveIntelTitle="Vulnerability intelligence";translations.ar.cveIntelTitle="استخبارات الثغرات الأمنية";
translations.en.cveIntelDesc="Search the CISA exploited-vulnerability catalog and open technical records.";translations.ar.cveIntelDesc="ابحث في كتالوج CISA للثغرات المستغلة وافتح السجلات التقنية.";
translations.en.publicCatalog="Public catalog";translations.ar.publicCatalog="كتالوج عام";
translations.en.cveQuickPlaceholder="Enter a CVE ID, e.g. CVE-2024-3400";translations.ar.cveQuickPlaceholder="أدخل معرّف الثغرة، مثال CVE-2024-3400";
translations.en.lookupCve="Look up CVE";translations.ar.lookupCve="بحث عن الثغرة";
translations.en.kevCatalogCount="KEV records loaded";translations.ar.kevCatalogCount="سجلات KEV المحمّلة";
translations.en.nvdEnrichment="Technical enrichment";translations.ar.nvdEnrichment="التفاصيل التقنية";
translations.en.nvdEnrichmentText="NVD CVSS scores, descriptions and references load when a CVE record is opened.";translations.ar.nvdEnrichmentText="تُحمّل درجات CVSS والأوصاف والمراجع من NVD عند فتح سجل الثغرة.";
translations.en.browseKev="Browse exploited vulnerabilities";translations.ar.browseKev="استعراض الثغرات المستغلة";
translations.en.cveIntelNote="CISA KEV indicates known exploitation; severity scoring is a separate assessment and may not be available for every record.";translations.ar.cveIntelNote="إدراج الثغرة في CISA KEV يعني وجود استغلال معروف؛ أما درجة الخطورة فتقييم منفصل وقد لا تتوفر لكل السجلات.";

translations.en.securityTools="Security tools";translations.ar.securityTools="أدوات الفحص الأمني";
translations.en.securityEmailTitle="Email breach check";translations.ar.securityEmailTitle="فحص تسريبات البريد الإلكتروني";
translations.en.securityEmailDesc="Check whether this address appears in known public breach records. The address is sent to XposedOrNot.";translations.ar.securityEmailDesc="تحقق مما إذا كان هذا البريد ظهر في سجلات تسريب عامة معروفة. يُرسل العنوان إلى خدمة XposedOrNot.";
translations.en.securityPasswordTitle="Password exposure check";translations.ar.securityPasswordTitle="فحص ظهور كلمة المرور";
translations.en.securityPasswordDesc="SHA-1 is calculated in your browser. Only the first five hash characters are sent to Pwned Passwords.";translations.ar.securityPasswordDesc="تُحسب بصمة SHA-1 داخل المتصفح. يُرسل أول خمسة أحرف من البصمة فقط إلى Pwned Passwords.";
translations.en.securityUrlTitle="URL reputation lookup";translations.ar.securityUrlTitle="التحقق من سمعة الرابط";
translations.en.securityUrlDesc="Validate a URL and search trusted public reputation services. The target URL is not opened by this tool.";translations.ar.securityUrlDesc="تحقق من صيغة الرابط وابحث عنه في خدمات السمعة العامة. هذه الأداة لا تفتح الرابط المستهدف.";
translations.en.securityEmailPrivacy="Privacy: the email address is sent to XposedOrNot for lookup. Only check an address you are authorized to use. The free endpoint has shared rate limits.";translations.ar.securityEmailPrivacy="الخصوصية: يُرسل البريد إلى XposedOrNot للاستعلام. افحص فقط عنواناً لديك صلاحية استخدامه. توجد حدود طلبات مشتركة للخدمة المجانية.";
translations.en.securityPasswordPrivacy="Your password stays in this browser. Only a five-character SHA-1 prefix is sent; the remaining comparison happens locally.";translations.ar.securityPasswordPrivacy="تبقى كلمة المرور داخل متصفحك. يُرسل أول خمسة أحرف من بصمة SHA-1 فقط، وتتم المقارنة المتبقية محلياً.";
translations.en.securityUrlPrivacy="Only the URL format is checked here. Choose an external service below to search its reputation; no direct verdict is generated.";translations.ar.securityUrlPrivacy="يتم التحقق من صيغة الرابط فقط هنا. اختر خدمة خارجية للبحث عن سمعته؛ لا تصدر هذه الأداة حكماً مباشراً.";
translations.en.securityLimitNote="Results depend on third-party databases and may be incomplete. A clean result does not prove safety.";translations.ar.securityLimitNote="تعتمد النتائج على قواعد بيانات خارجية وقد تكون غير مكتملة. النتيجة النظيفة لا تثبت أن العنصر آمن.";
translations.en.checking="Checking…";translations.ar.checking="جارٍ الفحص…";
translations.en.checkEmail="Check email";translations.ar.checkEmail="فحص البريد";
translations.en.checkSafely="Check safely";translations.ar.checkSafely="فحص آمن";
translations.en.checkUrl="Check URL";translations.ar.checkUrl="تحقق من الرابط";
function setSecurityResult(id,title,message,kind="notice"){
 const el=$(id);if(!el)return;
 el.className=kind;el.replaceChildren();
 const b=document.createElement("b");b.textContent=title;
 const span=document.createElement("span");span.textContent=message;
 el.append(b,span);
}
async function checkEmailExposure(){
 const input=$("breachEmailInput"),btn=$("breachEmailBtn");
 const email=(input?.value||"").trim();
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){setSecurityResult("breachEmailResult","بريد غير صالح / Invalid email","أدخل عنوان بريد إلكتروني صحيحاً.");return;}
 btn.disabled=true;btn.textContent=t("checking");
 setSecurityResult("breachEmailResult","جارٍ الفحص / Checking","يتم الاستعلام من خدمة XposedOrNot العامة…");
 try{
  const response=await fetch("https://api.xposedornot.com/v1/check-email/"+encodeURIComponent(email),{headers:{Accept:"application/json"}});
  if(response.status===404){setSecurityResult("breachEmailResult","لم يُعثر على تسريب / No breach found","لم تُظهر قاعدة البيانات تسريبات معروفة لهذا البريد. هذا لا يضمن عدم وجود تسريب.");return;}
  if(response.status===429)throw new Error("تم بلوغ الحد المجاني للطلبات. حاول لاحقاً.");
  if(!response.ok)throw new Error("تعذر إكمال الفحص (HTTP "+response.status+").");
  const data=await response.json();
  const raw=data.breaches||data.Breaches||[];
  const names=[...new Set((Array.isArray(raw)?raw.flat(Infinity):[]).filter(x=>typeof x==="string"&&x.length<100))];
  if(names.length){
   const el=$("breachEmailResult");el.className="notice security-result-warning";el.replaceChildren();
   const b=document.createElement("b");b.textContent="عُثر على ظهور في تسريبات / Exposure found";
   const p=document.createElement("span");p.textContent="مصادر التسريب المعروفة: "+names.join("، ");
   const note=document.createElement("span");note.textContent="غيّر كلمة المرور المتأثرة فوراً، ولا تعِد استخدامها في مواقع أخرى، وفعّل المصادقة متعددة العوامل.";
   el.append(b,p,note);
  }else setSecurityResult("breachEmailResult","لم يُعثر على تسريب / No known breach","لم تُظهر قاعدة البيانات تسريبات معروفة لهذا البريد. النتيجة ليست ضماناً للأمان.");
 }catch(error){setSecurityResult("breachEmailResult","تعذر الفحص / Check unavailable",error.message||"تحقق من الاتصال وحاول لاحقاً.");}
 finally{btn.disabled=false;btn.textContent=t("checkEmail");}
}
async function checkPasswordExposure(){
 const input=$("breachPasswordInput"),btn=$("breachPasswordBtn"),password=input?.value||"";
 if(!password){setSecurityResult("breachPasswordResult","أدخل كلمة المرور / Enter password","اكتب كلمة المرور التي تريد التحقق منها.");return;}
 if(!window.crypto?.subtle){setSecurityResult("breachPasswordResult","المتصفح لا يدعم الفحص الآمن","جرّب متصفحاً حديثاً يدعم Web Crypto.");return;}
 btn.disabled=true;btn.textContent=t("checking");
 setSecurityResult("breachPasswordResult","جارٍ الفحص الآمن","تُحسب البصمة داخل المتصفح…");
 try{
  const bytes=new TextEncoder().encode(password);
  const digest=await crypto.subtle.digest("SHA-1",bytes);
  const hex=Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,"0")).join("").toUpperCase();
  const prefix=hex.slice(0,5),suffix=hex.slice(5);
  const response=await fetch("https://api.pwnedpasswords.com/range/"+prefix,{headers:{"Add-Padding":"true"}});
  if(!response.ok)throw new Error("تعذر الاتصال بخدمة Pwned Passwords.");
  const body=await response.text();
  let count=0;
  for(const line of body.split(/\r?\n/)){const [hash,n]=line.trim().split(":");if(hash===suffix){count=Number(n)||0;break;}}
  input.value="";
  if(count>0)setSecurityResult("breachPasswordResult","كلمة المرور ظهرت في تسريبات / Password exposed","عُثر على هذه البصمة "+count.toLocaleString()+" مرة. غيّر كلمة المرور فوراً ولا تستخدمها مجدداً.","notice security-result-warning");
  else setSecurityResult("breachPasswordResult","لم يُعثر عليها في قاعدة البيانات / No match","لم تُعثر البصمة في قاعدة بيانات Pwned Passwords الحالية. هذا لا يثبت أنها آمنة.");
 }catch(error){setSecurityResult("breachPasswordResult","تعذر الفحص / Check unavailable",error.message||"حاول لاحقاً.");}
 finally{input.value="";btn.disabled=false;btn.textContent=t("checkSafely");}
}
function checkUrlReputation(){
 const input=$("securityUrlInput"),value=(input?.value||"").trim();
 let url;
 try{url=new URL(value);if(!["http:","https:"].includes(url.protocol)||url.username||url.password)throw new Error();}
 catch{setSecurityResult("securityUrlResult","رابط غير صالح / Invalid URL","أدخل رابطاً كاملاً يبدأ بـ https:// أو http://، دون بيانات دخول.");return;}
 const clean=url.href;
 const links=[
  ["VirusTotal","https://www.virustotal.com/gui/home/url"],
  ["urlscan.io","https://urlscan.io/search/#"+encodeURIComponent(clean)],
  ["Google Safe Browsing","https://transparencyreport.google.com/safe-browsing/search?url="+encodeURIComponent(clean)]
 ];
 const el=$("securityUrlResult");el.className="notice";el.replaceChildren();
 const b=document.createElement("b");b.textContent="روابط فحص السمعة / Reputation sources";
 const span=document.createElement("span");span.textContent="تم التحقق من صيغة الرابط فقط. اختر خدمة لبحث السمعة؛ لم يُنفّذ فحص مباشر ولم نفتح الرابط نفسه.";
 const wrap=document.createElement("div");wrap.className="ioc-provider-links";
 for(const [name,href] of links){const a=document.createElement("a");a.href=href;a.target="_blank";a.rel="noopener noreferrer";a.textContent=name+" ↗";wrap.append(a);}
 el.append(b,span,wrap);
}
$("breachEmailBtn")?.addEventListener("click",checkEmailExposure);
$("breachEmailInput")?.addEventListener("keydown",e=>{if(e.key==="Enter")checkEmailExposure();});
$("breachPasswordBtn")?.addEventListener("click",checkPasswordExposure);
$("breachPasswordInput")?.addEventListener("keydown",e=>{if(e.key==="Enter")checkPasswordExposure();});
$("securityUrlBtn")?.addEventListener("click",checkUrlReputation);
$("securityUrlInput")?.addEventListener("keydown",e=>{if(e.key==="Enter")checkUrlReputation();});

function t(key){ return translations[lang][key] || key; }
function applyLanguage(){
  document.documentElement.lang=lang;
  document.documentElement.dir=lang==="ar"?"rtl":"ltr";
  document.title=lang==="ar"?"محمد الموسوي | الاستخبارات السيبرانية":"Mohammed Al-Mousawi | Cyber Intelligence";
  const description=$("siteDescription");if(description)description.content=t("metaDescription");
  const localeMeta=$("ogLocale");if(localeMeta)localeMeta.content=lang==="ar"?"ar_IQ":"en_GB";
  document.querySelectorAll("[data-i18n]").forEach(el=>{
    const key=el.dataset.i18n;
    if(translations[lang][key])el.innerHTML=translations[lang][key];
  });
  document.querySelectorAll("[data-i18n-placeholder]").forEach(el=>el.placeholder=t(el.dataset.i18nPlaceholder));
  document.querySelectorAll("[data-i18n-aria]").forEach(el=>el.setAttribute("aria-label",t(el.dataset.i18nAria)));
  $("langToggle").textContent=lang==="en"?"عربي":"English";
  $("langToggle").setAttribute("aria-label",lang==="en"?"Switch interface language to Arabic":"التبديل إلى واجهة اللغة الإنجليزية");
  renderTable();
  window.dispatchEvent(new Event("msa:language-change"));
}
function showToast(message){ const el=$("toast"); el.textContent=message; el.classList.add("show"); setTimeout(()=>el.classList.remove("show"),3000); }
function safeDate(s){ if(!s) return "—"; const d=new Date(s+"T00:00:00"); return isNaN(d)?"—":d.toLocaleDateString(getDisplayLocale(),{year:"numeric",month:"short",day:"numeric"}); }
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function renderTable(){
  const query=$("searchInput").value.trim().toLowerCase(), vendor=$("vendorFilter").value, ransomware=$("ransomwareFilter").value;
  const filtered=kevItems.filter(x=>{
     if(showRecentOnly){const added=new Date(String(x.dateAdded||"")+"T00:00:00");const cutoff=new Date();cutoff.setDate(cutoff.getDate()-30);if(isNaN(added)||added<cutoff)return false;}
    const hay=[x.cveID,x.vendorProject,x.product,x.vulnerabilityName].join(" ").toLowerCase();
    return (!query||hay.includes(query))&&(!vendor||x.vendorProject===vendor)&&(!ransomware||(ransomware==="Known"?x.knownRansomwareCampaignUse==="Known":x.knownRansomwareCampaignUse!=="Known"));
  }).slice(0,100);
  $("resultCount").textContent=`${filtered.length} ${t("records")}`;
  if(!filtered.length){$("kevTable").innerHTML=`<tr><td colspan="7" class="loading-cell">${t("noResults")}</td></tr>`;return;}
  const labels=[t("cveId"),t("vendorProduct"),t("vulnerabilityName"),t("dateAdded"),t("dueDate"),t("ransomwareUse"),t("requiredAction")];
  $("kevTable").innerHTML=filtered.map(x=>`<tr>
    <td data-label="${esc(labels[0])}"><button class="cve-link cve-open-button" type="button" data-cve="${esc(x.cveID)}">${esc(x.cveID)}</button></td>
    <td class="vendor-cell" data-label="${esc(labels[1])}">${esc(x.vendorProject)}<div class="muted-cell">${esc(x.product)}</div></td>
    <td data-label="${esc(labels[2])}">${esc(x.vulnerabilityName)}</td><td data-label="${esc(labels[3])}">${safeDate(x.dateAdded)}</td><td data-label="${esc(labels[4])}">${safeDate(x.dueDate)}</td><td data-label="${esc(labels[5])}"><span class="intel-tag ${x.knownRansomwareCampaignUse==="Known"?"tag-warning":"tag-muted"}">${x.knownRansomwareCampaignUse==="Known"?t("ransomwareKnown"):t("ransomwareUnknown")}</span></td><td class="action-cell" data-label="${esc(labels[6])}">${esc(x.requiredAction||t("actionUnavailable"))}</td>
  </tr>`).join("");
}

function setActiveTab(name){
  const allowed=["overview","vulnerabilities","alerts","global-threats","cve-intelligence","ioc-lab","security-tools","sources","iraq-watch","methodology"];
  const active=allowed.includes(name)?name:"overview";
  document.querySelectorAll("[data-tab-panel]").forEach(panel=>{
    const selected=panel.dataset.tabPanel===active;
    panel.classList.toggle("active",selected);
    panel.hidden=!selected;
    panel.setAttribute("aria-hidden",selected?"false":"true");
  });
  document.querySelectorAll(".section-tab").forEach(button=>{
    const selected=button.dataset.tab===active;
    button.classList.toggle("active",selected);
    button.setAttribute("aria-selected",selected?"true":"false");
    button.tabIndex=selected?0:-1;
  });
  document.querySelectorAll(".sidebar .nav-link").forEach(link=>{
    const selected=link.getAttribute("href")==="#"+active || (active==="overview"&&link.getAttribute("href")==="#overview");
    link.classList.toggle("active",selected);
  });
  const nextUrl=new URL(window.location.href);
  nextUrl.hash=active==="overview"?"overview":active;
  history.replaceState(null,"",nextUrl.toString());
  window.scrollTo({top:0,behavior:"smooth"});
}
document.addEventListener("click",event=>{
  const recentCard=event.target.closest("#recentAdditionsCard");
  if(recentCard){event.preventDefault();showRecentOnly=true;$("searchInput").value="";$("vendorFilter").value="";$("ransomwareFilter").value="";renderTable();setActiveTab("vulnerabilities");requestAnimationFrame(()=>{const section=$("vulnerabilities");section?.scrollIntoView({behavior:"smooth",block:"start"});});return;}
  const cveButton=event.target.closest("[data-cve]");
  if(cveButton){event.preventDefault();showCveDetails(cveButton.dataset.cve);return;}
  const tab=event.target.closest("[data-tab]");
  if(tab){event.preventDefault();setActiveTab(tab.dataset.tab);return;}
  const link=event.target.closest(".sidebar .nav-link");
  if(link){event.preventDefault();const target=link.getAttribute("href").slice(1);setActiveTab(target==="overview"?"overview":target);}
});
document.getElementById("recentAdditionsCard")?.addEventListener("keydown",event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();event.currentTarget.click();}});
document.querySelector(".section-tabs")?.addEventListener("keydown",event=>{
  const current=event.target.closest('[role="tab"]');if(!current)return;
  const tabs=[...document.querySelectorAll(".section-tabs [role='tab']")];
  const index=tabs.indexOf(current);if(index<0)return;
  const rtl=document.documentElement.dir==="rtl";
  let next=index;
  if(event.key==="Home")next=0;
  else if(event.key==="End")next=tabs.length-1;
  else if(event.key==="ArrowRight")next=(index+(rtl?-1:1)+tabs.length)%tabs.length;
  else if(event.key==="ArrowLeft")next=(index+(rtl?1:-1)+tabs.length)%tabs.length;
  else return;
  event.preventDefault();tabs[next].focus();setActiveTab(tabs[next].dataset.tab);
});

function nvdText(cve, langCode) {
  const descriptions=cve.descriptions||[];
  return descriptions.find(x=>x.lang===langCode)?.value || descriptions.find(x=>x.lang==="en")?.value || t("noDescription");
}
function metricFor(cve) {
  const m=cve.metrics||{};
  return (m.cvssMetricV40||[])[0] || (m.cvssMetricV31||[])[0] || (m.cvssMetricV30||[])[0] || (m.cvssMetricV2||[])[0] || null;
}
function openCveModal() {
  $("cveModal").classList.add("open");
  $("cveModal").setAttribute("aria-hidden","false");
  document.body.classList.add("modal-open");
}
function closeCveModal() {
  $("cveModal").classList.remove("open");
  $("cveModal").setAttribute("aria-hidden","true");
  document.body.classList.remove("modal-open");
}
async function showCveDetails(id) {
  if(!/^CVE-\d{4}-\d{4,}$/i.test(id)) return;
  openCveModal();
  $("cveModalTitle").textContent=id;
  $("cveDetailBody").innerHTML=`<div class="loading-cell"><span class="spinner"></span>${t("cveLoading")}</div>`;
  try {
    const endpoint="https://mohammed-al-safi-mcp.rswl09202.workers.dev/api/v1/cve/"+encodeURIComponent(id.toUpperCase());
    const response=await fetch(endpoint,{headers:{Accept:"application/json"},cache:"no-store"});
    const payload=await response.json();
    if(!response.ok) throw new Error(payload.error?.message||("API HTTP "+response.status));
    const cve=payload.data;
    if(!cve?.id) throw new Error("CVE record not found");
    const cvss=cve.cvss||{};
    const severityRaw=cvss.severity||t("notScored");
    const severity=lang==="ar"?({CRITICAL:"حرج",HIGH:"مرتفع",MEDIUM:"متوسط",LOW:"منخفض"}[String(severityRaw).toUpperCase()]||severityRaw):severityRaw;
    const bi=(ar,en)=>lang==="ar"?ar+" / "+en:en+" / "+ar;
    const score=cvss.score??"—";
    const severityClass=["critical","high","medium","low"].includes(String(severity).toLowerCase())?String(severity).toLowerCase():"none";
    const weaknesses=Array.isArray(cve.weaknesses)?cve.weaknesses:[];
    const affected=Array.isArray(cve.affected)?cve.affected:[];
    const refs=Array.isArray(cve.references)?cve.references:[];
    const kev=cve.kev;
    const date=value=>value?safeDate(String(value).slice(0,10)):"—";
    const versionRange=item=>{
      const parts=[];
      if(item.versionStartIncluding)parts.push("≥ "+item.versionStartIncluding);
      if(item.versionStartExcluding)parts.push("> "+item.versionStartExcluding);
      if(item.versionEndIncluding)parts.push("≤ "+item.versionEndIncluding);
      if(item.versionEndExcluding)parts.push("< "+item.versionEndExcluding);
      return parts.length?parts.join(" · "):(lang==="ar"?"راجع نطاق الإصدارات في المرجع الرسمي":"See vendor/NVD version details");
    };
    const kevSection=kev?.listed
      ? '<section class="cve-detail-section"><h3>'+bi("استغلال معروف — مدرج في كتالوج CISA KEV","Known exploitation — listed in CISA KEV")+'</h3><p><b>'+bi("الشركة / المنتج: ","Vendor / product: ")+'</b>'+esc([kev.vendorProject,kev.product].filter(Boolean).join(" / ")||"—")+'</p><p><b>'+bi("تاريخ الإضافة: ","Date added: ")+'</b>'+esc(date(kev.dateAdded))+' · <b>'+bi("الموعد النهائي: ","Due date: ")+'</b>'+esc(date(kev.dueDate))+'</p><p><b>'+bi("الإجراء المطلوب: ","Required action: ")+'</b>'+esc(kev.requiredAction||"—")+'</p><p><b>'+bi("الاستخدام المعروف في حملات الفدية: ","Known ransomware use: ")+'</b>'+esc(kev.knownRansomwareCampaignUse||"—")+'</p>'+(kev.notes?'<p>'+esc(kev.notes)+'</p>':"")+'</section>'
      : kev?.listed===false
        ? '<section class="cve-detail-section"><h3>'+bi("حالة CISA KEV","CISA KEV status")+'</h3><p>'+(lang==="ar"?"لم يُعثر على هذا المعرّف في كتالوج CISA KEV وقت الاستعلام. هذا لا يثبت عدم وجود استغلال.":"This CVE was not found in the CISA KEV catalog at lookup time. This does not prove it is not exploited.")+'</p></section>'
        : '<section class="cve-detail-section"><h3>CISA KEV</h3><p>'+(lang==="ar"?"تعذر التحقق من كتالوج CISA حالياً.":"CISA catalog status is temporarily unavailable.")+'</p></section>';
    const mitigation=lang==="ar"?"ثبّت التحديثات الأمنية المتاحة لجميع الأصول المتأثرة. إذا لم يتوفر تحديث، فاتبع إجراءات التخفيف الرسمية أو اعزل/أزل الأصل المتأثر وفق توجيهات الجهة المختصة. لا تفترض أن إصداراً معيناً آمن دون تأكيد رسمي.":"Apply available security updates to affected assets. If no update is available, follow the vendor's official mitigations or isolate/remove affected assets as directed. Do not assume a version is safe without official confirmation.";
    const originalAction=kev?.listed&&kev.requiredAction?kev.requiredAction:null;
    $("cveDetailBody").innerHTML=`
      <div class="cve-metrics">
        <div class="cve-metric"><small>${esc(t("severity"))}</small><b class="severity-pill severity-${esc(severityClass)}">${esc(severity)}</b></div>
        <div class="cve-metric"><small>${esc(t("cvssScore"))}</small><b>${esc(score)} ${cvss.version?"· "+esc(cvss.version):""}</b></div>
        <div class="cve-metric"><small>${esc(t("published"))}</small><b>${esc(date(cve.published))}</b></div>
        <div class="cve-metric"><small>${esc(t("lastModified"))}</small><b>${esc(date(cve.lastModified))}</b></div>
      </div>
      <section class="cve-detail-section"><h3>${esc(bi("الوصف التقني الأصلي من NVD","Original technical description from NVD"))}</h3><p>${esc(cve.description||t("noDescription"))}</p>${lang==="ar"?'<p class="intel-small-note">النص أعلاه من المصدر الرسمي باللغة الأصلية للحفاظ على الدقة التقنية.</p>':""}</section>
      <section class="cve-detail-section"><h3>${esc(bi("درجة التقييم والمتجه الأمني","CVSS score and vector"))}</h3><p>${cvss.vector?'<code>'+esc(cvss.vector)+'</code>':(lang==="ar"?"لا يتوفر متجه CVSS.":"No CVSS vector supplied.")}</p></section>
      <section class="cve-detail-section"><h3>${esc(bi("المعالجة والتوصية","Remediation guidance"))}</h3><p>${esc(mitigation)}</p>${originalAction?'<p><b>'+esc(bi("النص الأصلي لإجراء CISA","Original CISA required action"))+'</b></p><p>'+esc(originalAction)+'</p>':""}<p class="intel-small-note">${esc(bi("تحقق دائماً من تعليمات المورّد؛ بيانات NVD وKEV لا تحدد وحدها إصداراً آمناً لكل بيئة.","Always verify vendor instructions; NVD and KEV data alone do not establish a universally safe version."))}</p></section>
      ${kevSection}
      <section class="cve-detail-section"><h3>${esc(bi("أنواع الضعف","Weaknesses"))}</h3><p>${weaknesses.length?weaknesses.map(esc).join(" · "):"—"}</p></section>
      <section class="cve-detail-section"><h3>${esc(bi("المنتجات والإصدارات المتأثرة","Affected products and versions"))}</h3>${affected.length?'<ul class="cve-reference-list">'+affected.slice(0,20).map(item=>'<li><code>'+esc(item.criteria||"")+'</code><br><small>'+esc(versionRange(item))+'</small></li>').join("")+'</ul>':'<p>'+(lang==="ar"?"لا تتوفر بيانات نطاق المنتجات في سجل NVD.":"No affected-product configuration was supplied by NVD.")+'</p>'}</section>
      <section class="cve-detail-section"><h3>${esc(bi("المراجع الرسمية","Official references"))}</h3>${refs.length?'<ul class="cve-reference-list">'+refs.map(item=>'<li><a href="'+esc(item.url)+'" target="_blank" rel="noopener noreferrer">'+esc(item.url)+'</a>'+(item.tags?.length?' <small>· '+esc(item.tags.join(", "))+'</small>':"")+'</li>').join("")+'</ul>':'<p>'+esc(t("noReferences"))+'</p>'}</section>
      <div class="cve-detail-actions"><a class="outline-button" href="https://nvd.nist.gov/vuln/detail/${encodeURIComponent(id)}" target="_blank" rel="noopener noreferrer">${esc(t("openNvd"))}</a><a class="outline-button" href="https://www.cve.org/CVERecord?id=${encodeURIComponent(id)}" target="_blank" rel="noopener noreferrer">${esc(t("openCve"))}</a></div>
      <p class="cve-attribution">${esc(bi("المصادر: قاعدة NIST الوطنية للثغرات وكتالوج CISA للثغرات المستغلة. وقت الاسترجاع: ","Sources: NIST National Vulnerability Database and CISA Known Exploited Vulnerabilities. Retrieved: "))}${esc(payload.meta?.retrievedAt||"—")}.</p>`;
  } catch(err) {
    console.warn("CVE detail lookup failed:",err);
    $("cveDetailBody").innerHTML=`<p class="cve-error">${esc(t("cveUnavailable"))}</p><div class="cve-detail-actions"><a class="outline-button" href="https://nvd.nist.gov/vuln/detail/${encodeURIComponent(id)}" target="_blank" rel="noopener noreferrer">${esc(t("openNvd"))}</a><a class="outline-button" href="https://www.cve.org/CVERecord?id=${encodeURIComponent(id)}" target="_blank" rel="noopener noreferrer">${esc(t("openCve"))}</a></div>`;
  }
}
function updateStats(items){
  const countNode=$("cveIntelCount"); if(countNode) countNode.textContent=items.length.toLocaleString(getDisplayLocale());
  $("kevCount").textContent=items.length.toLocaleString(getDisplayLocale());
  const cutoff=new Date();cutoff.setDate(cutoff.getDate()-30);
  $("recentCount").textContent=items.filter(x=>new Date(x.dateAdded)>=cutoff).length.toLocaleString(getDisplayLocale());
  $("criticalCount").textContent=items.filter(x=>x.knownRansomwareCampaignUse==="Known").length.toLocaleString(getDisplayLocale());
  $("sourceCount").textContent="4";
}
async function renderLivePriorityFeed(catalog){
 const list=$("livePriorityList"),alertBox=$("criticalAlert");if(!list)return;
 const latest=kevItems.slice(0,5);let previouslySeen=null,newIds=new Set();
 try{
  const raw=localStorage.getItem("msa-kev-seen-v1");
  if(raw)previouslySeen=new Set(JSON.parse(raw));
  if(previouslySeen)latest.forEach(item=>{if(!previouslySeen.has(item.cveID))newIds.add(item.cveID);});
  localStorage.setItem("msa-kev-seen-v1",JSON.stringify(kevItems.map(item=>item.cveID).filter(Boolean)));
 }catch(error){console.warn("Could not persist KEV seen list",error);}
 $("priorityCatalogUpdated").textContent=catalog?.dateReleased?safeDate(String(catalog.dateReleased).slice(0,10)):"—";
 $("priorityCheckedAt").textContent=new Date().toLocaleTimeString(getDisplayLocale());
 if(!latest.length){list.innerHTML='<p class="loading-cell">'+esc(t("noPriorityItems"))+'</p>';return;}
 list.innerHTML=latest.map(item=>`<article class="live-priority-item" data-priority-cve="${esc(item.cveID)}">
 <div class="live-priority-top"><button type="button" class="cve-link cve-open-button" data-cve="${esc(item.cveID)}">${esc(item.cveID)}</button><span class="intel-tag tag-muted priority-cvss">${esc(t("cvssPending"))}</span></div>
 <b class="live-priority-name">${esc(item.vulnerabilityName||item.product||item.vendorProject||"—")}</b><p>${esc([item.vendorProject,item.product].filter(Boolean).join(" · ")||"—")}</p>
 <div class="live-priority-bottom"><span>${esc(t("kevListed"))} · ${esc(safeDate(item.dateAdded))}</span><button type="button" class="outline-button live-priority-details" data-cve="${esc(item.cveID)}">${esc(t("viewDetails"))}</button></div></article>`).join("");
 const newlyCritical=[];
 await Promise.all(latest.map(async item=>{
  const card=list.querySelector('[data-priority-cve="'+item.cveID+'"]');if(!card)return;
  try{
   const response=await fetch("https://mohammed-al-safi-mcp.rswl09202.workers.dev/api/v1/cve/"+encodeURIComponent(item.cveID),{headers:{Accept:"application/json"},cache:"no-store"});
   if(!response.ok)throw new Error("NVD unavailable");
   const payload=await response.json(),cvss=payload.data?.cvss,badge=card.querySelector(".priority-cvss");if(!badge)return;
   if(cvss&&Number.isFinite(Number(cvss.score))){
    const score=Number(cvss.score),level=String(cvss.severity||"").toLowerCase();
    const key=score>=9||level==="critical"?"critical":["high","medium","low"].includes(level)?level:"unknownSeverity";
    badge.className="intel-tag priority-cvss "+(key==="unknownSeverity"?"tag-muted":"severity-"+(key==="critical"?"critical":level));
    badge.textContent=score.toFixed(1)+" · "+t(key);
    if(newIds.has(item.cveID)&&key==="critical"){newlyCritical.push({id:item.cveID,score});card.classList.add("is-new-critical");badge.textContent=t("newCritical")+" · "+score.toFixed(1);}
   }else badge.textContent=t("cvssPending");
  }catch(error){console.warn("Priority CVSS enrichment unavailable for",item.cveID,error);}
 }));
 if(alertBox){
  if(newlyCritical.length){
   alertBox.hidden=false;
   alertBox.innerHTML='<div class="critical-alert-icon" aria-hidden="true">!</div><div class="critical-alert-copy"><b>'+esc(t("criticalAlertTitle"))+'</b><p>'+esc(t("criticalAlertBody"))+'</p><div class="critical-alert-items">'+newlyCritical.map(item=>'<button type="button" class="critical-alert-link" data-cve="'+esc(item.id)+'">'+esc(item.id)+' · '+item.score.toFixed(1)+'</button>').join("")+'</div></div>';
  }else{alertBox.hidden=true;alertBox.innerHTML="";}
 }
}

async function loadKev(){
  const button=$("liveRefreshBtn");
  if(button){button.disabled=true;button.setAttribute("aria-busy","true");}
  $("feedStatus").textContent="● Connecting";
  $("cisaState").innerHTML=`<i></i><span>${t("connecting")}</span>`;
  $("kevTable").innerHTML=`<tr><td colspan="7" class="loading-cell"><span class="spinner"></span>${t("loadingIntel")}</td></tr>`;
  let data=null;
  const failures=[];
  try{
    for(const source of KEV_URLS){
      const controller=new AbortController();
      const timeout=setTimeout(()=>controller.abort(),12000);
      try{
        const res=await fetch(source.url,{cache:"no-store",headers:{Accept:"application/json"},signal:controller.signal});
        if(!res.ok) throw new Error(`HTTP ${res.status}`);
        const candidate=await res.json();
        if(!candidate||!Array.isArray(candidate.vulnerabilities)||!candidate.vulnerabilities.length) throw new Error("Invalid or empty KEV feed");
        data=candidate;
        break;
      }catch(err){
        failures.push(`${source.label}: ${err.name==="AbortError"?"timeout":err.message}`);
        console.warn("KEV source failed:",source.url,err);
      }finally{
        clearTimeout(timeout);
      }
    }
    if(!data) throw new Error(failures.join(" | ")||"No KEV source available");
    kevItems=data.vulnerabilities;
    kevItems.sort((a,b)=>new Date(b.dateAdded)-new Date(a.dateAdded));
    updateStats(kevItems);
    renderLivePriorityFeed(data);
    const vendors=[...new Set(kevItems.map(x=>x.vendorProject).filter(Boolean))].sort();
    const current=$("vendorFilter").value;
    $("vendorFilter").innerHTML=`<option value="">${t("allVendors")}</option>`+vendors.map(v=>`<option value="${esc(v)}">${esc(v)}</option>`).join("");
    $("vendorFilter").value=vendors.includes(current)?current:"";
    $("lastUpdated").textContent=`${t("loaded")}: ${new Date().toLocaleTimeString(getDisplayLocale())}`;
    $("feedStatus").textContent="● Connected";
    $("cisaState").innerHTML=`<i></i><span>${t("cisaConnected")}</span>`;
    renderTable();
    loadGlobalThreats();
    showToast(t("loaded"));
  }catch(err){
    console.error("KEV feed load failed:",err);
    $("feedStatus").textContent="● Unavailable";
    $("cisaState").innerHTML=`<i class="muted-dot"></i><span>${t("cisaFailed")}</span>`;
    $("kevTable").innerHTML=`<tr><td colspan="7" class="loading-cell">${t("failed")}<br><small>${esc(err.message)}</small></td></tr>`;
    $("lastUpdated").textContent=t("failed");
    showToast(t("failed"));
  }finally{
    if(button){button.disabled=false;button.removeAttribute("aria-busy");}
  }
}
$("langToggle").addEventListener("click",()=>{
  lang=lang==="en"?"ar":"en";
  localStorage.setItem("kgt-lang",lang);
  const nextUrl=new URL(window.location.href);nextUrl.searchParams.set("lang",lang);
  history.replaceState(null,"",nextUrl.toString());
  applyLanguage();loadGlobalThreats();
});
$("refreshBtn").addEventListener("click",loadKev);
$("liveRefreshBtn").addEventListener("click",loadKev);
$("searchInput").addEventListener("input",renderTable);
$("vendorFilter").addEventListener("change",renderTable);
$("ransomwareFilter").addEventListener("change",renderTable);

$("closeCveModal").addEventListener("click",closeCveModal);
$("cveModal").addEventListener("click",e=>{if(e.target.hasAttribute("data-close-cve"))closeCveModal();});
document.addEventListener("keydown",e=>{if(e.key==="Escape")closeCveModal();});

function classifyAdvisory(item){
 const raw=(String(item.title||"")+" "+String(item.summary||"")).replace(/<[^>]*>/g," ");
 const cves=[...new Set(raw.match(/CVE-\d{4}-\d{4,}/gi)||[])].slice(0,12);
 const matches=kevItems.filter(v=>cves.includes(String(v.cveID||"").toUpperCase()));
 const infrastructure=/critical infrastructure|critical manufacturing|energy sector|water and wastewater|transportation systems|industrial control|\bics\b|\bscada\b|\bplc\b|\bot\b|power grid|electric utility|oil and gas/i.test(raw);
 let category="catGeneral";
 if(/industrial control|\bics\b|\bscada\b|\bplc\b|\bot\b|\bmodbus\b/i.test(raw))category="catIcs";
 else if(/remote code execution|arbitrary code execution|command injection|code execution/i.test(raw))category="catRce";
 else if(/path traversal|directory traversal/i.test(raw))category="catTraversal";
 else if(/sql injection|xml injection|cross.site scripting|\bxss\b|injection vulnerability/i.test(raw))category="catInjection";
 else if(/authentication bypass|improper authentication|missing authentication|hard.coded credentials|privilege escalation|access control/i.test(raw))category="catAuth";
 else if(/denial.of.service|\bdos\b|resource exhaustion/i.test(raw))category="catDos";
 else if(/information disclosure|data exposure|sensitive information/i.test(raw))category="catInfo";
 else if(/buffer overflow|memory corruption|use.after.free|heap.based|stack.based/i.test(raw))category="catMemory";
 const scores=[...raw.matchAll(/CVSS.{0,60}?(10(?:\.0)?|[0-9]\.[0-9])/gi)].map(m=>Number(m[1])).filter(n=>n>=0&&n<=10);
 const score=scores.length?Math.max(...scores):null;
 const severity=score===null?null:score>=9?"sevCritical":score>=7?"sevHigh":score>=4?"sevMedium":"sevLow";
 const ransomware=matches.some(v=>v.knownRansomwareCampaignUse==="Known")||/ransomware|برمجيات الفدية/i.test(raw);
 const products=[...new Set(matches.map(v=>[v.vendorProject,v.product].filter(Boolean).join(" · ")))].slice(0,4);
 const published=item.published?new Date(item.published):null,ageDays=published&&!isNaN(published)?Math.max(0,(Date.now()-published.getTime())/86400000):null;
 const reasons=[];let priority=20;
 if(matches.length){priority+=25;reasons.push(lang==="ar"?"مطابقة مع CISA KEV":"CISA KEV match");}
 if(ransomware){priority+=20;reasons.push(lang==="ar"?"مؤشر برمجيات فدية":"Ransomware signal");}
 if(infrastructure){priority+=15;reasons.push(lang==="ar"?"ارتباط محتمل ببنية حيوية":"Critical infrastructure wording");}
 if(score!==null){priority+=score>=9?20:score>=7?14:score>=4?7:2;reasons.push("CVSS "+score.toFixed(1));}
 if(ageDays!==null&&ageDays<=7){priority+=10;reasons.push(lang==="ar"?"تحذير حديث":"Recent advisory");}
 priority=Math.min(100,priority);
 const priorityLevel=priority>=75?"critical":priority>=55?"high":priority>=35?"medium":"low";
 return {category,score,severity,infrastructure,cves,matches,ransomware,products,priority,priorityLevel,reasons,ageDays};
}
function renderThreatStats(items){
 const node=$("globalThreatStats");if(!node)return;
 const data=items.map(classifyAdvisory);
 const stats=[[items.length,lang==="ar"?"عناصر معروضة":"Items shown"],[items.filter(x=>x.verificationStatus==="reported").length,lang==="ar"?"تقارير غير متحققة":"Unverified reports"],[items.filter(x=>x.verificationStatus==="official_advisory").length,lang==="ar"?"تحذيرات رسمية":"Official advisories"],[data.filter(x=>x.priorityLevel==="critical").length,lang==="ar"?"أولوية حرجة":"Critical priority"]];
 node.innerHTML=stats.map(([n,label])=>'<div class="intel-stat"><b>'+n+'</b><span>'+esc(label)+'</span></div>').join("");
}
let globalAdvisoryItems=[],threatSortHigh=true;
function renderThreatList(){
 const list=$("globalThreatList");if(!list)return;
 const q=($("threatSearch")?.value||"").trim().toLowerCase(),type=$("threatTypeFilter")?.value||"all";
 let rows=globalAdvisoryItems.map(item=>({item,intel:classifyAdvisory(item)})).filter(({item,intel})=>{
  const hay=[item.title,item.summary,...intel.cves,...intel.products].join(" ").toLowerCase();
  if(q&&!hay.includes(q))return false;
  if(type==="infra"&&!intel.infrastructure)return false;
  if(type==="kev"&&!intel.matches.length)return false;
  if(type==="ransomware"&&!intel.ransomware)return false;
  if(type==="critical"&&intel.priorityLevel!=="critical")return false;
  if(type==="reported"&&item.verificationStatus!=="reported")return false;
  if(type==="official"&&item.verificationStatus!=="official_advisory")return false;
  return true;
 });
 rows.sort((a,b)=>threatSortHigh?b.intel.priority-a.intel.priority:a.intel.priority-b.intel.priority);
 if(!rows.length){list.innerHTML='<div class="notice">'+esc(lang==="ar"?"لا توجد تحذيرات تطابق عوامل التصفية.":"No advisories match these filters.")+'</div>';return;}
 list.innerHTML=rows.map(({item,intel})=>{
  const d=item.published?new Date(item.published):null,date=d&&!isNaN(d)?d.toLocaleString(getDisplayLocale(),{dateStyle:"medium"}):"";
  const url=/^https:\/\//.test(item.url||"")?item.url:"#";
  const summary=new DOMParser().parseFromString(String(item.summary||""),"text/html").body.textContent.replace(/\s+/g," ").trim().slice(0,320);
  const category=translations[lang][intel.category]||translations[lang].catGeneral;
  const severity=intel.severity?translations[lang][intel.severity]:translations[lang].noScore;
  const level=lang==="ar"?({critical:"حرج",high:"عالٍ",medium:"متوسط",low:"منخفض"}[intel.priorityLevel]):intel.priorityLevel.toUpperCase();
  const tags=['<span class="intel-tag tag-category">'+esc(category)+'</span>','<span class="intel-tag priority-'+intel.priorityLevel+'">'+esc(lang==="ar"?"أولوية "+level:"Priority "+level)+' · '+intel.priority+'/100</span>'];
  const statusKey=item.verificationStatus==="official_advisory"?"officialStatus":"reportedStatus";
  const statusLabel=translations[lang][statusKey]||translations.en.reportedStatus;
  tags.push('<span class="intel-tag '+(item.verificationStatus==="official_advisory"?"tag-official":"tag-reported")+'">'+esc(statusLabel)+'</span>');
  const sourceClass=item.sourceReliability==="primary"?(lang==="ar"?"مصدر أولي":"Primary source"):item.sourceReliability==="discovery_aggregator"?(lang==="ar"?"اكتشاف تجميعي — يحتاج تحقق":"Aggregator discovery — verify"):(lang==="ar"?"ناشر إعلامي معروف":"Established media");
  tags.push('<span class="intel-tag tag-source">'+esc(sourceClass)+'</span>');
  if(intel.severity)tags.push('<span class="intel-tag severity-'+intel.severity.replace("sev","").toLowerCase()+'">'+esc(severity)+' · CVSS '+intel.score.toFixed(1)+'</span>');
  if(intel.infrastructure)tags.push('<span class="intel-tag tag-infra">'+esc(translations[lang].infrastructureFlag)+'</span>');
  if(intel.matches.length)tags.push('<span class="intel-tag tag-kev">'+esc(translations[lang].knownExploited)+'</span>');
  if(intel.ransomware)tags.push('<span class="intel-tag tag-warning">'+esc(translations[lang].ransomwareSignal)+'</span>');
  const why='<div class="intel-why"><small>'+esc(lang==="ar"?"لماذا هذه الأولوية؟":"Why this priority?")+'</small><span>'+esc(intel.reasons.join(" · ")||(lang==="ar"?"لا توجد مؤشرات إضافية":"No additional signals"))+'</span></div>';
  const cves=intel.cves.length?'<div class="intel-enrichment"><small>'+esc(translations[lang].relatedCves)+'</small><div>'+intel.cves.map(id=>'<a href="https://nvd.nist.gov/vuln/detail/'+encodeURIComponent(id)+'" target="_blank" rel="noopener noreferrer">'+esc(id)+'</a>').join("")+'</div></div>':"";
  const products=intel.products.length?'<div class="intel-products"><small>'+esc(lang==="ar"?"المنتجات المرتبطة وفق KEV":"Products matched in KEV")+'</small><span>'+esc(intel.products.join("، "))+'</span></div>':"";
  return '<article class="intel-feed-item"><div class="intel-feed-meta"><span class="intel-source-label">'+esc(item.source||"CISA")+'</span><time>'+esc(date)+'</time></div><b>'+esc(item.title||"Untitled advisory")+'</b><div class="intel-tags">'+tags.join("")+'</div>'+why+'<p>'+esc(summary||"Open the publisher advisory for details.")+'</p>'+cves+products+'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+(lang==="ar"?"قراءة التحذير الأصلي ↗":"Read original advisory ↗")+'</a></article>';
 }).join("");
}
async function loadGlobalThreats(checkNew=false){
 const list=$("globalThreatList"),state=$("threatFeedState"),updated=$("threatFeedUpdated");if(!list)return;
 try{
  const res=await fetch("./data/global-threats.json?ts="+Date.now(),{cache:"no-store"});if(!res.ok)throw new Error("HTTP "+res.status);
  const payload=await res.json();if(!Array.isArray(payload.items)||!payload.items.length)throw new Error("Empty advisory snapshot");
  globalAdvisoryItems=payload.items.slice(0,120);renderThreatStats(globalAdvisoryItems);renderThreatList();initSourceCoverageMap();
  const sources=Array.isArray(payload.sources)?payload.sources:[];
  const healthy=sources.filter(source=>source.status==="ok").length;
  const failed=sources.filter(source=>source.status==="error").length;
  const sourceNode=$("threatFeedSources");
  if(sourceNode)sourceNode.textContent=(lang==="ar"?"المصادر العاملة: ":"Healthy sources: ")+healthy+"/"+sources.length+(failed?" · "+(lang==="ar"?"غير متاحة: ":"Unavailable: ")+failed:"");
  state.textContent=lang==="ar"?"متصل":"Connected";updated.textContent=(payload.generatedAt?new Date(payload.generatedAt).toLocaleString(getDisplayLocale()):"")+(payload.refreshIntervalMinutes?" · "+payload.refreshIntervalMinutes+" min":"");
  const ids=globalAdvisoryItems.map(x=>x.url||x.title),previous=JSON.parse(localStorage.getItem("msa-known-advisories")||"null");
  if(previous&&checkNew&&localStorage.getItem("msa-alerts-enabled")==="1"&&"Notification" in window&&Notification.permission==="granted"){
   globalAdvisoryItems.filter(x=>!previous.includes(x.url||x.title)).map(item=>({item,intel:classifyAdvisory(item)})).filter(x=>["critical","high"].includes(x.intel.priorityLevel)).slice(0,3).forEach(({item,intel})=>new Notification(lang==="ar"?"تنبيه تهديد سيبراني جديد":"New cyber threat alert",{body:item.title+" · "+intel.priority+"/100",icon:"./favicon.svg"}));
  }
  localStorage.setItem("msa-known-advisories",JSON.stringify(ids));
 }catch(err){console.warn("Global cyber intelligence snapshot unavailable",err);list.innerHTML='<div class="notice"><b>'+esc(lang==="ar"?"الموجز غير متاح حالياً":"Feed temporarily unavailable")+'</b><span>'+esc(lang==="ar"?"تعذر تحميل موجز المصادر حالياً. حاول التحديث لاحقاً وافتح المصادر الرسمية مباشرة.":"The multi-source feed is temporarily unavailable. Retry later and consult publishers directly.")+'</span><a href="https://www.cisa.gov/news-events/cybersecurity-advisories" target="_blank" rel="noopener noreferrer">CISA Cybersecurity Advisories ↗</a></div>';state.textContent=lang==="ar"?"غير متاح":"Unavailable";}
}
function initSourceCoverageMap(){
 const node=$("sourceCoverageMap");if(!node||node.dataset.ready==="1")return;
 if(!window.L){node.innerHTML='<div class="notice">'+esc(lang==="ar"?"تعذر تحميل مكتبة الخريطة.":"Map library could not be loaded.")+'</div>';return;}
 node.dataset.ready="1";const map=L.map(node,{scrollWheelZoom:false}).setView([27,42],3);
 L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:9,attribution:"© OpenStreetMap"}).addTo(map);
 [{coords:[33.3152,44.3661],title:lang==="ar"?"العراق — مصادر وطنية رسمية":"Iraq — national public sources",desc:"NCC Iraq · AMAN"},{coords:[38.9072,-77.0369],title:lang==="ar"?"الولايات المتحدة — مصادر بيانات عامة":"United States — public data sources",desc:"CISA · NVD · MITRE"}].forEach(p=>L.marker(p.coords).addTo(map).bindPopup("<b>"+esc(p.title)+"</b><br>"+esc(p.desc)));
 setTimeout(()=>map.invalidateSize(),250);
}
function exportIntelReport(){
 const rows=globalAdvisoryItems.map(item=>({item,intel:classifyAdvisory(item)})).sort((a,b)=>b.intel.priority-a.intel.priority).slice(0,15);
 const title=lang==="ar"?"تقرير الاستخبارات السيبرانية":"Cyber Intelligence Report",date=new Date().toLocaleString(getDisplayLocale());
 const body=rows.map(({item,intel})=>'<article><h3>'+esc(item.title)+'</h3><p><b>Priority:</b> '+intel.priority+'/100 · '+esc(intel.priorityLevel.toUpperCase())+'</p><p>'+esc(translations[lang][intel.category]||"")+' · CVSS '+(intel.score===null?"—":intel.score.toFixed(1))+'</p><p>'+esc(intel.reasons.join(" · "))+'</p><p>'+esc(String(item.summary||"").slice(0,450))+'</p><p><a href="'+esc(item.url||"#")+'">'+esc(item.url||"")+'</a></p></article>').join("");
 const w=window.open("","_blank");if(!w){showToast(lang==="ar"?"اسمح بالنوافذ المنبثقة لتصدير التقرير":"Allow pop-ups to export the report");return;}
 w.document.write('<!doctype html><html lang="'+(lang==="ar"?"ar":"en")+'" dir="'+(lang==="ar"?"rtl":"ltr")+'"><meta charset="utf-8"><title>'+title+'</title><style>body{font:14px Arial,sans-serif;max-width:900px;margin:35px auto;padding:0 20px;color:#172235;line-height:1.7}h1{color:#123b65}article{border:1px solid #ccd5df;border-radius:8px;padding:14px;margin:14px 0;break-inside:avoid}a{color:#175e9d;overflow-wrap:anywhere}</style><h1>'+title+'</h1><p>Mohammed Al-Mousawi · Cyber Intelligence</p><p>'+esc(date)+'</p><p>'+esc(lang==="ar"?"فرز آلي أولي لمعلومات عامة، ولا يثبت وقوع اختراق.":"Automated triage of public information; does not establish a breach.")+'</p>'+body+'<script>window.onload=function(){window.print()}<\/script></html>');w.document.close();
}
$("threatSearch")?.addEventListener("input",renderThreatList);
$("threatTypeFilter")?.addEventListener("change",renderThreatList);
$("threatSortBtn")?.addEventListener("click",()=>{threatSortHigh=!threatSortHigh;$("threatSortBtn").textContent=lang==="ar"?(threatSortHigh?"الأولوية الأعلى":"الأولوية الأقل"):(threatSortHigh?"Highest priority":"Lowest priority");renderThreatList();});
$("threatReportBtn")?.addEventListener("click",exportIntelReport);
function updateThreatNotifyButton(){
 const enabled=localStorage.getItem("msa-alerts-enabled")==="1"&&("Notification" in window)&&Notification.permission==="granted";
 const button=$("threatNotifyBtn");if(button)button.textContent=lang==="ar"?(enabled?"إيقاف التنبيهات":"تفعيل التنبيهات"):(enabled?"Disable alerts":"Enable alerts");
}
$("threatNotifyBtn")?.addEventListener("click",async()=>{
 if(localStorage.getItem("msa-alerts-enabled")==="1"){localStorage.removeItem("msa-alerts-enabled");updateThreatNotifyButton();showToast(lang==="ar"?"تم إيقاف التنبيهات":"Alerts disabled");return;}
 if(!("Notification" in window)){showToast(lang==="ar"?"متصفحك لا يدعم التنبيهات":"This browser does not support notifications");return;}
 const permission=await Notification.requestPermission();
 if(permission==="granted"){localStorage.setItem("msa-alerts-enabled","1");localStorage.setItem("msa-known-advisories",JSON.stringify(globalAdvisoryItems.map(x=>x.url||x.title)));updateThreatNotifyButton();showToast(lang==="ar"?"التنبيهات تعمل أثناء فتح الموقع":"Alerts work while this site is open");}
 else showToast(lang==="ar"?"لم يتم منح إذن التنبيهات":"Notification permission was not granted");
});
updateThreatNotifyButton();
setInterval(()=>{if(localStorage.getItem("msa-alerts-enabled")==="1")loadGlobalThreats(true);},15*60*1000);
async function searchCveWithMcp(){
 const query=$("cveQuickSearch").value.trim();
 if(!query){showToast(lang==="ar"?"أدخل رقم CVE أو كلمة بحث":"Enter a CVE ID or keyword");return;}
 const button=$("cveQuickOpen"), output=$("mcpCveResults");
 button.disabled=true;button.setAttribute("aria-busy","true");
 output.innerHTML='<div class="notice"><span class="spinner"></span> '+(lang==="ar"?"جارٍ البحث عبر واجهة API العامة…":"Searching the public REST API…")+'</div>';
 try{
  const isCve=/^CVE-\\d{4}-\\d{4,}$/i.test(query);
  const endpoint=isCve
   ? "https://mohammed-al-safi-mcp.rswl09202.workers.dev/api/v1/cve/"+encodeURIComponent(query.toUpperCase())
   : "https://mohammed-al-safi-mcp.rswl09202.workers.dev/api/v1/cves?keyword="+encodeURIComponent(query)+"&limit=8";
  const response=await fetch(endpoint,{headers:{Accept:"application/json"},cache:"no-store"});
  const payload=await response.json();
  if(!response.ok)throw new Error(payload.error?.message||("API HTTP "+response.status));
  const rows=isCve?(payload.data?[payload.data]:[]):(Array.isArray(payload.data)?payload.data:[]);
  if(!rows.length){output.innerHTML='<div class="notice">'+(lang==="ar"?"لا توجد نتائج مطابقة في قاعدة NIST NVD.":"No matching records in NIST NVD.")+'</div>';return;}
  output.innerHTML='<div class="mcp-results-head"><b>'+(lang==="ar"?"نتائج NIST NVD عبر API":"NIST NVD results via API")+'</b><span>'+Number(payload.meta?.totalResults||rows.length).toLocaleString()+' '+(lang==="ar"?"نتيجة":"results")+'</span></div>'+rows.map(item=>{
   const cvss=item.cvss||{},sev=String(cvss.severity||"").toLowerCase();
   const link=item.url||("https://nvd.nist.gov/vuln/detail/"+encodeURIComponent(item.id||""));
   return '<article class="mcp-cve-result"><div class="mcp-cve-top"><button type="button" class="cve-link cve-open-button" data-cve="'+esc(item.id)+'">'+esc(item.id)+'</button><span class="severity-pill severity-'+(["critical","high","medium","low"].includes(sev)?sev:"none")+'">'+esc(cvss.severity||(lang==="ar"?"غير مصنّف":"Not scored"))+(cvss.score!=null?" · "+esc(cvss.score):"")+'</span></div><p>'+esc(item.description||"")+'</p><div class="mcp-cve-meta"><span>'+esc(item.published?new Date(item.published).toLocaleDateString(getDisplayLocale()):"—")+'</span><a href="'+esc(link)+'" target="_blank" rel="noopener noreferrer">NIST NVD ↗</a></div></article>';
  }).join("");
 }catch(error){output.innerHTML='<div class="notice security-result-warning">'+(lang==="ar"?"تعذّر الاتصال بواجهة API: ":"API search failed: ")+esc(error.message)+'</div>';}
 finally{button.disabled=false;button.removeAttribute("aria-busy");}
}
$("cveQuickOpen").addEventListener("click",searchCveWithMcp);
$("cveQuickSearch").addEventListener("keydown",e=>{if(e.key==="Enter")searchCveWithMcp();});
$("mcpCveResults").addEventListener("click",e=>{const button=e.target.closest("[data-cve]");if(button)showCveDetails(button.dataset.cve);});
$("openKevTab").addEventListener("click",()=>setActiveTab("vulnerabilities"));


let iraqAdvisoryItems=[];
function classifyIraqAdvisory(item){
 const text=String(item.title||"");
 const cves=[...new Set(text.match(/CVE-\d{4}-\d{4,}/gi)||[])];
 const critical=/حرج|critical|استغلال نشط|actively exploited/i.test(text);
 const high=critical||/مرتفع|high|استغلال فعلي|remote code execution|تنفيذ تعليمات برمجية|authentication bypass|تجاوز المصادقة/i.test(text);
 return {cves,level:critical?"critical":high?"high":"advisory"};
}
function renderIraqAdvisories(){
 const list=$("iraqAdvisoryList");if(!list)return;
 const q=($("iraqAdvisorySearch")?.value||"").trim().toLowerCase();
 const filter=$("iraqAdvisoryFilter")?.value||"all";
 const rows=iraqAdvisoryItems.map(item=>({item,intel:classifyIraqAdvisory(item)})).filter(({item,intel})=>{
  const hay=[item.title,item.date].join(" ").toLowerCase();
  if(q&&!hay.includes(q))return false;
  if(filter==="critical"&&intel.level!=="critical")return false;
  if(filter==="high"&&!["critical","high"].includes(intel.level))return false;
  if(filter==="cve"&&!intel.cves.length)return false;
  return true;
 });
 const stats=$("iraqAdvisoryStats");
 if(stats)stats.innerHTML='<div><b>'+iraqAdvisoryItems.length+'</b><span>إشعارات منشورة / Published</span></div><div><b>'+iraqAdvisoryItems.filter(x=>classifyIraqAdvisory(x).cves.length).length+'</b><span>تتضمن CVE / CVE references</span></div><div><b>'+iraqAdvisoryItems.filter(x=>classifyIraqAdvisory(x).level==="critical").length+'</b><span>مؤشرات حرجة / Critical signals</span></div>';
 if(!rows.length){list.innerHTML='<div class="notice">لا توجد نتائج مطابقة / No matching advisories.</div>';return;}
 list.innerHTML=rows.map(({item,intel})=>{
  const badge=intel.level==="critical"?"حرج / Critical":intel.level==="high"?"مرتفع / High":"إشعار / Advisory";
  const cves=intel.cves.map(id=>'<a href="https://nvd.nist.gov/vuln/detail/'+encodeURIComponent(id)+'" target="_blank" rel="noopener noreferrer">'+esc(id)+'</a>').join("");
  const url=String(item.url||"").startsWith("https://")?item.url:"https://ncc.gov.iq/advisories.html";
  return '<article class="iraq-advisory-card"><div class="iraq-advisory-meta"><span class="iraq-level iraq-'+intel.level+'">'+esc(badge)+'</span><time>'+esc(item.date||"التاريخ غير محدد / Date unavailable")+'</time></div><b>'+esc(item.title)+'</b>'+(cves?'<div class="iraq-cves">'+cves+'</div>':"")+'<a class="iraq-read-link" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">قراءة الإشعار الأصلي / Read official notice ↗</a></article>';
 }).join("");
}
async function loadIraqAdvisories(){
 const state=$("iraqAdvisoryState"),updated=$("iraqAdvisoryUpdated"),list=$("iraqAdvisoryList");if(!list)return;
 try{
  const response=await fetch("./data/iraq-watch.json?ts="+Date.now(),{cache:"no-store"});
  if(!response.ok)throw new Error("HTTP "+response.status);
  const payload=await response.json();
  iraqAdvisoryItems=Array.isArray(payload.items)?payload.items:[];
  renderIraqAdvisories();
  if(state)state.textContent=iraqAdvisoryItems.length?"متصل / Connected":"لا توجد بيانات / No records";
  if(updated)updated.textContent=payload.generatedAt?new Date(payload.generatedAt).toLocaleString(getDisplayLocale()):"";
  if(!iraqAdvisoryItems.length)list.innerHTML='<div class="notice">لم يتم استخراج إشعارات في آخر تحديث. افتح صفحة المركز الرسمية للتحقق يدوياً. / No advisories were parsed in the latest update; check the official source.</div>';
 }catch(error){
  console.warn("Iraq advisories unavailable",error);
  if(state)state.textContent="غير متاح / Unavailable";
  list.innerHTML='<div class="notice">تعذر تحميل الموجز العراقي حالياً. <a href="https://ncc.gov.iq/advisories.html" target="_blank" rel="noopener noreferrer">افتح المصدر الرسمي ↗</a></div>';
 }
}
$("iraqAdvisorySearch")?.addEventListener("input",renderIraqAdvisories);
$("iraqAdvisoryFilter")?.addEventListener("change",renderIraqAdvisories);


function classifyIoc(value){
 const v=String(value||"").trim();
 const parts=v.split(".");
 const isIp=parts.length===4&&parts.every(part=>/^[0-9]{1,3}$/.test(part)&&Number(part)>=0&&Number(part)<=255);
 if(isIp)return {type:"ip",value:v};
 if(v.toLowerCase().startsWith("http://")||v.toLowerCase().startsWith("https://")){
  try{const u=new URL(v);if(!u.hostname||u.username||u.password)throw new Error("invalid");return {type:"url",value:v,host:u.hostname};}catch{return null;}
 }
 const domain=/^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?[.])+[a-z]{2,63}$/i;
 if(domain.test(v))return {type:"domain",value:v};
 return null;
}
function renderIocWatchlist(){
 const node=$("iocWatchlist");if(!node)return;
 let items=[];try{items=JSON.parse(localStorage.getItem("msa-ioc-watchlist")||"[]");}catch{}
 if(!items.length){node.innerHTML='<div class="notice">لا توجد مؤشرات محفوظة بعد / No saved indicators yet.</div>';return;}
 node.innerHTML=items.map((item,index)=>'<div class="ioc-watch-item"><span><b>'+esc(item.value)+'</b><small>'+esc(item.type.toUpperCase())+'</small></span><button type="button" data-ioc-remove="'+index+'" aria-label="Remove indicator">×</button></div>').join("");
}
function openIocLookups(){
 const input=$("iocInput"),result=$("iocResult");if(!input||!result)return;
 const item=classifyIoc(input.value);
 if(!item){result.innerHTML='<b>صيغة غير صحيحة / Invalid format</b><span>أدخل IPv4 أو نطاقاً عاماً أو رابط HTTP(S) صحيحاً.</span>';return;}
 let links=[];
 if(item.type==="ip"){
  links=[["VirusTotal","https://www.virustotal.com/gui/ip-address/"+encodeURIComponent(item.value)],["AbuseIPDB","https://www.abuseipdb.com/check/"+encodeURIComponent(item.value)],["URLhaus","https://urlhaus.abuse.ch/browse/"]];
 }else if(item.type==="domain"){
  links=[["VirusTotal","https://www.virustotal.com/gui/domain/"+encodeURIComponent(item.value)],["urlscan.io","https://urlscan.io/search/#domain:"+encodeURIComponent(item.value)],["URLhaus","https://urlhaus.abuse.ch/browse/"]];
 }else{
  links=[["VirusTotal","https://www.virustotal.com/gui/home/url"],["urlscan.io","https://urlscan.io/"],["Google Safe Browsing","https://transparencyreport.google.com/safe-browsing/search?url="+encodeURIComponent(item.value)]];
 }
 result.innerHTML='<b>'+esc(item.type.toUpperCase())+': '+esc(item.value)+'</b><span>تم التحقق من الصيغة محلياً. افتح مزودي السمعة أدناه لإجراء البحث لديهم؛ لم يتم تنفيذ فحص أو إرسال بيانات إلى موقعنا.</span><div class="ioc-provider-links">'+links.map(([name,url])=>'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(name)+' ↗</a>').join("")+'</div>';
 let items=[];try{items=JSON.parse(localStorage.getItem("msa-ioc-watchlist")||"[]");}catch{}
 if(!items.some(x=>x.value===item.value)){items.unshift(item);items=items.slice(0,30);localStorage.setItem("msa-ioc-watchlist",JSON.stringify(items));}
 renderIocWatchlist();
}
$("iocLookupBtn")?.addEventListener("click",openIocLookups);
$("iocInput")?.addEventListener("keydown",e=>{if(e.key==="Enter")openIocLookups();});
$("iocClearBtn")?.addEventListener("click",()=>{localStorage.removeItem("msa-ioc-watchlist");renderIocWatchlist();});
$("iocWatchlist")?.addEventListener("click",e=>{const b=e.target.closest("[data-ioc-remove]");if(!b)return;let items=[];try{items=JSON.parse(localStorage.getItem("msa-ioc-watchlist")||"[]");}catch{}items.splice(Number(b.dataset.iocRemove),1);localStorage.setItem("msa-ioc-watchlist",JSON.stringify(items));renderIocWatchlist();});
renderIocWatchlist();


async function loadOtxStatus(){
 const state=$("otxState"),summary=$("otxSummary");
 if(state){state.className="source-state";state.innerHTML='<i class="muted-dot"></i><span>'+(lang==="ar"?"جارٍ الاتصال":"Connecting")+'</span>';}
 if(summary){summary.replaceChildren();const b=document.createElement("b");b.textContent="AlienVault OTX";const s=document.createElement("span");s.textContent=lang==="ar"?"جارٍ جلب حالة مصدر التهديدات…":"Checking threat-intelligence source…";summary.append(b,s);}
 try{
  const response=await fetch("https://mohammed-al-safi-mcp.rswl09202.workers.dev/api/v1/otx/status",{headers:{Accept:"application/json"},cache:"no-store"});
  const payload=await response.json();
  if(!response.ok||!payload.data?.connected)throw new Error(payload.error?.message||("HTTP "+response.status));
  const d=payload.data;
  if(state){state.className="source-state";state.innerHTML='<i></i><span>'+(lang==="ar"?"متصل":"Connected")+'</span>';}
  if(summary){
   summary.replaceChildren();
   const b=document.createElement("b");b.textContent=lang==="ar"?"AlienVault OTX متصل":"AlienVault OTX connected";
   const s=document.createElement("span");
   s.textContent=lang==="ar"
    ? "اشتراكات النبضات: "+Number(d.pulseCount||0).toLocaleString("ar")+" · المؤشرات المتاحة ضمن النتائج: "+Number(d.indicatorCount||0).toLocaleString("ar")
    : "Subscribed pulses: "+Number(d.pulseCount||0).toLocaleString()+" · Indicators represented in returned pulses: "+Number(d.indicatorCount||0).toLocaleString();
   summary.append(b,s);
   if(d.latestUpdated){const small=document.createElement("small");small.textContent=(lang==="ar"?"آخر تحديث للمصدر: ":"Latest source update: ")+new Date(d.latestUpdated).toLocaleString(getDisplayLocale());summary.append(small);}
  }
 }catch(error){
  if(state){state.className="source-state key-state";state.innerHTML='<i class="muted-dot"></i><span>'+(lang==="ar"?"غير متصل":"Unavailable")+'</span>';}
  if(summary){summary.replaceChildren();const b=document.createElement("b");b.textContent="AlienVault OTX";const s=document.createElement("span");s.textContent=lang==="ar"?"لم يكتمل الربط بعد. أضف OTX_API_KEY كسرّ في Cloudflare Worker.":"Not connected yet. Add OTX_API_KEY as a Cloudflare Worker secret.";summary.append(b,s);}
  console.warn("AlienVault OTX status unavailable",error);
 }
}

async function loadOtxIndicators(){
 const node=$("otxIndicators");if(!node)return;
 const heading=lang==="ar"?"مؤشرات OTX الأخيرة":"Recent OTX indicators";
 node.replaceChildren();const b=document.createElement("b");b.textContent=heading;const loading=document.createElement("span");loading.textContent=lang==="ar"?"جارٍ تحميل المؤشرات من النبضات المشترَك بها…":"Loading indicators from subscribed pulses…";node.append(b,loading);
 try{
  const response=await fetch("https://mohammed-al-safi-mcp.rswl09202.workers.dev/api/v1/otx/indicators?limit=20",{headers:{Accept:"application/json"},cache:"no-store"});
  const payload=await response.json();
  if(!response.ok||!Array.isArray(payload.data))throw new Error(payload.error?.message||("HTTP "+response.status));
  node.replaceChildren();node.append(b);
  if(!payload.data.length){const empty=document.createElement("span");empty.textContent=lang==="ar"?"اتصال OTX يعمل، لكن لم تُرجع النبضات العشر الأخيرة مؤشرات قابلة للعرض.":"OTX is connected, but the latest ten subscribed pulses returned no displayable indicators.";node.append(empty);return;}
  const meta=document.createElement("small");meta.textContent=lang==="ar"?"تم جلب "+Number(payload.meta?.returned||payload.data.length).toLocaleString("ar")+" مؤشراً من "+Number(payload.meta?.pulsesChecked||0).toLocaleString("ar")+" نبضات.":"Loaded "+Number(payload.meta?.returned||payload.data.length).toLocaleString()+" indicators from "+Number(payload.meta?.pulsesChecked||0).toLocaleString()+" pulses.";node.append(meta);
  const list=document.createElement("div");list.className="otx-indicator-list";
  const uniqueIndicators=new Map();
  payload.data.forEach(item=>{
   const key=String(item.type||"unknown").trim().toLowerCase()+":"+String(item.indicator||"").trim().toLowerCase();
   const previous=uniqueIndicators.get(key);
   const currentTime=Date.parse(String(item.created||""))||0;
   const previousTime=Date.parse(String(previous?.created||""))||0;
   if(!previous||currentTime>=previousTime)uniqueIndicators.set(key,item);
  });
  const cleanIndicators=[...uniqueIndicators.values()].sort((a,b)=>(Date.parse(String(b.created||""))||0)-(Date.parse(String(a.created||""))||0));
  if(payload.meta?.duplicatesRemoved){const dedupeNote=document.createElement("small");dedupeNote.textContent=lang==="ar"?"تم إخفاء "+Number(payload.meta.duplicatesRemoved).toLocaleString("ar")+" مؤشراً مكرراً.":"Hidden "+Number(payload.meta.duplicatesRemoved).toLocaleString()+" duplicate indicators.";node.append(dedupeNote);}
  cleanIndicators.forEach(item=>{
   const row=document.createElement("article");row.className="otx-indicator-row";
   const value=document.createElement("code");value.textContent=String(item.indicator||"");
   const detail=document.createElement("span");detail.textContent=String(item.type||"unknown")+" · "+String(item.title||"OTX pulse");
   const actions=document.createElement("div");actions.className="otx-indicator-actions";
   const analyze=document.createElement("button");analyze.type="button";analyze.className="outline-button";analyze.textContent=lang==="ar"?"تحليل المؤشر":"Analyze indicator";
   const result=document.createElement("div");result.className="otx-analysis-result";result.hidden=true;result.setAttribute("aria-live","polite");
   analyze.addEventListener("click",async()=>{
    analyze.disabled=true;analyze.textContent=lang==="ar"?"جارٍ التحليل…":"Analyzing…";result.hidden=false;result.textContent=lang==="ar"?"جارٍ الاستعلام من OTX…":"Querying OTX…";
    try{
     const query=new URLSearchParams({type:String(item.type||""),indicator:String(item.indicator||""),...(item.pulseId?{pulse_id:String(item.pulseId)}:{})});
     const response=await fetch("https://mohammed-al-safi-mcp.rswl09202.workers.dev/api/v1/otx/analyze?"+query.toString(),{headers:{Accept:"application/json"},cache:"no-store"});
     const data=await response.json();
     if(!response.ok||!data.data)throw new Error(data.error?.message||("HTTP "+response.status));
     const d=data.data;result.replaceChildren();
     const heading=document.createElement("b");heading.textContent=lang==="ar"?"نتيجة تحليل OTX":"OTX analysis";
     const count=document.createElement("span");count.textContent=(lang==="ar"?"عدد نبضات التهديد المرتبطة: ":"Related threat pulses: ")+Number(d.pulseCount||0).toLocaleString(getDisplayLocale());result.append(heading,count);
     const classification=document.createElement("b");classification.textContent=d.classification==="reported_in_threat_intelligence"?(lang==="ar"?"التصنيف: مرصود في استخبارات التهديدات":"Classification: Reported in threat intelligence"):(lang==="ar"?"التصنيف: لا توجد مطابقة في نتيجة OTX":"Classification: No OTX match found");result.append(classification);
     if(d.sourcePulse?.link){const sourceLink=document.createElement("a");sourceLink.href=d.sourcePulse.link;sourceLink.target="_blank";sourceLink.rel="noopener noreferrer";sourceLink.textContent=(lang==="ar"?"فتح النبضة الأصلية: ":"Open original pulse: ")+String(d.sourcePulse.name||"OTX pulse");result.append(sourceLink);}
     if(Array.isArray(d.pulses)&&d.pulses.length){
      const pulseMap=new Map();
      d.pulses.forEach(p=>{
       const name=String(p.name||"OTX pulse").trim();
       const key=name.toLocaleLowerCase();
       const families=Array.isArray(p.malwareFamilies)?p.malwareFamilies.map(value=>String(value||"").trim()).filter(Boolean):[];
       const previous=pulseMap.get(key);
       if(previous)previous.families=[...new Set([...previous.families,...families])];
       else pulseMap.set(key,{name,families});
      });
      const ul=document.createElement("ul");
      [...pulseMap.values()].forEach(p=>{const li=document.createElement("li");li.textContent=p.name+(p.families.length?" · "+p.families.join(", "):"");ul.append(li);});
      result.append(ul);
     }
     else{const none=document.createElement("span");none.textContent=lang==="ar"?"لا توجد نبضات مرتبطة أعادها OTX لهذا المؤشر.":"OTX returned no related pulses for this indicator.";result.append(none);}
     const caveat=document.createElement("small");caveat.textContent=lang==="ar"?"هذه مطابقة استخباراتية وليست إثباتاً لاختراق جهاز. وعدم وجود مطابقة لا يعني أن المؤشر آمن.":"Threat-intelligence matches are not proof of compromise; no match does not mean an indicator is safe.";result.append(caveat);
    }catch(error){result.textContent=(lang==="ar"?"تعذر التحليل: ":"Analysis unavailable: ")+String(error.message||error);}
    finally{analyze.disabled=false;analyze.textContent=lang==="ar"?"إعادة التحليل":"Analyze again";}
   });
   actions.append(analyze);row.append(value,detail,actions,result);list.append(row);
  });
  node.append(list);
 }catch(error){node.replaceChildren();node.append(b);const message=document.createElement("span");message.textContent=lang==="ar"?"تعذر جلب مؤشرات OTX حالياً؛ تحقق من نشر Worker وصلاحية المفتاح.":"Could not retrieve OTX indicators. Check Worker deployment and API key permissions.";node.append(message);console.warn("OTX indicators unavailable",error);}
}

applyLanguage();
loadOtxStatus();
loadOtxIndicators();
loadGlobalThreats();
loadIraqAdvisories();
const initialTab=location.hash.slice(1);
setActiveTab(["overview","vulnerabilities","alerts","global-threats","cve-intelligence","ioc-lab","security-tools","sources","iraq-watch","methodology"].includes(initialTab)?initialTab:"overview");
loadKev();

/* GoatCounter visitor count: fetch JSON and render a native dark card (no iframe). */
(function () {
  var target = document.querySelector('#visitor-count');
  if (!target) return;
  target.textContent = t('visitorLoading');
  target.style.cssText = 'display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;min-height:116px;width:100%;box-sizing:border-box;padding:20px 16px;border:1px solid #29435f;border-radius:16px;background:linear-gradient(145deg,#17263a,#0d1929);color:#9fb5d2;text-align:center;overflow:hidden;';
  fetch('https://mohammedalsafi.goatcounter.com/counter/TOTAL.json', { credentials: 'omit', cache: 'no-store' })
    .then(function (response) {
      if (!response.ok) throw new Error('Counter request failed: ' + response.status);
      return response.json();
    })
    .then(function (data) {
      var label = document.createElement('span');
      label.textContent = t('visitorTotal');
      label.style.cssText = 'font-size:14px;color:#9fb5d2;letter-spacing:.3px;';
      var number = document.createElement('strong');
      number.textContent = data.count || '0';
      number.style.cssText = 'display:block;font-size:clamp(34px,7vw,48px);line-height:1.15;font-weight:800;letter-spacing:1px;color:#f2f7ff;font-variant-numeric:tabular-nums;text-shadow:0 0 18px rgba(80,170,255,.22);';
      var source = document.createElement('span');
      source.textContent = t('visitorUpdated');
      source.style.cssText = 'font-size:11px;color:#7189a8;';
      target.replaceChildren(label, number, source);
    })
    .catch(function (error) {
      target.textContent = t('visitorError');
      console.warn('GoatCounter count unavailable', error);
    });
})();

/* Cloudflare Workers AI chat widget */
(function(){
 const launch=$("cyberAiLauncher"),panel=$("cyberAiPanel"),close=$("cyberAiClose"),form=$("cyberAiForm"),input=$("cyberAiInput"),messagesNode=$("cyberAiMessages"),send=$("cyberAiSend");
 if(!launch||!panel||!form||!input||!messagesNode||!send)return;
 const history=[{role:"system",content:"Platform identity, developer, and official contact context: This website is Mohammed Al-Mousawi Cyber Intelligence (محمد الموسوي للاستخبارات السيبرانية), an independent public cyber threat intelligence platform created and developed by Mohammed Al-Mousawi (محمد الموسوي). If asked who Mohammed Al-Mousawi is, or who created/developed this platform, clearly say he is the platform's creator and developer. Do not confuse him with the AI assistant. Do not invent his biography, qualifications, employer, job title beyond developing this platform, or private details. The platform provides public cyber threat intelligence, CVE vulnerability tracking, CISA Known Exploited Vulnerabilities (KEV) tracking, security advisories, source links, and defensive cybersecurity awareness. Official public project and contact links: GitHub repository https://github.com/Moh07tt/a ; Instagram https://www.instagram.com/ms.cyberintel?evlk=ZnN1aHdveHgycXIy ; Facebook https://www.facebook.com/share/19VBGgcsnj/ ; Telegram https://t.me/QI19QI . If asked for the developer's social media, contact links, or official accounts, provide these exact links and state they are the public links displayed on the platform. Never claim that no official/public contact links exist. Do not invent email addresses, phone numbers, websites, or additional accounts. Distinguish the developer's public project links from private personal contact information. Reply in the user's language, Arabic or English."}];
 let welcomed=false;
 function addMessage(role,text){const node=document.createElement("div");node.className="cyber-ai-message "+role;node.textContent=text;messagesNode.append(node);messagesNode.scrollTop=messagesNode.scrollHeight;}
 launch.addEventListener("click",()=>{panel.hidden=false;if(!welcomed){welcomed=true;addMessage("assistant",lang==="ar"?"مرحباً بك. أنا المساعد الذكي المدمج في منصة الاستخبارات السيبرانية. أساعدك في تحليل الثغرات والتهديدات والتحقق من المصادر وتقديم إرشادات دفاعية بالعربية والإنجليزية. كيف أستطيع مساعدتك؟":"Welcome. I am the built-in assistant for this cyber intelligence platform. I help analyze vulnerabilities and threats, verify sources, and provide defensive guidance in Arabic and English. How can I help?");}input.focus();});
 close?.addEventListener("click",()=>{panel.hidden=true;});
 form.addEventListener("submit",async event=>{
  event.preventDefault();const question=input.value.trim();if(!question||send.disabled)return;
  addMessage("user",question);history.push({role:"user",content:question});input.value="";send.disabled=true;send.textContent=lang==="ar"?"جارٍ...":"...";
  const pending=document.createElement("div");pending.className="cyber-ai-message assistant";pending.textContent=lang==="ar"?"يفكر المساعد...":"Thinking...";messagesNode.append(pending);
  try{
   const response=await fetch("https://mohammed-al-safi-mcp.rswl09202.workers.dev/api/v1/ai/chat",{method:"POST",headers:{"Content-Type":"application/json","Accept":"application/json"},body:JSON.stringify({messages:history.slice(-8)})});
   const data=await response.json();pending.remove();
   if(!response.ok){throw new Error(data.error?.message||(response.status===429?(lang==="ar"?"وصلت إلى الحد اليومي.":"Daily limit reached."):"AI request failed."));}
   const answer=String(data.answer||"");history.push({role:"assistant",content:answer});addMessage("assistant",answer);
   if(data.sources){
    const s=data.sources;const stamp=s.retrievedAt?new Date(s.retrievedAt).toLocaleString(lang==="ar"?"ar-IQ":"en-US",{dateStyle:"medium",timeStyle:"short"}):"";
    const statusLabel=(v)=>{const ar={found:"تم العثور على سجل",listed:"مدرجة في الكتالوج",not_listed:"غير مدرجة في الكتالوج",not_found:"لم يعثر على سجل",unavailable:"غير متاح"};const en={found:"Record found",listed:"Listed in catalog",not_listed:"Not listed in catalog",not_found:"No record found",unavailable:"Unavailable"};const key=String(v||"").startsWith("upstream_")?"unavailable":String(v||"");return (lang==="ar"?ar[key]:en[key])||(lang==="ar"?"تعذر التحقق":"Verification unavailable");};
    const meta=document.createElement("div");meta.className="cyber-ai-message assistant";
    meta.innerHTML="";
    const heading=document.createElement("b");heading.textContent=lang==="ar"?"حالة المصادر الحية":"Live source status";meta.append(heading);
    const time=document.createElement("div");time.textContent=(lang==="ar"?"وقت جلب البيانات: ":"Retrieved at: ")+stamp;meta.append(time);
    if(s.nvdPublished){const published=document.createElement("div");published.textContent=(lang==="ar"?"تاريخ نشر NVD: ":"NVD published: ")+new Date(s.nvdPublished).toLocaleDateString(lang==="ar"?"ar-IQ":"en-US",{dateStyle:"medium"});meta.append(published);}
    if(s.nvdLastModified){const modified=document.createElement("div");modified.textContent=(lang==="ar"?"آخر تعديل في NVD: ":"NVD last modified: ")+new Date(s.nvdLastModified).toLocaleDateString(lang==="ar"?"ar-IQ":"en-US",{dateStyle:"medium"});meta.append(modified);}
    [[s.nvd,s.nvd?.status],[s.cisaKev,s.cisaKev?.status]].forEach(([source,status])=>{if(!source)return;const line=document.createElement("div");const link=document.createElement("a");link.href=source.url;link.target="_blank";link.rel="noopener noreferrer";link.textContent=source.name;line.append(link,document.createTextNode(" — "+statusLabel(status)));meta.append(line);});
    messagesNode.append(meta);messagesNode.scrollTop=messagesNode.scrollHeight;
   }
  }catch(error){pending.remove();addMessage("assistant",String(error.message||"Service unavailable."));}
  finally{send.disabled=false;send.textContent=lang==="ar"?"إرسال":"Send";input.focus();}
 });
})();
