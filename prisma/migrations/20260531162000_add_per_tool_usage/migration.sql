-- Per-tool usage counters. Existing generator counts become the
-- fake-text-message tool usage so previous free-use consumption is preserved.
CREATE TABLE "UserToolUsage" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "userId" TEXT NOT NULL,
  "toolSlug" TEXT NOT NULL,
  "useCount" INTEGER NOT NULL DEFAULT 0,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL,
  CONSTRAINT "UserToolUsage_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User" ("id")
    ON DELETE CASCADE
    ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "UserToolUsage_userId_toolSlug_key"
  ON "UserToolUsage"("userId", "toolSlug");

CREATE INDEX "UserToolUsage_toolSlug_idx"
  ON "UserToolUsage"("toolSlug");

CREATE TABLE "AnonymousToolUsage" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "anonymousVisitorId" TEXT NOT NULL,
  "toolSlug" TEXT NOT NULL,
  "useCount" INTEGER NOT NULL DEFAULT 0,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL,
  CONSTRAINT "AnonymousToolUsage_anonymousVisitorId_fkey"
    FOREIGN KEY ("anonymousVisitorId") REFERENCES "AnonymousVisitor" ("id")
    ON DELETE CASCADE
    ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "AnonymousToolUsage_anonymousVisitorId_toolSlug_key"
  ON "AnonymousToolUsage"("anonymousVisitorId", "toolSlug");

CREATE INDEX "AnonymousToolUsage_toolSlug_idx"
  ON "AnonymousToolUsage"("toolSlug");

INSERT INTO "UserToolUsage" (
  "id",
  "userId",
  "toolSlug",
  "useCount",
  "createdAt",
  "updatedAt"
)
SELECT
  lower(hex(randomblob(16))),
  "id",
  'fake-text-message',
  "generationCount",
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
FROM "User"
WHERE "generationCount" > 0;

INSERT INTO "AnonymousToolUsage" (
  "id",
  "anonymousVisitorId",
  "toolSlug",
  "useCount",
  "createdAt",
  "updatedAt"
)
SELECT
  lower(hex(randomblob(16))),
  "id",
  'fake-text-message',
  "generationCount",
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
FROM "AnonymousVisitor"
WHERE "generationCount" > 0;

ALTER TABLE "GenerationEvent"
  ADD COLUMN "toolSlug" TEXT NOT NULL DEFAULT 'fake-text-message';

CREATE INDEX "GenerationEvent_toolSlug_createdAt_idx"
  ON "GenerationEvent"("toolSlug", "createdAt");
