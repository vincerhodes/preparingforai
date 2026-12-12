export type Audience = "personal" | "parents" | "business";
export type Sprint = "quick" | "weekend" | "business";
export type PriorityLevel = "p1" | "p2" | "p3";
export type PrepTabId =
  | "checklist"
  | "triage"
  | "guides"
  | "templates"
  | "email-check";
export type PlatformId =
  | "google"
  | "apple"
  | "microsoft"
  | "whatsapp"
  | "registrars";
export type TemplateId =
  | "safeword"
  | "wire-sop"
  | "voicemail"
  | "checklist-export";
export type TriageAnswerValue = "yes" | "no" | "unsure";

export interface EpisodeLink {
  slug: string;
  title: string;
  label: string;
}

export interface ChecklistItem {
  id: string;
  title: string;
  summary: string;
  priority: PriorityLevel;
  audiences: Audience[];
  sprint: Sprint;
  minutes: number;
  whyItMatters: string;
  guideLink?: {
    platformId: PlatformId;
    label: string;
  };
  templateLink?: {
    templateId: TemplateId;
    label: string;
  };
  toolLink?: {
    tabId: "email-check";
    label: string;
  };
  episodeLink?: EpisodeLink;
}

export interface TriageQuestion {
  id: string;
  prompt: string;
  helpText: string;
  riskWhen: TriageAnswerValue[];
  checklistItemId: string;
  guidePlatformId?: PlatformId;
  templateId?: TemplateId;
  toolTabId?: "email-check";
  fixTitle: string;
  fixReason: string;
  weight: number;
}

export interface TriageRecommendation {
  questionId: string;
  fixTitle: string;
  fixReason: string;
  checklistItemId: string;
  guidePlatformId?: PlatformId;
  templateId?: TemplateId;
  toolTabId?: "email-check";
  severity: "high" | "medium";
}

export interface PlatformGuideSection {
  heading: string;
  steps: string[];
}

export interface PlatformGuide {
  id: PlatformId;
  name: string;
  shortLabel: string;
  lastVerified: string;
  officialUrl: string;
  officialUrlLabel: string;
  summary: string;
  sections: PlatformGuideSection[];
  gotchaTitle: string;
  gotchaBody: string;
}

export interface PrintPayload {
  title: string;
  subtitle: string;
  markdown: string;
  kind: "safeword" | "wire-sop" | "voicemail" | "checklist";
  safeWordData?: {
    codeword: string;
    primaryName: string;
    primaryPhone: string;
    backupName: string;
    backupPhone: string;
  };
  checklistItems?: {
    priorityLabel: string;
    items: Array<{
      title: string;
      summary: string;
      minutes: number;
      checked: boolean;
    }>;
  }[];
}

export interface PrepPersistedState {
  checkedIds: string[];
  triageAnswers: Record<string, TriageAnswerValue>;
}

export const PREP_STORAGE_KEY = "preparingforai-prep-kit-v1";

export const AUDIENCE_LABELS: Record<Audience, string> = {
  personal: "Personal",
  parents: "Older Parents",
  business: "Small Business",
};

export const SPRINT_LABELS: Record<Sprint, string> = {
  quick: "15-Min Quick Wins",
  weekend: "Weekend Lockdown",
  business: "Business & Domain",
};

export const PRIORITY_META: Record<
  PriorityLevel,
  { label: string; badge: string; description: string }
> = {
  p1: {
    label: "Priority 1: Do This Week",
    badge: "Do First",
    description:
      "Lock down the master keys (primary email, passkeys, family callback rule) that stop cascading takeovers.",
  },
  p2: {
    label: "Priority 2: Weekend Lockdown",
    badge: "High Impact",
    description:
      "Close recovery backdoors, shrink your public audio footprint, and remove credential reuse.",
  },
  p3: {
    label: "Priority 3: Business & Ongoing Hygiene",
    badge: "Important",
    description:
      "Harden business email domains, payment approvals, and everyday verification habits.",
  },
};

