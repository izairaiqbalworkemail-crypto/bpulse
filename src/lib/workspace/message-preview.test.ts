import { expect, it } from "vitest";
import { messagePreview } from "./message-preview";

it("keeps the new message without quoted text, addresses or signed links", () => {
  expect(
    messagePreview(
      "See\nhttps://example.test/?secret=token from staff@example.test\n> private"
    )
  ).toBe("See … from …");
  expect(messagePreview("a".repeat(64))).toBe("Open conversation");
  expect(messagePreview("✅".repeat(110))).toBe("✅".repeat(99) + "…");
});
