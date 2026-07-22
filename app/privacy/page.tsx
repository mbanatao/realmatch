import type { Metadata } from "next";
import { serviceConfig } from "@/lib/config/site";

export const metadata: Metadata = {
  title: "Privacy Notice",
  description: "Draft privacy notice for the planned Real Match service."
};

export default function PrivacyPage() {
  const isOperating = serviceConfig.applicationsEnabled;
  return (
    <section className="section"><div className="wrap"><div className="prose">
      <p className="eyebrow">Privacy</p>
      <h1>Privacy Notice</h1>
      <p className="legal-warning">Draft for legal review — not final.</p>
      <h2>The short version</h2>
      <p>{isOperating
        ? "We collect only what the service needs, show your profile to no one without your approval, never sell your data, and delete what we no longer need."
        : "This preview does not process applications — the application form uses fictional, locked example answers. The only personal information collected is what you choose to give the launch waitlist (your name and email), used solely to tell you when applications open. The final notice will be reviewed with counsel before real member data is collected."}</p>
      <h2>What the operating service will collect</h2>
      <p>Application details you choose to give us, consultation notes, your approved profile, consent records, and — once verification is live — a reference and result from an approved identity-verification provider. We do not intend to hold raw identity documents.</p>
      <h2>How information is shared</h2>
      <p>The planned live service keeps profiles private by default. A profile is shared only with a specific member being considered for an introduction, only after approval of its contents. Staff access is role-restricted and logged.</p>
      <h2>Retention and deletion</h2>
      <p>Information will be kept only as long as needed for the service, under a documented retention schedule. The live process will provide a deletion request route and documented completion period.</p>
      <h2>Consent</h2>
      <p>Service communication and marketing communication are consented to separately. Marketing consent is optional, never bundled, and can be withdrawn at any time.</p>
      <h2>Launch waitlist</h2>
      <p>If you join the launch waitlist, we store the name and email address you provide for one purpose: to notify you when applications open. We do not sell it, we do not share it, and you can ask us to remove you at any time. Pre-launch updates are sent only if you tick the optional consent box, and you can stop them whenever you like.</p>
      <h2>Cookies and analytics</h2>
      <p>We use Vercel Analytics and Vercel Speed Insights to understand page visits and site performance. These are privacy-friendly and measure activity without advertising cookies and without collecting names, emails, or the answers you type. A configured staff-only sign-in uses an essential, short-lived session cookie. Any further analytics would be reflected here first, with consent handled appropriately.</p>
      <h2>Current implementation scope</h2>
      <p>{isOperating
        ? "The live data handling described above must remain aligned with the configured service status and operational safeguards."
        : "While the service is in preview, this website does not collect, store, or transmit application data. The application form uses fictional, locked example answers."}</p>
    </div></div></section>
  );
}
