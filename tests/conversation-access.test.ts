import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

test("website and MCP share allowances, serialize competing saves and accept export retries", async () => {
  const dir = mkdtempSync(join(tmpdir(), "textfaker-access-"));
  process.env.DATABASE_URL = "file:" + join(dir, "test.db");
  writeFileSync(join(dir,"test.db"),"");
  execFileSync(
    "node",
    ["node_modules/prisma/build/index.js", "db", "push"],
    { stdio: "pipe" },
  );
  const { prisma } = await import("../src/lib/prisma");
  const { consumeToolUse, recordGeneration, getGenerationAccessSnapshot } =
    await import("../src/lib/server/generation-access");
  try {
    const guest = {
      toolSlug: "fake-text-message",
      userId: null,
      anonymousCookieId: "test-guest",
    };
    const receipts = ["a", "b"].map((x) => x.repeat(64));
    const saves = await Promise.all(
      receipts.map((exportId) => consumeToolUse({ ...guest, exportId })),
    );
    const winner = saves.findIndex((s) => s.authorized);
    assert.equal(saves.filter((s) => s.authorized).length, 1);
    assert.equal(
      (await consumeToolUse({ ...guest, exportId: receipts[winner] }))
        .authorized,
      true,
    );
    assert.equal(
      (await getGenerationAccessSnapshot(guest)).access,
      "needs_login",
    );
    const { id: userId } = await prisma.user.create({ data: {} });
    const account = { ...guest, userId };
    assert.equal((await recordGeneration(account)).access, "needs_payment");
    assert.equal(
      (await consumeToolUse({ ...account, exportId: receipts[winner] }))
        .authorized,
      false,
    );
    await prisma.user.update({
      where: { id: userId },
      data: { hasLifetimeAccess: true },
    });
    for (const exportId of receipts)
      assert.equal(
        (await consumeToolUse({ ...account, exportId })).authorized,
        true,
      );
    assert.equal(await prisma.generationEvent.count(), 4);
  } finally {
    await prisma.$disconnect();
    rmSync(dir, { recursive: true, force: true });
  }
});
