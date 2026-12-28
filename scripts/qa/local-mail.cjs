/* eslint-disable @typescript-eslint/no-require-imports -- Local Node preload for browser tests. */
if (
  ![
    "postgres://postgres@127.0.0.1:55526/m006_dev",
    "postgres://postgres@127.0.0.1:55526/m007_dev",
  ].includes(process.env.DATABASE_URL) ||
  process.env.RESEND_API_KEY !== "re_isolated_mail_capture" ||
  !process.env.D ||
  process.env.VERCEL ||
  process.env.NODE_ENV === "production"
)
  throw new Error("Requires isolated development settings.");
const fs = require("node:fs");
const original = global.fetch;
global.fetch = async function (input, options) {
  const url = new URL(input.url ?? input);
  if (url.hostname === "api.resend.com") {
    if (!options?.body) throw Error("No mail body");
    const mail = JSON.parse(options.body);
    if (
      ![]
        .concat(mail.to)
        .every((x) => /(@[^> ]+\.test|@example\.com)>?$/.test(x)) ||
      fs.existsSync(process.env.D + "/outage")
    )
      return Response.json(
        { message: "Local test outage", name: "application_error" },
        { status: 503 }
      );
    fs.appendFileSync(process.env.D + "/mail", JSON.stringify(mail) + "\n", {
      mode: 0o600,
    });
    return Response.json({ id: crypto.randomUUID() });
  }
  return original.apply(this, arguments);
};
