export type CheckStatus = "pass" | "partial" | "fail";
export type OverallGrade = "pass" | "partial" | "vulnerable";

export interface DnsRecordCheck {
  protocol: "SPF" | "DMARC" | "DKIM";
  status: CheckStatus;
  headline: string;
  explanation: string;
  rawRecord: string | null;
  fixSnippet: string | null;
  fixNote: string | null;
}

export interface EmailSpoofReport {
  domain: string;
  checkedAt: string;
  isDemo?: boolean;
  overallGrade: OverallGrade;
  overallSummary: string;
  spf: DnsRecordCheck;
  dmarc: DnsRecordCheck;
  dkim: DnsRecordCheck;
}

interface CloudflareDohAnswer {
  name?: string;
  type?: number;
  TTL?: number;
  data?: string;
}

interface CloudflareDohResponse {
  Status?: number;
  Answer?: CloudflareDohAnswer[];
}

const COMMON_DKIM_SELECTORS = [
  "google",
  "selector1",
  "selector2",
  "default",
  "k1",
  "s1",
  "s2",
  "dkim",
  "mail",
  "pm",
  "fm1",
  "protonmail",
  "zoho",
] as const;

/**
 * Normalize user input (bare domain, URL, or email address) into a clean hostname.
 * Returns null if invalid.
 */
