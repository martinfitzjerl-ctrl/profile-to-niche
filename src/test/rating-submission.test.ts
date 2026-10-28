import { webcrypto } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  lookup: vi.fn(), upsert: vi.fn(), rpc: vi.fn(), header: vi.fn(),
}));
vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => ({ inputValidator: (validate: (input: unknown) => unknown) => ({
    handler: (handle: (args: { data: unknown }) => unknown) => (args: { data: unknown }) => handle({ data: validate(args.data) }),
  }) }),
}));
vi.mock("@tanstack/react-start/server", () => ({ getRequestHeader: mocks.header }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: {
  from: () => ({ select: () => ({ eq: () => ({ maybeSingle: mocks.lookup }) }), upsert: mocks.upsert }),
  rpc: mocks.rpc,
} }));

import { submitRating } from "@/lib/rating.functions";
const input = { cacheKey: "a".repeat(64), ratings: {
  accuracy: 4, clarity: 4, completeness: 4, relevance: 4, tone: 4, organization: 4, actionability: 4,
} };

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("crypto", webcrypto);
  mocks.header.mockImplementation((name: string) => name === "x-forwarded-for" ? "192.0.2.1, 192.0.2.2" : undefined);
  mocks.lookup.mockResolvedValue({ data: { result: { promptVersion: 7 } }, error: null });
  mocks.rpc.mockResolvedValue({ data: 10, error: null });
  mocks.upsert.mockResolvedValue({ error: null });
});

describe("rating submission server flow (no generation)", () => {
  it("saves version 7 scores and a hashed rater, upserting repeat ratings", async () => {
    await submitRating({ data: input });
    const digest = await webcrypto.subtle.digest("SHA-256", new TextEncoder().encode("192.0.2.1" + input.cacheKey));
    const expectedHash = Buffer.from(digest).toString("hex");
    expect(mocks.upsert).toHaveBeenCalledWith({
      cache_key: input.cacheKey, prompt_version: 7, rater_hash: expectedHash, ...input.ratings, comment: null,
    }, { onConflict: "cache_key,rater_hash" });
    await submitRating({ data: { ...input, ratings: { ...input.ratings, accuracy: 5 } } });
    expect(mocks.upsert.mock.calls[1]?.[0].rater_hash).toBe(expectedHash);
    expect(mocks.upsert.mock.calls[1]?.[0].accuracy).toBe(5);
    expect(mocks.rpc).toHaveBeenCalledWith("consume_rating_submission", {
      p_key: "rating:192.0.2.1", p_window: expect.stringMatching(/:00:00\.000Z$/),
    });
  });
  it("rejects a cache key that does not exist without consuming quota", async () => {
    mocks.lookup.mockResolvedValue({ data: null, error: null });
    await expect(submitRating({ data: input })).rejects.toThrow("no longer available");
    expect(mocks.rpc).not.toHaveBeenCalled();
    expect(mocks.upsert).not.toHaveBeenCalled();
  });
  it("blocks a submission after the atomic ten-per-hour limit is exhausted", async () => {
    mocks.rpc.mockResolvedValue({ data: null, error: null });
    await expect(submitRating({ data: input })).rejects.toThrow("try again in an hour");
    expect(mocks.upsert).not.toHaveBeenCalled();
  });
  it("fails closed when checking the submission limit fails", async () => {
    mocks.rpc.mockResolvedValue({ data: null, error: { message: "unavailable" } });
    await expect(submitRating({ data: input })).rejects.toThrow("couldn't save");
    expect(mocks.upsert).not.toHaveBeenCalled();
  });
});