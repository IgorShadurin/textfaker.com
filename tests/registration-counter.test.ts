import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdtempSync, rmSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

test("durable daily counter: migration, midnight, duplicates, concurrency and milestones", async () => {
  const dir = mkdtempSync(join(tmpdir(), "registration-counter-"));
  process.env.DATABASE_URL = `file:${join(dir, "test.db")}`;
  const { prisma } = await import("../src/lib/prisma");
  const { recordRegistration, registrationDay, registrationMilestoneMessage } = await import("../src/lib/server/registration-counter");
  try {
    await prisma.$executeRawUnsafe('CREATE TABLE "User" ("id" TEXT PRIMARY KEY, "createdAt" DATETIME NOT NULL)');
    await prisma.$executeRawUnsafe(`INSERT INTO "User" VALUES ('legacy-ms', 1792875600000), ('legacy-iso', '2026-10-24T21:00:00.000Z')`);
    const sql = readFileSync(new URL("../prisma/migrations/20261024233000_registration_notification_counter/migration.sql", import.meta.url), "utf8");
    for (const statement of sql.split(";").filter(s => s.trim())) await prisma.$executeRawUnsafe(statement);
    assert.equal(await prisma.registrationNotificationEvent.count(), 2);
    assert.equal(await recordRegistration("legacy-iso"), null);
    assert.equal(registrationDay(new Date("2026-10-24T20:59:59.999Z")), "2026-10-24");
    assert.equal(registrationDay(new Date("2026-10-24T21:00:00.000Z")), "2026-10-25");
    for (let i = 1; i <= 30; i++) await prisma.$executeRaw`INSERT INTO "User" VALUES (${`new-${i}`}, ${new Date("2026-10-26T09:00:00Z").toISOString()})`;
    const counts = await Promise.all(Array.from({length: 30}, (_, i) => recordRegistration(`new-${i+1}`)));
    assert.deepEqual(counts.toSorted((a,b) => a! - b!), Array.from({length:30},(_,i)=>i+1));
    const messages = counts.map(n => registrationMilestoneMessage("SITE", n)).filter(Boolean);
    assert.deepEqual(messages.sort(), [10,20,30].map(n => `[SITE] 👤 ${n} Users Registered`));
    assert.equal(await recordRegistration("new-10"), null);
    await prisma.$executeRaw`DELETE FROM "User" WHERE "id" = ${"new-1"}`;
    assert.equal(await prisma.registrationNotificationEvent.count({where:{day:"2026-10-26"}}), 30);
    await prisma.$disconnect();
    assert.equal(await prisma.registrationNotificationEvent.count({where:{day:"2026-10-26"}}), 30);
    assert.equal(registrationMilestoneMessage("SITE", null), null);
  } finally {
    await prisma.$disconnect();
    rmSync(dir, {recursive:true, force:true});
  }
});

test("daily_10 sends only milestones and each_user preserves legacy messages", async () => {
  process.env.TELEGRAM_BOT_TOKEN = "test-token";
  process.env.TELEGRAM_CHAT_ID = "test-chat";
  process.env.TELEGRAM_REGISTRATION_NOTIFICATIONS_ENABLED = "true";
  const previousFetch = globalThis.fetch;
  const messages: string[] = [];
  globalThis.fetch = async (_url, init) => {
    messages.push(JSON.parse(String(init?.body)).text);
    return new Response(JSON.stringify({ok:true}), {status:200});
  };
  try {
    const { sendTelegramNewUserRegistrationNotification: send } = await import("../src/lib/server/telegram-notifications");
    process.env.TELEGRAM_REGISTRATION_NOTIFICATION_MODE = "daily_10";
    for (let count = 1; count <= 30; count++) {
      await send({ userId: `u-${count}`, name: "Test", email: "test@example.com", dailyRegistrationCount: count });
    }
    await send({ userId: "duplicate", name: "Test", email: null, dailyRegistrationCount: null });
    assert.deepEqual(messages, [10,20,30].map(n => `[textfaker.com] 👤 ${n} Users Registered`));
    process.env.TELEGRAM_REGISTRATION_NOTIFICATION_MODE = "each_user";
    await send({ userId: "legacy", name: "Test", email: "test@example.com", dailyRegistrationCount: 31 });
    assert.equal(messages.length, 4);
    assert.match(messages[3], /New [Uu]ser [Rr]egistration/);
    assert.match(messages[3], /test@example.com/);
  } finally {
    globalThis.fetch = previousFetch;
    delete process.env.TELEGRAM_REGISTRATION_NOTIFICATION_MODE;
  }
});