export const CHECKLIST_ITEMS: ChecklistItem[] = [
  {
    id: "email-passkey",
    title: "Put a passkey or hardware key on your primary email",
    summary:
      "Lock your main Google, Apple, or Microsoft inbox behind phishing-resistant sign-in first.",
    priority: "p1",
    audiences: ["personal", "parents", "business"],
    sprint: "quick",
    minutes: 5,
    whyItMatters:
      "Your primary email is the master reset key for almost every other account you own. Real-time AI phishing kits can steal passwords and even 6-digit codes in milliseconds, but passkeys and hardware security keys are cryptographically bound to the real domain and refuse to sign in on lookalike sites.",
    guideLink: {
      platformId: "google",
      label: "Open Google / Apple / Microsoft click-paths",
    },
    episodeLink: {
      slug: "s4-2026-10-26-cybersecurity-chernobyl-how-ai-broke-php-w",
      title: "Cybersecurity Chernobyl",
      label: "Hear us unpack AI-driven cyberattacks",
    },
  },
  {
    id: "remove-sms-recovery",
    title: "Remove legacy SMS text codes as an account recovery method",
    summary:
      "Uncheck your phone number from recovery/2FA on email and banking so attackers cannot downgrade your security.",
    priority: "p1",
    audiences: ["personal", "parents", "business"],
    sprint: "weekend",
    minutes: 8,
    whyItMatters:
      "Security is only as strong as the weakest 'Try another way' recovery option. Even if you use a passkey, leaving SMS recovery active lets a SIM swapper or real-time phishing proxy trigger a texted reset code and walk straight past your stronger lock.",
    guideLink: {
      platformId: "google",
      label: "Step-by-step SMS removal guides",
    },
  },
  {
    id: "family-safeword",
    title: "Agree on a family safe-word and the 'hang up & call back' rule",
    summary:
      "Set one private spoken codeword for urgent calls asking for money, gift cards, or login codes.",
    priority: "p1",
    audiences: ["personal", "parents"],
    sprint: "quick",
    minutes: 5,
    whyItMatters:
      "Modern AI can clone a recognizable voice from 3–10 seconds of audio pulled from voicemail greetings, podcasts, or social videos, and caller ID is trivial to spoof. A pre-agreed safe-word—plus the habit of hanging up and calling back on a saved number—defeats voice-clone emergency scams instantly.",
    templateLink: {
      templateId: "safeword",
      label: "Print the Family Safe-Word Card",
    },
    episodeLink: {
      slug: "s2-2024-12-17-voice-cloning-artists-against-ai-ai-jesus",
      title: "Voice Cloning, Artists Against AI & AI Jesus",
      label: "Hear us discuss voice cloning risks",
    },
  },
  {
    id: "password-manager",
    title: "Move email, banking, and shopping logins into a password manager",
    summary:
      "Use a unique generated password on every site and let browser/manager autofill act as a phishing detector.",
    priority: "p1",
    audiences: ["personal", "parents", "business"],
    sprint: "weekend",
    minutes: 15,
    whyItMatters:
      "When one small site gets breached, automated bots test that email/password pair everywhere within minutes. Just as importantly, a password manager only autofills on the exact legitimate domain—if it refuses to autofill on a convincing login link, that's your early warning that you're on a phishing page.",
  },
  {
    id: "domain-registrar-lock",
    title: "Lock down your domain registrar with passkey/TOTP & transfer lock",
    summary:
      "Protect Cloudflare, Porkbun, GoDaddy, or Namecheap with phishing-resistant 2FA and domain transfer lock.",
    priority: "p1",
    audiences: ["business"],
    sprint: "business",
    minutes: 6,
    whyItMatters:
      "If an attacker hijacks your domain registrar, they can silently reroute your company email, spin up valid SSL certificates, and impersonate your business to clients and banks. Locking the registrar with hardware keys/passkeys and Registrar Lock closes one of the highest-impact small-business takeover vectors.",
    guideLink: {
      platformId: "registrars",
      label: "Open Domain Registrar guide",
    },
    episodeLink: {
      slug: "s3-2026-04-22-inflection-point-claude-mythos-cybersecuri",
      title: "Inflection Point: Claude Mythos & Cybersecurity Shocks",
      label: "Hear us unpack frontier AI cyber shocks",
    },
  },
  {
    id: "wire-vendor-sop",
    title: "Require phone callback on a known number for bank or vendor changes",
    summary:
      "Adopt a strict one-page rule: never update supplier bank details or send urgent wires from an email or voice message alone.",
    priority: "p1",
    audiences: ["business"],
    sprint: "quick",
    minutes: 5,
    whyItMatters:
      "AI-written Business Email Compromise (BEC) emails no longer have obvious spelling mistakes—and attackers now pair forged invoices with a cloned voice message from 'the boss'. A written policy requiring an out-of-band callback to a pre-recorded number stops the fraud before money leaves.",
    templateLink: {
      templateId: "wire-sop",
      label: "Copy / print the Wire & Vendor SOP",
    },
  },
  {
    id: "default-voicemail",
    title: "Switch your voicemail greeting to the generic carrier default",
    summary:
      "Replace long spoken voicemail greetings so strangers calling your number cannot harvest clean audio to clone your voice.",
    priority: "p2",
    audiences: ["personal", "parents", "business"],
    sprint: "quick",
    minutes: 3,
    whyItMatters:
      "Scammers don't need a podcast to clone your voice—calling your number and recording a 10-second custom voicemail greeting gives them clean, quiet speech. Switching to the carrier's automated greeting removes the easiest free audio sample.",
    templateLink: {
      templateId: "voicemail",
      label: "See the Voicemail Reset Script",
    },
    episodeLink: {
      slug: "s2-2024-12-24-christmas-special-voice-clones-artificial",
      title: "Christmas Special: Voice Clones & Artificial Elves",
      label: "Hear our live voice-cloning test",
    },
  },
  {
    id: "backup-codes-offline",
    title: "Print and store one-time recovery codes offline",
    summary:
      "Download 10 one-time backup codes for your core accounts and keep a printed copy in a safe spot at home.",
    priority: "p2",
    audiences: ["personal", "parents", "business"],
    sprint: "weekend",
    minutes: 10,
    whyItMatters:
      "The biggest fear people have when removing SMS recovery is getting permanently locked out if they lose their phone. Printed one-time backup codes (plus a second registered device or hardware key) give you a rock-solid recovery path that a remote hacker cannot intercept.",
    guideLink: {
      platformId: "google",
      label: "Where to download backup codes",
    },
  },
  {
    id: "whatsapp-pin",
    title: "Turn on WhatsApp Two-Step Verification PIN & Silence Unknown Callers",
    summary:
      "Add a 6-digit registration PIN and mute unknown international/scam calls inside WhatsApp.",
    priority: "p2",
    audiences: ["personal", "parents"],
    sprint: "quick",
    minutes: 3,
    whyItMatters:
      "WhatsApp account hijacking is one of the fastest ways scammers message elderly parents pretending to be a family member in distress. A 6-digit Two-Step Verification PIN prevents anyone from moving your number to a new device even if they trick you into sharing an SMS code.",
    guideLink: {
      platformId: "whatsapp",
      label: "Open WhatsApp click-path",
    },
  },
  {
    id: "carrier-port-pin",
    title: "Enable SIM-swap / number-port lock with your mobile carrier",
    summary:
      "Turn on Number Lock or Account Transfer PIN in your mobile provider's app so your phone number cannot be ported away.",
    priority: "p2",
    audiences: ["personal", "parents", "business"],
    sprint: "weekend",
    minutes: 10,
    whyItMatters:
      "Even after you remove SMS recovery from your main email, banks and government portals still text one-time codes. Enabling carrier-level Number Lock / Port-Out PIN stops social engineers from transferring your phone line to a SIM card they control.",
  },
  {
    id: "email-spf-dmarc",
    title: "Check your business domain for SPF, DMARC (p=reject), and DKIM",
    summary:
      "Verify that strangers cannot send forged emails that look like they came from your company domain.",
    priority: "p3",
    audiences: ["business"],
    sprint: "business",
    minutes: 10,
    whyItMatters:
      "Without a strict DMARC policy (p=reject) and SPF record, anyone on the internet can send phishing invoices pretending to be billing@yourdomain.com and land straight in your clients' inboxes. Checking takes 10 seconds directly from your browser.",
    toolLink: {
      tabId: "email-check",
      label: "Run the live Email Spoof Check",
    },
  },
  {
    id: "audit-browser-agents",
    title: "Audit browser extensions and AI agent permissions",
    summary:
      "Remove unused Chrome/Edge extensions and never grant autonomous browser agents logged-in banking or admin sessions.",
    priority: "p3",
    audiences: ["personal", "business"],
    sprint: "weekend",
    minutes: 8,
    whyItMatters:
      "AI agents operating inside browsers can be hijacked by hidden prompt-injection text embedded in emails, PDFs, or web pages. Keep autonomous tools in a separate browser profile away from your password manager, primary email, and financial accounts.",
    episodeLink: {
      slug: "s3-2026-09-07-gpt-6-astra-agentic-browsers-agi-by-christ",
      title: "GPT-6 Astra & Agentic Browsers",
      label: "Hear our take on agentic browser risks",
    },
  },
  {
    id: "update-public-facing",
    title: "Patch public websites, WordPress/PHP plugins, and remote logins",
    summary:
      "Enable automatic security updates and close unused admin portals or VPN endpoints exposed to the public internet.",
    priority: "p3",
    audiences: ["business"],
    sprint: "business",
    minutes: 15,
    whyItMatters:
      "Automated AI scanners now find and weaponize known vulnerabilities in exposed CMS plugins, PHP apps, and forgotten admin panels within hours of disclosure. Turning on automatic updates and disabling unused public endpoints eliminates the lowest-hanging targets.",
    episodeLink: {
      slug: "s4-2026-10-26-cybersecurity-chernobyl-how-ai-broke-php-w",
      title: "Cybersecurity Chernobyl",
      label: "Hear how AI accelerated automated scanning",
    },
  },
  {
    id: "parent-scam-rehearsal",
    title: "Walk through a 2-minute scam rehearsal with older parents",
    summary:
      "Put the Safe-Word Card on the fridge and agree: real banks and family members never mind if you hang up and call back.",
    priority: "p3",
    audiences: ["parents"],
    sprint: "quick",
    minutes: 5,
    whyItMatters:
      "Scammers rely on urgency, panic, and politeness ('don't hang up or your grandson goes to jail'). Having one calm, non-judgmental conversation ahead of time gives parents explicit permission to hang up on anyone pressuring them.",
    templateLink: {
      templateId: "safeword",
      label: "Customize & print the Fridge Card",
    },
  },
];

