import type { Metadata } from "next";
import PrepKitHub from "@/components/prep/PrepKitHub";
import { site } from "@/site.config";

export const metadata: Metadata = {
  title: "AI-Era Security Prep Kit",
  description:
    "Free, zero-tracking security checklist, SMS-removal click-path guides, printable family safe-word & small-business wire SOP cards, and a browser-side SPF/DMARC/DKIM email spoofability checker.",
  openGraph: {
    title: "AI-Era Security Prep Kit — Preparing for AI",
    description:
      "Practical, calm steps to protect yourself, older parents, and your small business from voice cloning, AI phishing, and business email spoofing. No logins, no tracking, no ads.",
    url: `${site.url}/prep`,
  },
};

export default function PrepPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "Preparing for AI — AI-Era Security Prep Kit",
    url: `${site.url}/prep`,
    applicationCategory: "SecurityApplication",
    operatingSystem: "Any",
    isAccessibleForFree: true,
    description:
      "Interactive public-service security readiness checklist, click-path account hardening guides, printable offline templates, and browser-side SPF/DMARC/DKIM email spoofability checker.",
    publisher: {
      "@type": "Organization",
      name: site.name,
      url: site.url,
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <PrepKitHub />
    </>
  );
}
