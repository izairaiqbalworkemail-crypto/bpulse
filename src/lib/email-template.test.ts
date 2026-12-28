import { describe, expect, it } from "vitest";
import {
  companySignature,
  emailAction,
  emailFrame,
  signInContent,
} from "./email-template";

describe("transactional email", () => {
  it.each([
    ["workspace", 15],
    ["studio", 10],
  ] as const)(
    "keeps the %s link intact with its own expiry",
    (audience, minutes) => {
      const link = "https://example.test/verify?token=example&next=/projects";
      const { html, text } = signInContent(link, audience);
      const message = emailFrame(html);
      expect(message).toContain('name="viewport"');
      expect(message).toContain(
        'href="https://example.test/verify?token=example&amp;next=/projects"'
      );
      expect(message.match(/href=/g)).toHaveLength(1);
      expect(text).toContain(link);
      for (const part of [message, text]) {
        expect(part).toContain(minutes + " minutes");
        expect(part).toContain("works once");
        expect(part).toContain(audience);
      }
    }
  );

  it("escapes action labels and rejects non-web links", () => {
    expect(emailAction("https://example.test", "<img>")).toContain(
      "&lt;img&gt;"
    );
    expect(() => emailAction("javascript:alert(1)", "Open")).toThrow();
  });
});

describe("paper identity", () => {
  it("renders the correct artwork and safe live text without active content", () => {
    const signIn = signInContent(
      "https://www.bpulse.dev/admin/login?verify=1#demo",
      "studio"
    );
    const html = emailFrame(signIn.html, signIn);
    expect(html).toContain("Staff access");
    expect(html).toContain("Breakthrough Pulse");
    expect(html).toContain("Lahore, Pakistan");
    expect(html).toContain("paper%2Fmark.png");
    expect(html).toContain("/paper/sail.png");
    expect(html).not.toMatch(/<script|<form|data:image|utm_source/i);
    expect(html.split("#demo")).toHaveLength(2);
    expect(html).toContain(
      'href="https://www.bpulse.dev/admin/login?verify=1#demo"'
    );
  });
  it("escapes inbox preview text and keeps public links in the signature", () => {
    expect(
      emailFrame("Hello", { preview: "<img onerror=x>", section: "<script>" })
    ).not.toMatch(/<script>|<img onerror/);
    const signature = companySignature();
    expect(signature).toContain("mailto:contact@bpulse.dev");
    expect(signature).toContain(
      "https://www.linkedin.com/company/breakthroughpulse/"
    );
    expect(signature).not.toMatch(/workspace|admin\/login/);
  });
});