export const TRIAGE_QUESTIONS: TriageQuestion[] = [
  {
    id: "q-sms-recovery",
    prompt: "Is your phone number still enabled as a recovery or 2FA option on your main email?",
    helpText:
      "Think of Gmail, Apple iCloud, or Outlook — if clicking 'Try another way' can text you a code, answer Yes.",
    riskWhen: ["yes", "unsure"],
    checklistItemId: "remove-sms-recovery",
    guidePlatformId: "google",
    fixTitle: "Lock primary email with a passkey & disable SMS recovery",
    fixReason:
      "Your inbox is the master reset key for every other account; removing SMS fallback blocks SIM swaps and real-time phishing proxies.",
    weight: 100,
  },
  {
    id: "q-password-reuse",
    prompt: "Do you reuse any password across email, shopping, or banking sites?",
    helpText:
      "Even slight variations (like adding '2026!' at the end) count as reuse against automated cracking.",
    riskWhen: ["yes", "unsure"],
    checklistItemId: "password-manager",
    fixTitle: "Move core logins into a password manager",
    fixReason:
      "Stops leaked passwords from cascading across accounts and uses domain-bound autofill to spot lookalike phishing pages automatically.",
    weight: 90,
  },
  {
    id: "q-safeword",
    prompt: "Do you and your family have a pre-agreed spoken safe-word for urgent calls?",
    helpText:
      "Especially important if you have older parents or relatives who might answer an urgent call from 'you'.",
    riskWhen: ["no", "unsure"],
    checklistItemId: "family-safeword",
    templateId: "safeword",
    fixTitle: "Set up a Family Safe-Word Card & callback habit",
    fixReason:
      "Takes 5 minutes and completely neutralizes AI voice-clone and spoofed caller-ID emergency scams.",
    weight: 85,
  },
  {
    id: "q-voicemail",
    prompt: "Does your mobile voicemail play a recording of your own voice?",
    helpText:
      "Custom greetings ('Hi, you've reached Sarah...') give scammers clean speech audio to clone.",
    riskWhen: ["yes", "unsure"],
    checklistItemId: "default-voicemail",
    templateId: "voicemail",
    fixTitle: "Switch your voicemail to the generic carrier greeting",
    fixReason:
      "Removes the easiest public 10-second voice sample anyone can record just by calling your number.",
    weight: 70,
  },
  {
    id: "q-business-domain",
    prompt: "Do you run a business or freelance domain that hasn't been checked for DMARC/SPF?",
    helpText:
      "If you send client invoices from a custom domain (like you@yourcompany.com), answer Yes or Not sure.",
    riskWhen: ["yes", "unsure"],
    checklistItemId: "email-spf-dmarc",
    toolTabId: "email-check",
    fixTitle: "Run the Email Spoof Check & add a Wire Callback SOP",
    fixReason:
      "Verifies strangers cannot forge emails from your company domain and protects urgent invoice payments.",
    weight: 80,
  },
];

