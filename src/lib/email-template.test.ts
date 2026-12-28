import { describe, expect, it } from "vitest";
import { emailAction, emailFrame, signInContent } from "./email-template";

describe("transactional email", () => {
  it.each([["workspace", 15], ["studio", 10]] as const)(
    "keeps the %s link intact with its own expiry",
    (audience, minutes) => {
      const link = "https://example.test/verify?token=example&next=/projects";
      const { html, text } = signInContent(link, audience);
      const message = emailFrame(html);
      expect(message).toContain('name="viewport"');
      expect(message).toContain('href="https://example.test/verify?token=example&amp;next=/projects"');
      expect(message.match(/href=/g)).toHaveLength(1);
      expect(text).toContain(link);
      for (const part of [message, text]) {
        expect(part).toContain(minutes + " minutes");
        expect(part).toContain("works once");
        expect(part).toContain(audience);
      }
    },
  );

  it("escapes action labels and rejects non-web links", () => {
    expect(emailAction("https://example.test", "<img>")).toContain("&lt;img&gt;");
    expect(() => emailAction("javascript:alert(1)", "Open")).toThrow();
  });
});
