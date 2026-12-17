/**
 * Legal document content.
 *
 * These documents describe the actual functionality of KAVERIA and are
 * deliberately marked as DRAFTS: they must be reviewed by a qualified Indian
 * legal professional before launch. Company-specific details that are not yet
 * confirmed are shown as bracketed placeholders instead of being invented.
 */

export interface LegalSection {
  heading: string;
  paragraphs?: string[];
  bullets?: readonly string[];
}

export interface LegalDoc {
  slug: string;
  title: string;
  summary: string;
  updated: string;
  sections: readonly LegalSection[];
}

const PLACEHOLDER =
  "KAVERIA is an early-stage product. The legal entity name, registered address and grievance officer details will be published here once confirmed - we do not invent them.";

export const LEGAL_DOCS: readonly LegalDoc[] = [
  {
    slug: "privacy",
    title: "Privacy Policy",
    summary:
      "What personal and business data KAVERIA collects, why, where it is processed, and the choices you have.",
    updated: "Draft - not yet legally reviewed",
    sections: [
      {
        heading: "1. Who this policy is for",
        paragraphs: [
          "This policy explains how KAVERIA handles data when you use the KAVERIA Business platform, the KAVERIA website, or contact us. It applies to business owners and their staff (account holders) and to the customers whose details a business stores in KAVERIA.",
          PLACEHOLDER,
        ],
      },
      {
        heading: "2. Data we collect",
        bullets: [
          "Account data: name, email address, optional phone number, password (hashed by our authentication provider - never stored or logged in plain text), session information.",
          "Business data you enter: business profile, products, inventory, sales, orders, customers, suppliers, expenses, payments, staff and tasks.",
          "Customer and staff data you store: names, optional phone numbers and emails, purchase history, notes - only what you choose to enter.",
          "Technical data: IP address, device and browser information, error logs - used for security and reliability.",
          "Communication data: messages you send us through the contact form or email.",
        ],
      },
      {
        heading: "3. Why we process data",
        bullets: [
          "To provide the service: run your workspace, calculate bills, keep stock correct and show reports.",
          "To secure accounts: sign-in, verification, password reset, fraud and abuse prevention.",
          "To operate billing and subscriptions: plan status, payment records (payment card details are handled by the payment provider, never by KAVERIA).",
          "To communicate with you: account, security and service emails - and product news only where permitted.",
          "To comply with law and respond to lawful requests.",
        ],
      },
      {
        heading: "4. Your customers' data",
        paragraphs: [
          "When a business stores customer details in KAVERIA, that business decides what to collect and why. The business is responsible for Lawful Basis notices to its own customers. KAVERIA processes that data on the business's behalf as a data processor, keeps it isolated per business, and never uses one business's customer data for another business.",
        ],
      },
      {
        heading: "5. Where data is stored and who processes it",
        paragraphs: [
          "Application data is stored in a managed PostgreSQL database (Supabase). Hosting, email delivery, AI assistance and messaging integrations are provided by third-party processors only when configured. Each processor is used for a specific purpose and receives only the data needed for it.",
          "Data may be processed outside India (for example, by infrastructure providers). Where this happens, the business relies on the providers' contractual safeguards.",
        ],
      },
      {
        heading: "6. AI processing",
        paragraphs: [
          "The KAVERIA AI Assistant is optional. When enabled, the questions you type - and the business data needed to answer them - may be sent to the configured AI provider. AI output can be wrong: it never changes prices, stock or money without explicit owner confirmation. If no AI provider is configured, the assistant clearly says so and the rest of the product keeps working.",
        ],
      },
      {
        heading: "7. WhatsApp integration",
        paragraphs: [
          "The WhatsApp Business integration is optional and activates only with official API credentials. Messages customers send to a connected business number are processed to create draft orders. Customers are informed through the business's own WhatsApp profile and messaging consent rules apply.",
        ],
      },
      {
        heading: "8. Email",
        bullets: [
          "Account and security emails: verification, password reset, new login notices, security alerts.",
          "Billing emails: trial reminders, subscription confirmations, receipts, expiry and cancellation notices.",
          "We never ask for your password by email, and we never store your personal Gmail password.",
        ],
      },
      {
        heading: "9. Cookies and local storage",
        paragraphs: [
          "We use strictly necessary cookies for authentication and security. Offline functionality stores business data locally in your browser (IndexedDB) on your own device. See the Cookie Policy for details. There is no advertising tracking by default.",
        ],
      },
      {
        heading: "10. Retention and deletion",
        bullets: [
          "Business data is kept while your account is active.",
          "After trial expiry or cancellation, access is locked but data is preserved - it is never deleted automatically.",
          "When you request deletion, it runs after an explicit confirmation and a documented retention window (currently: a 30-day recovery period is being reviewed), except where law requires longer retention (for example, financial records).",
          "Backup copies expire on a rolling basis after deletion.",
          "Deletion is permanent - we do not promise recovery after it completes.",
        ],
      },
      {
        heading: "11. Your rights",
        paragraphs: [
          "Under applicable law, including India's Digital Personal Data Protection Act, 2023 (DPDP Act), you may have the right to access, correct, complete and erase your data, to withdraw consent, to grievance redressal, and to nominate someone to exercise these rights on your behalf. You can export your data from the product or contact us to exercise these rights.",
        ],
      },
      {
        heading: "12. Security",
        paragraphs: [
          "We use encryption in transit, tenant isolation at the database level (row-level security), least-privilege access and audit logging. No system is perfectly secure; if you suspect a problem, contact us immediately. See the Security page.",
        ],
      },
      {
        heading: "13. Children",
        paragraphs: [
          "The service is meant for businesses and is not directed at children. We do not knowingly collect children's data.",
        ],
      },
      {
        heading: "14. Changes and contact",
        paragraphs: [
          "We may update this policy as the product changes; material changes will be announced in the product or by email.",
          "Contact: use the contact form on this website. A dedicated privacy email address will be published once the domain is configured.",
        ],
      },
    ],
  },

  {
    slug: "terms",
    title: "Terms & Conditions",
    summary:
      "The agreement between you and KAVERIA when you use the platform - accounts, subscriptions, data, and responsibilities.",
    updated: "Draft - not yet legally reviewed",
    sections: [
      {
        heading: "1. Agreement",
        paragraphs: [
          "By creating an account or using KAVERIA you agree to these terms. If you use KAVERIA for a business, you confirm you have authority to accept them for that business.",
          PLACEHOLDER,
        ],
      },
      {
        heading: "2. Eligibility and accounts",
        bullets: [
          "You must be able to form a binding contract under applicable law.",
          "Keep your credentials safe; you are responsible for activity under your account.",
          "Provide accurate information and verify your email address.",
          "One person may belong to several business workspaces if invited and permitted.",
        ],
      },
      {
        heading: "3. Your business data",
        paragraphs: [
          "You own the data you enter. You grant KAVERIA a limited licence to host and process it solely to provide the service. You are responsible for the accuracy of your records and for having a lawful basis for storing your customers' and staff's personal data. KAVERIA does not use one business's data for another business.",
        ],
      },
      {
        heading: "4. Subscriptions and trial",
        bullets: [
          "New businesses receive a 7-day free trial with no payment details required.",
          "Trial time is shown in the product; reminders are sent before it ends.",
          "After the trial, paid features lock until a subscription is activated. Data is preserved.",
          "Plan prices are shown on the Pricing page and inside the product. NORMAL is ₹200/month or ₹1,000/6 months. PRO and EXPERT are configured per business.",
          "Payments are collected only through the configured payment provider and activated after server-side verification.",
          "Subscriptions renew for the purchased period. Renewal reminders are sent before expiry.",
        ],
      },
      {
        heading: "5. Cancellation and refunds",
        paragraphs: [
          "You can cancel from the subscription page. Access continues until the end of the paid period, then paid features lock and data is retained per the Retention Policy. Refunds follow the Refund & Cancellation Policy. Statutory consumer rights are not excluded.",
        ],
      },
      {
        heading: "6. Acceptable use",
        paragraphs: [
          "You must follow the Acceptable Use Policy: no unlawful activity, no abuse of the service, no attempts to access other businesses' data, no malware or fraud.",
        ],
      },
      {
        heading: "7. Third-party services",
        paragraphs: [
          "Some features depend on third parties (payment provider, email delivery, AI provider, WhatsApp). Their availability is outside KAVERIA's control. Optional integrations are clearly marked and the core product works without them.",
        ],
      },
      {
        heading: "8. Service availability",
        paragraphs: [
          "We work to keep KAVERIA available and accurate, but the service is provided without a warranty that it will be uninterrupted or error-free. Offline features are designed to keep core operations working during outages, with safe synchronisation when connectivity returns. Always keep your own exports of critical records.",
        ],
      },
      {
        heading: "9. Suspension",
        paragraphs: [
          "We may suspend accounts for non-payment, security risk, or violation of these terms - with notice where reasonable, and without deleting data except where required by law.",
        ],
      },
      {
        heading: "10. Limitation of liability",
        paragraphs: [
          "To the maximum extent permitted by law, KAVERIA's aggregate liability arising from the service is limited to the amount you paid in the twelve months before the claim. Nothing limits liability that cannot legally be limited, and nothing affects your statutory rights.",
        ],
      },
      {
        heading: "11. Dispute resolution and governing law",
        paragraphs: [
          "These terms are governed by Indian law. Disputes will first be addressed through good-faith discussion and then the competent courts in India. The exact jurisdiction clause will be finalised with legal review.",
        ],
      },
      {
        heading: "12. Changes to the terms",
        paragraphs: [
          "We may update these terms; material changes will be notified in the product or by email before they apply to you.",
        ],
      },
    ],
  },

  {
    slug: "refund",
    title: "Refund & Cancellation Policy",
    summary:
      "How cancellations, refunds and access periods work for KAVERIA subscriptions.",
    updated: "Draft - not yet legally reviewed",
    sections: [
      {
        heading: "1. Free trial",
        paragraphs: [
          "The 7-day trial is free and needs no payment details. If you do not subscribe, nothing is charged.",
        ],
      },
      {
        heading: "2. Cancellation",
        bullets: [
          "Cancel any time from Subscription in your account settings.",
          "Cancellation stops renewal; access to paid features continues until the end of the paid period.",
          "After the paid period ends, paid features lock and your data is preserved for the documented retention window.",
          "You can export your data before or after cancelling.",
        ],
      },
      {
        heading: "3. Refunds",
        bullets: [
          "Duplicate charges or charges made in error are refunded after verification.",
          "A first-time subscription purchased by mistake may be refunded if requested within a short window after purchase (currently 7 days is being reviewed with legal counsel) and the plan has not been substantially used.",
          "Refunds for partially used periods are generally not provided, except where required by law.",
          "Refunds are returned to the original payment method through the payment provider, after which bank processing times apply.",
          "Nothing in this policy limits statutory consumer rights under applicable Indian law.",
        ],
      },
      {
        heading: "4. Failed payments",
        paragraphs: [
          "If a renewal payment fails, a grace period applies before paid features lock. You are notified by email. Data is never deleted automatically because of a failed payment.",
        ],
      },
      {
        heading: "5. How to request",
        paragraphs: [
          "Use the contact form and include your account email, payment reference and the reason for the request. Requests are tracked and answered by email.",
        ],
      },
    ],
  },

  {
    slug: "cookies",
    title: "Cookie Policy",
    summary: "The cookies and local storage KAVERIA uses - and why.",
    updated: "Draft - not yet legally reviewed",
    sections: [
      {
        heading: "1. What we use",
        bullets: [
          "Authentication cookies (strictly necessary): keep you signed in securely. HttpOnly, SameSite, Secure in production.",
          "Security cookies: protect against cross-site request forgery and abuse.",
          "Local browser storage (IndexedDB, Cache Storage): offline product data, queued bills and the installable PWA. Stored on your device, not sent to us automatically.",
        ],
      },
      {
        heading: "2. What we do not use",
        paragraphs: [
          "KAVERIA does not run advertising or cross-site tracking cookies by default. If analytics are added later, this policy will be updated and consent requested where required.",
        ],
      },
      {
        heading: "3. Managing cookies",
        paragraphs: [
          "You can clear cookies and site data in your browser at any time. Blocking necessary cookies signs you out and offline features stop working until you sign in again.",
        ],
      },
    ],
  },

  {
    slug: "acceptable-use",
    title: "Acceptable Use Policy",
    summary: "What you may and may not do with KAVERIA.",
    updated: "Draft - not yet legally reviewed",
    sections: [
      {
        heading: "Allowed",
        bullets: [
          "Run your own business operations and invite your staff with appropriate roles.",
          "Store customer and supplier details you have a lawful reason to keep.",
          "Export your own data.",
        ],
      },
      {
        heading: "Not allowed",
        bullets: [
          "Accessing, probing or modifying another business's data or another user's account.",
          "Breaking, overloading or bypassing security controls (including rate limits and permission checks).",
          "Uploading malware or malicious files.",
          "Using KAVERIA for fraud, money-laundering, harassment or any unlawful activity.",
          "Sending spam through contact or notification channels.",
          "Storing data you have no lawful basis to store.",
          "Reverse-engineering the service except where permitted by law.",
        ],
      },
      {
        heading: "Enforcement",
        paragraphs: [
          "Violations can lead to suspension. Reports of abuse or security issues are handled according to the Incident Response process. If you find a vulnerability, contact us privately instead of testing against other businesses' data.",
        ],
      },
    ],
  },
];

export function legalDocBySlug(slug: string): LegalDoc | undefined {
  return LEGAL_DOCS.find((doc) => doc.slug === slug);
}