export function computeTriageRecommendations(
  answers: Record<string, TriageAnswerValue>,
): TriageRecommendation[] {
  const flagged = TRIAGE_QUESTIONS.filter((q) => {
    const val = answers[q.id];
    return val !== undefined && q.riskWhen.includes(val);
  }).sort((a, b) => b.weight - a.weight);

  return flagged.slice(0, 3).map((q, idx) => ({
    questionId: q.id,
    fixTitle: q.fixTitle,
    fixReason: q.fixReason,
    checklistItemId: q.checklistItemId,
    guidePlatformId: q.guidePlatformId,
    templateId: q.templateId,
    toolTabId: q.toolTabId,
    severity: idx === 0 ? "high" : "medium",
  }));
}

export const PLATFORM_GUIDES: PlatformGuide[] = [
  {
    id: "google",
    name: "Google / Gmail",
    shortLabel: "Google",
    lastVerified: "Dec 2026",
    officialUrl: "https://myaccount.google.com/security",
    officialUrlLabel: "Open myaccount.google.com/security",
    summary:
      "Add a passkey (and ideally a second device or hardware key), download printable backup codes, then remove SMS from 2-Step Verification.",
    sections: [
      {
        heading: "1. Register a Passkey or Security Key",
        steps: [
          "Go to Google Account → Security → How you sign in to Google → Passkeys and security keys.",
          "Click Create a passkey and follow your phone, laptop, or password manager prompt.",
          "Add a second passkey on another device (or a USB/NFC hardware key like a YubiKey) as your backup.",
        ],
      },
      {
        heading: "2. Save Printable One-Time Backup Codes",
        steps: [
          "Open Security → 2-Step Verification → Backup codes.",
          "Click Get backup codes, print the 10 one-time codes, and store the paper copy safely offline.",
        ],
      },
      {
        heading: "3. Remove Legacy SMS Recovery & 2FA",
        steps: [
          "In Security → 2-Step Verification, scroll to Phone number (Voice or text message) and remove it as a second step.",
          "Back in Security → Ways we can verify it's you, review Recovery phone. Remove it if you have 2+ passkeys and printed backup codes stored safely.",
        ],
      },
    ],
    gotchaTitle: "What if Google still asks for a phone number?",
    gotchaBody:
      "Google may keep your number under Personal Info for fraud checks or Play Store billing—that's fine. The goal is removing it from 2-Step Verification and Recovery so an attacker cannot click 'Try another way' to get an SMS code.",
  },
  {
    id: "apple",
    name: "Apple Account (iCloud / iPhone)",
    shortLabel: "Apple",
    lastVerified: "Dec 2026",
    officialUrl: "https://account.apple.com",
    officialUrlLabel: "Open account.apple.com",
    summary:
      "Upgrade Apple ID recovery to Security Keys or a printed 28-character Recovery Key, and turn on Stolen Device Protection.",
    sections: [
      {
        heading: "1. Enable Stolen Device Protection (iPhone)",
        steps: [
          "On iPhone, open Settings → Face ID & Passcode → Stolen Device Protection → Turn On.",
          "Set Require Security Delay to Always if you travel often.",
        ],
      },
      {
        heading: "2. Add Security Keys or a Recovery Key",
        steps: [
          "Open Settings → [Your Name] → Sign-In & Security → Two-Factor Authentication → Security Keys (requires 2 physical FIDO2 keys).",
          "Alternatively, open Sign-In & Security → Account Recovery → Recovery Key to generate a 28-character printable code (replaces weaker recovery paths).",
        ],
      },
      {
        heading: "3. Set a Trusted Recovery Contact",
        steps: [
          "Under Sign-In & Security → Account Recovery → Add Recovery Contact, choose a trusted family member on iOS so you never rely solely on SMS if your phone is lost.",
        ],
      },
    ],
    gotchaTitle: "Apple Recovery Key trade-off",
    gotchaBody:
      "Turning on Apple's 28-character Recovery Key disables Apple Support account recovery completely. Only enable it if you print the key and keep it in a safe place—otherwise use a Trusted Recovery Contact + Security Keys.",
  },
  {
    id: "microsoft",
    name: "Microsoft / Outlook / 365",
    shortLabel: "Microsoft",
    lastVerified: "Dec 2026",
    officialUrl: "https://account.microsoft.com/security",
    officialUrlLabel: "Open account.microsoft.com/security",
    summary:
      "Add a passkey, save your 25-character recovery code, and delete SMS sign-in options under Advanced security options.",
    sections: [
      {
        heading: "1. Add a Passkey or Hardware Key",
        steps: [
          "Go to account.microsoft.com/security → Manage how I sign in (Advanced security options).",
          "Click Add a new way to sign in or verify → Face, fingerprint, PIN, or security key (Passkey).",
          "Repeat on a second device or hardware key.",
        ],
      },
      {
        heading: "2. Generate & Print Your 25-Character Recovery Code",
        steps: [
          "Scroll to the bottom of Manage how I sign in → Recovery code → Generate a new code.",
          "Print it and store it offline (never leave it in an unencrypted draft email).",
        ],
      },
      {
        heading: "3. Remove SMS Text Verification",
        steps: [
          "On the same Manage how I sign in page, expand Text a code to [your phone] and click Remove.",
          "Optional bonus: toggle Passwordless account ON once you have two passkeys + printed recovery code.",
        ],
      },
    ],
    gotchaTitle: "Microsoft 365 Business / Work Accounts",
    gotchaBody:
      "If you use Microsoft 365 for your business, go to mysignins.microsoft.com/security-info to register passkeys, and ask your admin (or Entra ID portal) to disable SMS in Authentication Methods.",
  },
  {
    id: "whatsapp",
    name: "WhatsApp",
    shortLabel: "WhatsApp",
    lastVerified: "Dec 2026",
    officialUrl: "https://faq.whatsapp.com/1278661612895630",
    officialUrlLabel: "Open WhatsApp Security FAQ",
    summary:
      "Lock your WhatsApp number against registration hijacks and mute unknown spam/voice-harvesting calls in under 3 minutes.",
    sections: [
      {
        heading: "1. Turn On Two-Step Verification PIN",
        steps: [
          "Open WhatsApp → Settings → Account → Two-step verification → Turn on.",
          "Choose a memorable 6-digit PIN (not your birthday) and link your secured primary email for PIN resets.",
        ],
      },
      {
        heading: "2. Add a WhatsApp Passkey",
        steps: [
          "In Settings → Account → Passkeys → Create a passkey so re-verifying your account uses Face ID / Touch ID instead of an SMS code.",
        ],
      },
      {
        heading: "3. Silence Unknown Callers & Protect Privacy",
        steps: [
          "Go to Settings → Privacy → Calls → toggle Silence unknown callers ON.",
          "In Settings → Privacy → Profile photo & About, set visibility to My contacts.",
        ],
      },
    ],
    gotchaTitle: "Never share a 6-digit code sent by text",
    gotchaBody:
      "A common scam messages from a hacked friend's account saying 'Sorry, I accidentally sent my 6-digit code to your phone, can you forward it?' That code is your own WhatsApp takeover code—never share it.",
  },
  {
    id: "registrars",
    name: "Domain Registrars (Cloudflare, Porkbun, GoDaddy, Namecheap)",
    shortLabel: "Domain Registrars",
    lastVerified: "Dec 2026",
    officialUrl: "https://dash.cloudflare.com/profile/authentication",
    officialUrlLabel: "Open Cloudflare Auth Settings",
    summary:
      "Protect your business domain registrar with phishing-resistant hardware keys or passkeys and verify Registrar Transfer Lock is enabled.",
    sections: [
      {
        heading: "1. Replace SMS with Security Key / Passkey + Authenticator",
        steps: [
          "Cloudflare: My Profile → Authentication → Two-Factor Authentication → add Security Key (WebAuthn) + backup codes.",
          "Porkbun: Account → Account Security → enable Security Key (FIDO2/WebAuthn) or Authenticator App and disable SMS.",
          "Namecheap / GoDaddy: Profile → Security → Two-Factor Authentication → switch from SMS to Hardware Security Key or TOTP Authenticator.",
        ],
      },
      {
        heading: "2. Verify Registrar Transfer Lock & WHOIS Privacy",
        steps: [
          "Open each domain's settings and confirm Registrar Lock / Transfer Lock is ON.",
          "Confirm Auto-Renew is enabled and billing email points to a locked-down inbox.",
        ],
      },
      {
        heading: "3. Lock Down DNS & Email Records",
        steps: [
          "Ensure only essential team members have DNS edit permissions.",
          "Use the Email Spoof Check tab here to verify SPF, DMARC (p=reject), and DKIM on your domain.",
        ],
      },
    ],
    gotchaTitle: "Check who actually holds your registrar login",
    gotchaBody:
      "Many small businesses discover an old web agency or former freelancer still owns the domain registrar account. Confirm the domain sits inside a registrar account your business directly controls.",
  },
];

