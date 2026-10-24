CREATE TABLE "RegistrationNotificationEvent" (
  "userId" TEXT NOT NULL PRIMARY KEY,
  "day" TEXT NOT NULL
);
CREATE INDEX "RegistrationNotificationEvent_day_idx" ON "RegistrationNotificationEvent"("day");
-- Include registrations before rollout, without sending historical milestones.
-- Prisma SQLite supports legacy millisecond timestamps and ISO date strings.
INSERT INTO "RegistrationNotificationEvent" ("userId", "day")
SELECT "id", CASE WHEN typeof("createdAt") IN ('integer', 'real')
  THEN strftime('%Y-%m-%d', "createdAt" / 1000.0, 'unixepoch', '+3 hours')
  ELSE strftime('%Y-%m-%d', "createdAt", '+3 hours') END
FROM "User";
