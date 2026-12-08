ALTER TABLE "GenerationEvent" ADD COLUMN "exportKey" TEXT;
CREATE UNIQUE INDEX "GenerationEvent_exportKey_key" ON "GenerationEvent"("exportKey");
CREATE TABLE "McpGrant" (
  "id" TEXT NOT NULL PRIMARY KEY, "clientId" TEXT NOT NULL,
  "redirectUri" TEXT NOT NULL, "challenge" TEXT NOT NULL,
  "codeHash" TEXT, "accessHash" TEXT, "refreshHash" TEXT,
  "accessExpires" DATETIME NOT NULL, "expires" DATETIME NOT NULL,
  "anonymousCookieId" TEXT NOT NULL, "userId" TEXT,
  FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "McpGrant_codeHash_key" ON "McpGrant"("codeHash");
CREATE UNIQUE INDEX "McpGrant_accessHash_key" ON "McpGrant"("accessHash");
CREATE UNIQUE INDEX "McpGrant_refreshHash_key" ON "McpGrant"("refreshHash");
CREATE INDEX "McpGrant_anonymousCookieId_idx" ON "McpGrant"("anonymousCookieId");
CREATE INDEX "McpGrant_expires_idx" ON "McpGrant"("expires");