export const WIRE_SOP_TEXT = `SMALL BUSINESS PAYMENT & VENDOR CHANGE POLICY (1-PAGE SOP)

Effective Date: ____________________    Owner / Approver: ____________________

1. THE GOLDEN RULE (OUT-OF-BAND VERIFICATION)
Never change supplier bank details, payroll accounts, or approve an urgent/unusual wire transfer based solely on an email, text message, WhatsApp, or inbound phone call — even if the voice sounds like the owner or a trusted vendor.

2. MANDATORY 3-STEP VERIFICATION BEFORE SENDING FUNDS
  [ ] Step 1 — Pause urgency: Treat "confidential", "before 4pm", or "I'm in a meeting, just wire it" as a red flag, never an exception.
  [ ] Step 2 — Hang up & call back on a KNOWN number: Look up the vendor's or executive's phone number from your original contract, accounting system, or company directory (NEVER the phone number inside the new email/PDF).
  [ ] Step 3 — Confirm two details aloud: Confirm the invoice number AND the last 4 digits of the new bank account/sort code/routing number verbally.

3. DUAL APPROVAL THRESHOLD
Any new bank account setup or single transfer over £/$____________ requires written sign-off from TWO named team members:
  - Primary Approver: ________________________
  - Secondary Approver: ______________________

4. TEAM SAFE-WORD (FOR URGENT VERBAL APPROVALS)
If an executive ever needs to authorize an urgent payment by phone, they must give the agreed verbal codeword without being prompted.

5. IF SOMETHING FEELS OFF
You will NEVER be penalized for delaying a payment by 15 minutes to verify it by callback. When in doubt, hold the transfer and verify in person or on a known number.

Source: preparingforai.net/prep (Free public-service template — no tracking)`;

