-- Planned email queue for delayed lifecycle emails.
CREATE TABLE "PlannedEmail" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "userId" TEXT,
  "type" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'PENDING',
  "toEmail" TEXT NOT NULL,
  "subject" TEXT NOT NULL,
  "textBody" TEXT NOT NULL,
  "scheduledFor" DATETIME NOT NULL,
  "sentAt" DATETIME,
  "processedAt" DATETIME,
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "lastError" TEXT,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL,
  CONSTRAINT "PlannedEmail_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User" ("id")
    ON DELETE SET NULL
    ON UPDATE CASCADE
);

CREATE INDEX "PlannedEmail_status_scheduledFor_idx"
  ON "PlannedEmail"("status", "scheduledFor");

CREATE INDEX "PlannedEmail_userId_createdAt_idx"
  ON "PlannedEmail"("userId", "createdAt");
