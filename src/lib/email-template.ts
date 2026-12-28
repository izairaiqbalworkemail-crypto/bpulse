export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Inline styles and table layout keep the message usable without external assets.
// Only pass HTML produced by our templates. Escape values before interpolating.
export function emailFrame(bodyHtml: string): string {
  return `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body style="margin:0;background:#f6f8fb;color:#182036;font-family:Arial,Helvetica,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
<tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #dfe4ed;border-radius:14px">
<tr><td style="padding:24px 24px 20px;border-bottom:1px solid #dfe4ed;font-size:19px;font-weight:bold">Breakthrough <span style="color:#2546eb">Pulse</span></td></tr>
<tr><td style="padding:16px 24px 24px;font-size:16px;line-height:1.55;overflow-wrap:anywhere;word-break:break-word">${bodyHtml}</td></tr>
</table>
</td></tr></table>
</body></html>`;
}

export function emailAction(url: string, label: string): string {
  const parsed = new URL(url);
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error("Invalid email action URL");
  }
  return `<p style="margin:22px 0"><a href="${escapeHtml(url)}" style="display:inline-block;background:#2546eb;color:#ffffff;border:12px solid #2546eb;border-radius:8px;padding:0 6px;font-size:16px;line-height:1.4;font-weight:bold;text-decoration:none">${escapeHtml(label)}</a></p>`;
}

export function signInContent(link: string, audience: "workspace" | "studio") {
  const client = audience === "workspace";
  const minutes = client ? 15 : 10;
  const destination = client ? "your workspace" : "the studio";
  const title = "Sign in to " + destination;
  const action = "Open " + destination;
  const notice = `This link works once and expires in ${minutes} minutes. Keep it private. If you didn’t request it, you can ignore this email.`;
  return {
    html: `<h1 style="font-size:24px;line-height:1.25;margin:10px 0 12px">${title}</h1>
      <p>Use the secure link below within ${minutes} minutes.</p>
      ${emailAction(link, action)}
      <p style="font-size:14px;color:#59677c">This link works once. Keep it private. If you didn’t request it, you can ignore this email.</p>
      <p style="font-size:14px;color:#59677c;margin-bottom:0">If the button doesn’t work, copy its link and paste it into your browser.</p>`,
    text: `${title}\n\n${link}\n\n${notice}`,
  };
}