export const VOICEMAIL_SCRIPT_TEXT = `DEFAULT VOICEMAIL RESET SCRIPT & CHECKLIST

WHY THIS MATTERS:
AI voice cloning models only need 3–10 seconds of clear speech to imitate your voice closely enough to fool a panicked relative. A personalized voicemail greeting ("Hi, you've reached Jimmy, sorry I missed your call...") gives any stranger a clean audio sample just by dialing your number.

OPTION A — BEST (ZERO VOICE SAMPLE):
Switch your voicemail to the carrier's automated default greeting:
- iPhone: Phone app → Voicemail → Greeting → select "Default" → Save.
- Android / Carrier: Dial your carrier voicemail → Greetings menu → choose "System / Standard number-only greeting".

OPTION B — IF YOUR BUSINESS REQUIRES A SPOKEN GREETING:
Keep it ultra-short, flat, and avoid speaking your full name or personal details:
"You have reached [Company Name]. Please leave your name, number, and a brief message, or email us via our website. We will return your call shortly."

Tip: Even better, use a generic receptionist voice or text-to-speech for business IVR menus rather than the business owner's personal voice.`;

export function buildSafeWordMarkdown(data: {
  codeword: string;
  primaryName: string;
  primaryPhone: string;
  backupName: string;
  backupPhone: string;
}): string {
  const codeword = data.codeword.trim() || "[WRITE YOUR SAFE-WORD HERE]";
  const primary =
    data.primaryName.trim() || data.primaryPhone.trim()
      ? `${data.primaryName.trim() || "Primary contact"}: ${data.primaryPhone.trim() || "________________"}`
      : "Primary contact: ________________________";
  const backup =
    data.backupName.trim() || data.backupPhone.trim()
      ? `${data.backupName.trim() || "Backup contact"}: ${data.backupPhone.trim() || "________________"}`
      : "Backup contact: _________________________";

  return `FAMILY & TEAM SAFE-WORD CARD
Keep on the fridge or in your wallet — preparingforai.net/prep

OUR SAFE-WORD:  ${codeword}

IF YOU GET AN URGENT CALL ASKING FOR MONEY, GIFT CARDS, OR LOGIN CODES:
1. STOP — Caller ID can be faked and voices can be cloned with AI.
2. ASK — "What is our safe-word?" (Never hint at it.)
3. HANG UP — If they make excuses or rush you, hang up immediately.
4. CALL BACK — Dial one of the saved numbers below to verify:

   • ${primary}
   • ${backup}

Remember: Real family members and real banks will NEVER be angry if you hang up and call them back.`;
}

