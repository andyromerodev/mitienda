import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  CATALOG_PAGE_SIZE,
  isCatalogChangeAfter,
  paginateCatalog,
  parseCatalogWindow,
} from "./catalog-delta";

const CURSOR = new Date("2026-12-21T12:00:00.000Z");
const BEFORE = new Date("2026-12-21T11:59:59.000Z");
const AFTER = new Date("2026-12-21T12:00:01.000Z");

describe("catalog delta domain", () => {
  describe("parseCatalogWindow", () => {
    it("defaults to a full catalog from offset zero", () => {
      const parsed = parseCatalogWindow(new URLSearchParams());
      assert.deepEqual(parsed, { ok: true, window: { updatedAfter: null, desde: 0 } });
    });

    it("parses an ISO updatedAfter and a non-negative integer desde", () => {
      const parsed = parseCatalogWindow(
        new URLSearchParams({ updatedAfter: "2026-12-20T00:00:00.000Z", desde: "3000" }),
      );
      assert.deepEqual(parsed, {
        ok: true,
        window: { updatedAfter: new Date("2026-12-20T00:00:00.000Z"), desde: 3000 },
      });
    });

    it("treats an empty updatedAfter as a full catalog", () => {
      const parsed = parseCatalogWindow(new URLSearchParams({ updatedAfter: "", desde: "0" }));
      assert.deepEqual(parsed, { ok: true, window: { updatedAfter: null, desde: 0 } });
    });

    it("rejects an invalid updatedAfter", () => {
      const parsed = parseCatalogWindow(new URLSearchParams({ updatedAfter: "not-a-date" }));
      assert.deepEqual(parsed, { ok: false, error: "Parámetro updatedAfter inválido." });
    });

    it("rejects an invalid desde", () => {
      for (const raw of ["-1", "1.5", "abc", "", "999999999999999999999"]) {
        const parsed = parseCatalogWindow(new URLSearchParams({ desde: raw }));
        assert.deepEqual(parsed, { ok: false, error: "Parámetro desde inválido." }, `desde=${raw}`);
      }
    });
  });

  describe("isCatalogChangeAfter", () => {
    it("includes a variant when its product changed after the cursor", () => {
      assert.equal(
        isCatalogChangeAfter(
          { productUpdatedAt: AFTER, variantUpdatedAt: BEFORE, lastMovementAt: null },
          CURSOR,
        ),
        true,
      );
    });

    it("includes a variant when the variant itself changed after the cursor", () => {
      assert.equal(
        isCatalogChangeAfter(
          { productUpdatedAt: BEFORE, variantUpdatedAt: AFTER, lastMovementAt: BEFORE },
          CURSOR,
        ),
        true,
      );
    });

    it("includes a variant when it has an inventory movement after the cursor", () => {
      assert.equal(
        isCatalogChangeAfter(
          { productUpdatedAt: BEFORE, variantUpdatedAt: BEFORE, lastMovementAt: AFTER },
          CURSOR,
        ),
        true,
      );
    });

    it("excludes a variant with no change after the cursor", () => {
      assert.equal(
        isCatalogChangeAfter(
          { productUpdatedAt: BEFORE, variantUpdatedAt: BEFORE, lastMovementAt: null },
          CURSOR,
        ),
        false,
      );
      assert.equal(
        isCatalogChangeAfter(
          { productUpdatedAt: BEFORE, variantUpdatedAt: BEFORE, lastMovementAt: BEFORE },
          CURSOR,
        ),
        false,
      );
      assert.equal(
        isCatalogChangeAfter(
          { productUpdatedAt: CURSOR, variantUpdatedAt: CURSOR, lastMovementAt: CURSOR },
          CURSOR,
        ),
        false,
      );
    });
  });

  describe("paginateCatalog", () => {
    it("uses a page size of 3000", () => {
      assert.equal(CATALOG_PAGE_SIZE, 3000);
    });

    it("returns a complete page when rows fit in the page size", () => {
      const rows = [1, 2, 3];
      assert.deepEqual(paginateCatalog(rows, 0, 3), {
        items: [1, 2, 3],
        completo: true,
        siguiente: null,
      });
    });

    it("returns siguiente when there are more rows than the page size", () => {
      const rows = Array.from({ length: 3001 }, (_, index) => index);
      const page = paginateCatalog(rows, 0);
      assert.equal(page.items.length, 3000);
      assert.equal(page.items[0], 0);
      assert.equal(page.items[2999], 2999);
      assert.equal(page.completo, false);
      assert.equal(page.siguiente, 3000);
    });

    it("adds the current offset to siguiente", () => {
      const page = paginateCatalog([1, 2, 3, 4], 3000, 3);
      assert.deepEqual(page, { items: [1, 2, 3], completo: false, siguiente: 3003 });
    });

    it("treats an empty result as complete", () => {
      assert.deepEqual(paginateCatalog([], 6000), { items: [], completo: true, siguiente: null });
    });
  });
});
