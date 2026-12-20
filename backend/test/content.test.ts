import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getPublicBundle, COLLECTION_FIELDS, payloadToValues, toDbPayload, type CollectionKey } from "../src/content.js";

describe("collection payload mapping", () => {
  it("preserves career highlight arrays for PostgreSQL jsonb columns", () => {
    const highlights = ["Leadership", "Product delivery"];
    const data = {
      highlights,
      imageMediaId: null,
      imageUrl: null,
    };
    const field = COLLECTION_FIELDS.career.find((item) => item.jsonKey === "highlights");

    assert.ok(field);
    assert.equal(field.type, "json");
    const valueIndex = COLLECTION_FIELDS.career.indexOf(field);
    assert.deepEqual(JSON.parse(String(payloadToValues("career", data)[valueIndex])), highlights);
  });

  it("prefers the resolved library image URL over a submitted URL", () => {
    const payload = toDbPayload("ventures", {
      imageMediaId: "media-id",
      imageUrl: "https://example.invalid/original.jpg",
    }, "https://res.cloudinary.com/demo/image/upload/asset.jpg");

    assert.equal(payload.imageUrl, "https://res.cloudinary.com/demo/image/upload/asset.jpg");
  });

  it("does not allow unknown collection keys into SQL field maps", () => {
    const allowed: CollectionKey[] = ["career", "ventures", "achievements", "publications"];
    assert.deepEqual(Object.keys(COLLECTION_FIELDS).sort(), [...allowed].sort());
  });
});

it("resolves the published profile photo and preserves a separate portrait URL", async () => {
  const db = {
    query: async (sql: string) => {
      if (sql.includes("FROM profiles")) return { rows: [{ data: { heroImageMediaId: "asset", portraitUrl: "/portrait.jpg" } }] };
      if (sql.includes("FROM media_assets")) return { rows: [{ id: "asset", url: "/home.jpg" }] };
      return { rows: [] };
    },
  };
  const result = await getPublicBundle(db as unknown as Parameters<typeof getPublicBundle>[0]);
  assert.equal(result.profile?.heroImageUrl, "/home.jpg");
  assert.equal(result.profile?.portraitUrl, "/portrait.jpg");
});