export function buildChecklistExportMarkdown(
  checkedIds: string[],
  filterLabel: string,
): string {
  const checkedSet = new Set(checkedIds);
  const doneCount = CHECKLIST_ITEMS.filter((i) => checkedSet.has(i.id)).length;
  const lines: string[] = [
    "# Preparing for AI — Security Prep Checklist",
    `Progress: ${doneCount} of ${CHECKLIST_ITEMS.length} completed (${filterLabel})`,
    "Source: https://preparingforai.net/prep",
    "",
  ];

  (["p1", "p2", "p3"] as PriorityLevel[]).forEach((priority) => {
    const group = CHECKLIST_ITEMS.filter((i) => i.priority === priority);
    lines.push(`## ${PRIORITY_META[priority].label}`);
    for (const item of group) {
      const box = checkedSet.has(item.id) ? "[x]" : "[ ]";
      lines.push(`- ${box} **${item.title}** (~${item.minutes} min) — ${item.summary}`);
    }
    lines.push("");
  });

  return lines.join("\n");
}

export function loadPrepState(): PrepPersistedState {
  if (typeof window === "undefined") {
    return { checkedIds: [], triageAnswers: {} };
  }
  try {
    const raw = window.localStorage.getItem(PREP_STORAGE_KEY);
    if (!raw) return { checkedIds: [], triageAnswers: {} };
    const parsed = JSON.parse(raw) as Partial<PrepPersistedState>;
    const validIds = new Set(CHECKLIST_ITEMS.map((item) => item.id));
    const checkedIds = Array.isArray(parsed.checkedIds)
      ? parsed.checkedIds.filter(
          (id): id is string => typeof id === "string" && validIds.has(id),
        )
      : [];
    const triageAnswers: Record<string, TriageAnswerValue> = {};
    if (parsed.triageAnswers && typeof parsed.triageAnswers === "object") {
      for (const [k, v] of Object.entries(parsed.triageAnswers)) {
        if (v === "yes" || v === "no" || v === "unsure") {
          triageAnswers[k] = v;
        }
      }
    }
    return { checkedIds, triageAnswers };
  } catch {
    return { checkedIds: [], triageAnswers: {} };
  }
}

export function savePrepState(state: PrepPersistedState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PREP_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Private browsing or quota exceeded — silently ignore
  }
}

export function clearPrepState(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(PREP_STORAGE_KEY);
  } catch {
    // ignore
  }
}
