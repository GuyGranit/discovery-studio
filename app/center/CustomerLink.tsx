"use client";

import { useState } from "react";

/**
 * The cell behind /center's "Customer link" column (JOB-4925): gives Guy
 * the customer's one-time /session/<token> address to copy, plus a mailto:
 * pre-fill when the customer gave an e-mail. No SMTP sender exists in this
 * app (docs/DEPLOY-DEV.md lists none) -- mailto: hands the compose job to
 * Guy's own mail client instead of inventing a server-side mailer DEV has
 * no credentials for.
 */
export function CustomerLink({ url, customerName, email }: { url: string; customerName: string; email?: string }) {
  const [copied, setCopied] = useState(false);

  async function copyLink() {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div>
      <button type="button" onClick={copyLink}>
        {copied ? "Copied!" : "Copy link"}
      </button>
      {email && (
        <a
          href={`mailto:${email}?subject=${encodeURIComponent(
            "Your Discovery Studio session",
          )}&body=${encodeURIComponent(`Hi ${customerName},\n\nHere's your session link: ${url}`)}`}
        >
          E-mail link
        </a>
      )}
    </div>
  );
}
