/** The dark header row with Hamilton's signature, as in the session and booking emails. The alt text shows in white when images are blocked. */
export const SIGNATURE_HEADER = `<tr><td style="background:#172b34;padding:20px 32px;"><a href="https://hamiltonpinto.com" style="text-decoration:none;color:#ffffff;"><img src="https://hamiltonpinto.com/email/hamilton-signature-white.png" alt="Hamilton Pinto Jr." width="170" style="display:block;width:170px;height:auto;border:0;color:#ffffff;font-family:Arial,Helvetica,sans-serif;font-size:15px;font-weight:bold;"></a></td></tr>`;

/**
 * Writes characters such as "·" as HTML codes. Otherwise the mail service sends the email as iso-8859-1 instead of
 * UTF-8, and Gmail can show "[Message clipped]" under it, however short it is. Every website email goes through this.
 */
export const asciiHtml = (html: string) => html.replace(/[^\x00-\x7F]/gu, (c) => `&#${c.codePointAt(0)};`);