export function normalizeDomain(input: string): string | null {
  let value = input.trim().toLowerCase();
  if (!value) return null;

  // Allow users to paste an email address like billing@acme.co.uk
  if (value.includes("@")) {
    const parts = value.split("@");
    value = parts[parts.length - 1] ?? "";
  }

  // Strip protocol, path, query, port
  value = value.replace(/^https?:\/\//, "");
  value = value.split(/[/?#]/)[0] ?? "";
  value = value.split(":")[0] ?? "";
  value = value.replace(/^www\./, "");
  value = value.replace(/\.+$/, "");

  // Basic RFC-safe hostname validation (requires at least one dot and valid TLD)
  const hostnameRegex =
    /^(?=.{3,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;
  if (!hostnameRegex.test(value)) {
    return null;
  }
  return value;
}

function unquoteTxtData(raw: string): string {
  // Cloudflare DoH returns TXT chunks quoted like "\"v=spf1 \" \"include:...\""
  const trimmed = raw.trim();
  if (trimmed.startsWith('"') && trimmed.endsWith('"')) {
    return trimmed
      .replace(/"\s+"/g, "")
      .replace(/^"/, "")
      .replace(/"$/, "")
      .replace(/\\"/g, '"');
  }
  return trimmed;
}

async function queryTxtRecords(
  name: string,
  signal: AbortSignal,
): Promise<{ status: number; records: string[] }> {
  const url = `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(
    name,
  )}&type=TXT`;
  const res = await fetch(url, {
    headers: { Accept: "application/dns-json" },
    signal,
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`DNS lookup failed with HTTP ${res.status}`);
  }

  const json = (await res.json()) as CloudflareDohResponse;
  const status = typeof json.Status === "number" ? json.Status : 0;
  const records = (json.Answer ?? [])
    .filter((a) => a.type === 16 && typeof a.data === "string")
    .map((a) => unquoteTxtData(a.data as string));

  return { status, records };
}

function evaluateSpf(domain: string, records: string[]): DnsRecordCheck {
  const spfRecords = records.filter((r) => /^v=spf1(\s|$)/i.test(r.trim()));

  if (spfRecords.length === 0) {
    return {
      protocol: "SPF",
      status: "fail",
      headline: "No SPF record found",
      explanation:
        "Without an SPF record, receiving mail servers don't know which servers are allowed to send email for your domain.",
      rawRecord: null,
      fixSnippet: `Type: TXT  |  Host: @  |  Value: v=spf1 include:_spf.google.com ~all`,
      fixNote:
        "Replace include:_spf.google.com with your actual email provider's SPF include (e.g. spf.protection.outlook.com for Microsoft 365).",
    };
  }

  if (spfRecords.length > 1) {
    return {
      protocol: "SPF",
      status: "fail",
      headline: "Multiple SPF records detected (broken)",
      explanation:
        "DNS only allows a single v=spf1 record per domain. Having more than one causes receiving mail servers to ignore SPF completely.",
      rawRecord: spfRecords.join("\n"),
      fixSnippet: `Merge all mechanisms into ONE TXT record at @ starting with v=spf1 and ending with -all (or ~all).`,
      fixNote: "Delete the duplicate TXT record after combining the includes.",
    };
  }

  const record = spfRecords[0];
  if (/\s-all(\s|$)/i.test(record)) {
    return {
      protocol: "SPF",
      status: "pass",
      headline: "Strict SPF policy active (-all)",
      explanation:
        "Your domain explicitly lists authorized mail senders and tells recipients to reject unauthorized servers.",
      rawRecord: record,
      fixSnippet: null,
      fixNote: null,
    };
  }

  if (/\s~all(\s|$)/i.test(record)) {
    return {
      protocol: "SPF",
      status: "partial",
      headline: "Soft-fail SPF active (~all)",
      explanation:
        "Authorized senders are listed, but unauthorized mail is only soft-marked (~all) rather than strictly rejected. Paired with DMARC p=reject this is solid; otherwise consider tightening to -all.",
      rawRecord: record,
      fixSnippet: record.replace(/~all/i, "-all"),
      fixNote:
        "Test that all your invoicing, CRM, and newsletter tools are included before switching ~all to -all.",
    };
  }

  if (/\s\+all(\s|$)/i.test(record) || /\s\?all(\s|$)/i.test(record)) {
    return {
      protocol: "SPF",
      status: "fail",
      headline: "Permissive SPF record (+all or ?all)",
      explanation:
        "Your SPF record currently permits any server on the internet to send email as your domain, offering no spoofing protection.",
      rawRecord: record,
      fixSnippet: record.replace(/[+?]all/i, "-all"),
      fixNote: "Change +all / ?all to ~all first, then -all once verified.",
    };
  }

  return {
    protocol: "SPF",
    status: "partial",
    headline: "SPF record found (missing explicit all qualifier)",
    explanation:
      "An SPF record exists, but it does not end with -all or ~all to tell receivers how to handle unlisted senders.",
    rawRecord: record,
    fixSnippet: `${record} ~all`,
    fixNote: `Add ~all (or -all) to the end of your SPF record on ${domain}.`,
  };
}

function evaluateDmarc(domain: string, records: string[]): DnsRecordCheck {
  const dmarcRecord = records.find((r) => /^v=DMARC1\s*;/i.test(r.trim()));

  if (!dmarcRecord) {
    return {
      protocol: "DMARC",
      status: "fail",
      headline: "No DMARC record found",
      explanation:
        "This is the biggest spoofing gap. Without DMARC, scammers can forge emails pretending to be your company and many inboxes will still deliver them.",
      rawRecord: null,
      fixSnippet: `Type: TXT  |  Host: _dmarc  |  Value: v=DMARC1; p=quarantine; pct=100; adkim=r; aspf=r;`,
      fixNote:
        "Start with p=none (plus rua=mailto:dmarc@yourdomain) for 1–2 weeks to check legitimate senders, then move to p=quarantine and finally p=reject.",
    };
  }

  const pMatch = dmarcRecord.match(/(?:^|;\s*)p\s*=\s*(none|quarantine|reject)/i);
  const policy = pMatch?.[1]?.toLowerCase();

  if (policy === "reject") {
    return {
      protocol: "DMARC",
      status: "pass",
      headline: "Strict DMARC enforcement (p=reject)",
      explanation:
        "Receiving mail servers are instructed to block spoofed emails claiming to be from your domain outright.",
      rawRecord: dmarcRecord,
      fixSnippet: null,
      fixNote: null,
    };
  }

  if (policy === "quarantine") {
    return {
      protocol: "DMARC",
      status: "partial",
      headline: "DMARC set to quarantine (p=quarantine)",
      explanation:
        "Forged emails are pushed toward spam folders, which is much better than nothing—upgrading to p=reject stops them from arriving at all.",
      rawRecord: dmarcRecord,
      fixSnippet: dmarcRecord.replace(/p\s*=\s*quarantine/i, "p=reject"),
      fixNote: `Once you're sure legitimate mail passes cleanly on ${domain}, change p=quarantine to p=reject.`,
    };
  }

  return {
    protocol: "DMARC",
    status: "fail",
    headline: "DMARC is in monitor-only mode (p=none)",
    explanation:
      "A DMARC record exists, but p=none tells inboxes to take ZERO action against spoofed emails. Attackers can still impersonate your domain freely.",
    rawRecord: dmarcRecord,
    fixSnippet: dmarcRecord.replace(/p\s*=\s*none/i, "p=quarantine"),
    fixNote:
      "Move from p=none to p=quarantine, then p=reject once your mail providers pass SPF/DKIM.",
  };
}

function evaluateDkim(
  domain: string,
  found: Array<{ selector: string; record: string }>,
): DnsRecordCheck {
  if (found.length > 0) {
    const first = found[0];
    const selectorsList = found.map((f) => f.selector).join(", ");
    return {
      protocol: "DKIM",
      status: "pass",
      headline: `DKIM public key detected (selector: ${selectorsList})`,
      explanation:
        "Your domain publishes cryptographic DKIM keys so receiving servers can verify emails were genuinely signed by your mail provider and not tampered with.",
      rawRecord: `${first.selector}._domainkey.${domain} → ${first.record.slice(0, 140)}${first.record.length > 140 ? "…" : ""}`,
      fixSnippet: null,
      fixNote: null,
    };
  }

  return {
    protocol: "DKIM",
    status: "partial",
    headline: "No common DKIM selector auto-detected",
    explanation:
      "We checked 13 common selectors (Google, Microsoft 365, Fastmail, Proton, Zoho, Postmark, Mailchimp). Your provider may use a custom selector name—or DKIM may not be turned on yet.",
    rawRecord: null,
    fixSnippet: `Check your email provider's admin panel (Google Workspace, Microsoft 365, Fastmail, etc.) → Authenticate email / DKIM signing → verify it shows "Active".`,
    fixNote:
      "You can also send a test email to a Gmail account, click 'Show original', and confirm DKIM shows PASS.",
  };
}

function computeOverallGrade(
  spf: DnsRecordCheck,
  dmarc: DnsRecordCheck,
  dkim: DnsRecordCheck,
): { overallGrade: OverallGrade; overallSummary: string } {
  if (dmarc.status === "fail" || spf.status === "fail") {
    return {
      overallGrade: "vulnerable",
      overallSummary:
        "Strangers can likely forge emails that appear to come from this domain. Adding SPF and enforcing DMARC (p=quarantine or p=reject) closes this gap.",
    };
  }
  if (dmarc.status === "pass" && (spf.status === "pass" || spf.status === "partial")) {
    return {
      overallGrade: dkim.status === "pass" && spf.status === "pass" ? "pass" : "partial",
      overallSummary:
        dkim.status === "pass" && spf.status === "pass"
          ? "Strong anti-spoofing posture: SPF, strict DMARC (p=reject), and DKIM are all active."
          : "Solid protection with strict DMARC (p=reject). Review the minor note(s) below to tighten SPF or verify your DKIM selector.",
    };
  }
  return {
    overallGrade: "partial",
    overallSummary:
      "Basic protections are in place, but spoofing defenses aren't fully locked down yet. Tightening DMARC to p=reject will give you full coverage.",
  };
}

/**
 * Runs a real, browser-side DNS-over-HTTPS check against Cloudflare (1.1.1.1).
 * No domain query is ever sent to preparingforai.net.
 */
export async function checkEmailSpoofability(
  rawInput: string,
): Promise<EmailSpoofReport> {
  const domain = normalizeDomain(rawInput);
  if (!domain) {
    throw new Error(
      "Please enter a valid domain name such as yourcompany.co.uk or example.com.",
    );
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const [rootRes, dmarcRes, ...dkimResults] = await Promise.all([
      queryTxtRecords(domain, controller.signal),
      queryTxtRecords(`_dmarc.${domain}`, controller.signal),
      ...COMMON_DKIM_SELECTORS.map(async (selector): Promise<{ selector: string; record: string } | null> => {
        try {
          const res = await queryTxtRecords(
            `${selector}._domainkey.${domain}`,
            controller.signal,
          );
          const rec = res.records.find(
            (r) => /v=DKIM1/i.test(r) || /\bp=[A-Za-z0-9+/=]{20,}/.test(r),
          );
          return rec ? { selector, record: rec } : null;
        } catch {
          return null;
        }
      }),
    ]);

    // Status 3 = NXDOMAIN (domain does not exist)
    if (rootRes.status === 3) {
      throw new Error(
        `The domain "${domain}" does not appear to exist in public DNS (NXDOMAIN). Double-check the spelling.`,
      );
    }

    const spf = evaluateSpf(domain, rootRes.records);
    const dmarc = evaluateDmarc(domain, dmarcRes.records);
    const foundDkim: Array<{ selector: string; record: string }> = [];
    for (const item of dkimResults) {
      if (item !== null) {
        foundDkim.push(item);
      }
    }
    const dkim = evaluateDkim(domain, foundDkim);
    const { overallGrade, overallSummary } = computeOverallGrade(
      spf,
      dmarc,
      dkim,
    );

    return {
      domain,
      checkedAt: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
      overallGrade,
      overallSummary,
      spf,
      dmarc,
      dkim,
    };
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new Error(
        "The DNS lookup timed out. Check your internet connection or try again in a moment.",
      );
    }
    throw err instanceof Error
      ? err
      : new Error("Unable to reach Cloudflare DNS-over-HTTPS from your browser.");
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Built-in example reports so visitors without a business domain can still
 * see what Vulnerable, Partial, and Pass results look like.
 */
export const DEMO_DNS_REPORTS: Record<string, EmailSpoofReport> = {
  "vulnerable-biz.example": {
    domain: "vulnerable-biz.example",
    checkedAt: "Example",
    isDemo: true,
    overallGrade: "vulnerable",
    overallSummary:
      "Strangers can likely forge emails that appear to come from this domain. Adding SPF and enforcing DMARC (p=quarantine or p=reject) closes this gap.",
    spf: {
      protocol: "SPF",
      status: "fail",
      headline: "No SPF record found",
      explanation:
        "Without an SPF record, receiving mail servers don't know which servers are allowed to send email for this domain.",
      rawRecord: null,
      fixSnippet:
        "Type: TXT  |  Host: @  |  Value: v=spf1 include:_spf.google.com ~all",
      fixNote:
        "Replace include:_spf.google.com with your actual email provider's SPF include.",
    },
    dmarc: {
      protocol: "DMARC",
      status: "fail",
      headline: "No DMARC record found",
      explanation:
        "Scammers can send spoofed invoices claiming to come from this domain and land straight in client inboxes.",
      rawRecord: null,
      fixSnippet:
        "Type: TXT  |  Host: _dmarc  |  Value: v=DMARC1; p=quarantine; pct=100;",
      fixNote: "Upgrade to p=reject after verifying legitimate mail flows.",
    },
    dkim: {
      protocol: "DKIM",
      status: "partial",
      headline: "No common DKIM selector auto-detected",
      explanation:
        "Turn on DKIM signing in your mail provider's admin console so outgoing mail is cryptographically signed.",
      rawRecord: null,
      fixSnippet:
        "Enable DKIM signing in Google Workspace, Microsoft 365, or your mail host and publish the provided TXT/CNAME record.",
      fixNote: null,
    },
  },
  "partial-agency.example": {
    domain: "partial-agency.example",
    checkedAt: "Example",
    isDemo: true,
    overallGrade: "partial",
    overallSummary:
      "Basic protections are in place, but DMARC is only set to quarantine rather than full rejection.",
    spf: {
      protocol: "SPF",
      status: "partial",
      headline: "Soft-fail SPF active (~all)",
      explanation:
        "Authorized senders are listed, with unauthorized mail soft-marked (~all).",
      rawRecord: "v=spf1 include:_spf.google.com ~all",
      fixSnippet: "v=spf1 include:_spf.google.com -all",
      fixNote: "Tighten ~all to -all once all legitimate senders are listed.",
    },
    dmarc: {
      protocol: "DMARC",
      status: "partial",
      headline: "DMARC set to quarantine (p=quarantine)",
      explanation:
        "Forged emails are pushed toward spam folders—upgrading to p=reject blocks them outright.",
      rawRecord: "v=DMARC1; p=quarantine; pct=100; rua=mailto:dmarc@partial-agency.example",
      fixSnippet:
        "v=DMARC1; p=reject; pct=100; rua=mailto:dmarc@partial-agency.example",
      fixNote: "Switch p=quarantine to p=reject once reports look clean.",
    },
    dkim: {
      protocol: "DKIM",
      status: "pass",
      headline: "DKIM public key detected (selector: google)",
      explanation: "Outgoing emails are cryptographically signed via Google Workspace.",
      rawRecord: "google._domainkey.partial-agency.example → v=DKIM1; k=rsa; p=MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8A…",
      fixSnippet: null,
      fixNote: null,
    },
  },
  "locked-down.example": {
    domain: "locked-down.example",
    checkedAt: "Example",
    isDemo: true,
    overallGrade: "pass",
    overallSummary:
      "Strong anti-spoofing posture: SPF, strict DMARC (p=reject), and DKIM are all active.",
    spf: {
      protocol: "SPF",
      status: "pass",
      headline: "Strict SPF policy active (-all)",
      explanation:
        "Only authorized mail servers can send for this domain; all others are explicitly rejected.",
      rawRecord: "v=spf1 include:_spf.google.com -all",
      fixSnippet: null,
      fixNote: null,
    },
    dmarc: {
      protocol: "DMARC",
      status: "pass",
      headline: "Strict DMARC enforcement (p=reject)",
      explanation:
        "Receiving mail servers block forged emails claiming to be from this domain.",
      rawRecord: "v=DMARC1; p=reject; pct=100; adkim=s; aspf=s;",
      fixSnippet: null,
      fixNote: null,
    },
    dkim: {
      protocol: "DKIM",
      status: "pass",
      headline: "DKIM public key detected (selector: selector1)",
      explanation: "Cryptographic DKIM signing is published and verifiable.",
      rawRecord: "selector1._domainkey.locked-down.example → v=DKIM1; k=rsa; p=MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQ…",
      fixSnippet: null,
      fixNote: null,
    },
  },
};
