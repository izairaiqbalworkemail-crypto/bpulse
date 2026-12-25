import { describe, expect, it, vi } from "vitest";

import { sendWithRetry } from "./email";

const noSleep = vi.fn<(ms: number) => Promise<void>>(async () => {});

describe("sendWithRetry", () => {
  it("returns as soon as a send succeeds", async () => {
    const send = vi.fn(async () => ({ error: null }));
    await sendWithRetry(send, { sleep: noSleep });
    expect(send).toHaveBeenCalledTimes(1);
    expect(noSleep).not.toHaveBeenCalled();
  });

  it("retries a transient failure and then succeeds", async () => {
    const send = vi
      .fn<() => Promise<{ error: { message: string } | null }>>()
      .mockResolvedValueOnce({ error: { message: "Rate limit exceeded" } })
      .mockResolvedValueOnce({ error: { message: "upstream 502" } })
      .mockResolvedValueOnce({ error: null });

    await sendWithRetry(send, { sleep: noSleep });
    expect(send).toHaveBeenCalledTimes(3);
  });

  it("gives up after the last attempt and reports the real reason", async () => {
    const send = vi.fn(async () => ({ error: { message: "Request timed out" } }));
    await expect(sendWithRetry(send, { sleep: noSleep })).rejects.toThrow(/timed out/);
    expect(send).toHaveBeenCalledTimes(3);
  });

  it("never retries a permanent rejection", async () => {
    const send = vi.fn(async () => ({
      error: { message: "The bpulse.dev domain is not verified." },
    }));

    await expect(sendWithRetry(send, { sleep: noSleep })).rejects.toThrow(/not verified/);
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("backs off between attempts", async () => {
    const sleep = vi.fn<(ms: number) => Promise<void>>(async () => {});
    const send = vi
      .fn<() => Promise<{ error: { message: string } | null }>>()
      .mockResolvedValueOnce({ error: { message: "temporary failure" } })
      .mockResolvedValueOnce({ error: { message: "temporary failure" } })
      .mockResolvedValueOnce({ error: null });

    await sendWithRetry(send, { sleep });
    expect(sleep.mock.calls.map(([ms]) => ms)).toEqual([400, 800]);
  });
});