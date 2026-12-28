import { brand } from "@/config/brand";

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const ink = "#151938";
const blue = "#3044ed";
const font = "Arial,Helvetica,sans-serif";
const mark = escapeHtml(
  `${brand.url}/_next/image?url=${encodeURIComponent(brand.logo)}&w=128&q=75`
);
const sail = escapeHtml(brand.url + brand.cover);
const layout = 'role="presentation" cellpadding="0" cellspacing="0" border="0"';
const logo = (size: number) =>
  `<img alt="" src="${mark}" width="${size}" height="${size}" style="display:block;border:0;border-radius:11px">`;
const banner = (width: number) =>
  `<img alt="" src="${sail}" width="${width}" style="display:block;border:0;width:100%;max-width:${width}px;height:auto">`;

type MailDesign = {
  section?: string;
  preview?: string;
};

// Authentication messages have one link. All essential content is live text.
export function emailFrame(bodyHtml: string, design: MailDesign = {}): string {
  const section = escapeHtml(design.section || "Studio mail");
  const preview = escapeHtml(
    design.preview || "A message from Breakthrough Pulse."
  );
  return `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>bpulse · ${section}</title>
<style>@media only screen and (max-width:480px){.shell{padding:8px!important}.pad{padding-left:21px!important;padding-right:21px!important}.heading{font-size:28px!important}.button{display:block!important;text-align:center}.label{font-size:10px!important;letter-spacing:1px!important}}</style></head>
<body style="margin:0;background:#f1f3fa;color:${ink};font-family:${font}">
<div style="display:none;max-height:0;max-width:0;overflow:hidden;opacity:0;mso-hide:all">${preview}</div>
<table ${layout} width="100%" bgcolor="#f1f3fa"><tr><td align="center" class="shell" style="padding:28px 12px">
<!--[if mso]><table role="presentation" width="600"><tr><td><![endif]-->
<table ${layout} width="100%" bgcolor="#ffffff" style="max-width:600px;table-layout:fixed;border:1px solid #e0e4ef;border-radius:18px;border-spacing:0;overflow:hidden;font-family:${font}">
<tr><td class="pad" style="padding:24px 36px;border-bottom:1px solid #e9ebf4">
<table ${layout} width="100%"><tr>
<td width="44">${logo(40)}</td>
<td style="padding-left:6px;font-size:26px;letter-spacing:-1.4px;font-weight:bold;color:${ink}">bpulse</td>
<td align="right" class="label" style="font-size:11px;letter-spacing:1.5px;font-weight:bold;text-transform:uppercase;color:#515978"><span style="color:#fa654a;font-size:16px;vertical-align:middle">●</span>&nbsp; ${section}</td>
</tr></table></td></tr>
<tr><td class="pad" style="padding:32px 36px;color:${ink};font-size:16px;line-height:1.55;overflow-wrap:anywhere;word-break:break-word">${bodyHtml}</td></tr>
<tr><td style="line-height:0;font-size:0" bgcolor="${blue}">${banner(600)}</td></tr>
<tr><td class="pad" bgcolor="#151938" style="padding:22px 36px 24px;border-radius:0 0 16px 16px;color:#fff">
<div style="font-size:17px;letter-spacing:-.4px;font-weight:bold">Breakthrough Pulse<span style="color:#ff785b">.</span></div>
<div style="margin-top:5px;color:#d4d9fa;font-size:13px;line-height:1.6">Product engineering studio &nbsp;·&nbsp; Lahore, Pakistan</div>
<div style="margin-top:12px;color:#ffffff;font-size:13px;font-weight:bold">bpulse.dev</div>
</td></tr>
</table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr></table>
</body></html>`;
}

export function emailAction(url: string, label: string): string {
  const parsed = new URL(url);
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error("Invalid email action URL");
  }
  return `<p style="margin:24px 0"><a class="button" href="${escapeHtml(url)}" style="display:inline-block;background:${blue};color:#ffffff;border:14px solid ${blue};border-radius:11px;padding:0 8px;font-size:16px;line-height:1.4;font-weight:bold;text-decoration:none">${escapeHtml(label)} &nbsp;→</a></p>`;
}

export function signInContent(link: string, audience: "workspace" | "studio") {
  const client = audience === "workspace";
  const minutes = client ? 15 : 10;
  const destination = client ? "your workspace" : "the studio";
  const title = "Sign in to " + destination;
  const action = "Open " + destination;
  const preview = `Your one-time link to ${destination} expires in ${minutes} minutes.`;
  const notice =
    "This link works once. Keep it private. If you didn’t request it, you can ignore this email.";
  return {
    section: client ? "Client access" : "Staff access",
    preview,
    html: `<h1 class="heading" style="font-size:32px;letter-spacing:-1.2px;line-height:1.16;margin:0 0 14px">${title}<span style="color:#f46142">.</span></h1>
      <p style="margin:0;color:#444e69">Open the link and confirm your email within <strong style="color:${ink}">${minutes} minutes</strong>.</p>
      ${emailAction(link, action)}
      <p style="margin:0;padding:14px 16px;border-left:3px solid #ff795b;background:#f6f7fc;color:#414b67;font-size:14px;line-height:1.55">${notice}</p>
      <p style="margin:16px 0 0;color:#56617a;font-size:13px">Button won’t open? Copy its link and paste it into your browser.</p>`,
    text: `${title}\n\n${link}\n\n${preview} ${notice}\n\nBreakthrough Pulse · bpulse.dev`,
  };
}

// Separate from transactional mail. A Gmail reply signature has public links.
export function companySignature() {
  return `<table ${layout} width="100%" style="max-width:420px;font-family:${font};color:${ink};text-align:left">
<tr><td width="60" style="padding:0 0 14px">${logo(48)}</td>
<td style="padding:0 0 14px"><strong style="font-size:19px;letter-spacing:-.6px">Breakthrough Pulse<span style="color:#fa654a">.</span></strong><br>
<span style="font-size:13px;line-height:1.6;color:#505976">Product engineering · Lahore, Pakistan</span></td></tr>
<tr><td colspan="2">${banner(420)}</td></tr>
<tr><td colspan="2" style="padding:12px 0;font-size:13px;line-height:1.9">
<a style="color:${blue};font-weight:bold;text-decoration:none" href="${brand.url}">bpulse.dev ↗</a> &nbsp;·&nbsp;
<a style="color:${ink};text-decoration:none" href="mailto:${brand.contact.email}">${brand.contact.email}</a> &nbsp;·&nbsp;
<a style="color:${blue};text-decoration:none" href="${brand.profiles[0]}">LinkedIn</a>
</td></tr></table>`;
}
