CREATE TABLE "EmailContact" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "audience" TEXT NOT NULL DEFAULT 'textfaker',
    "email" TEXT NOT NULL,
    "userId" TEXT,
    "name" TEXT,
    "marketingSubscribed" BOOLEAN NOT NULL DEFAULT true,
    "subscribedAt" DATETIME,
    "unsubscribedAt" DATETIME,
    "consentSource" TEXT,
    "preferenceToken" TEXT NOT NULL,
    "suppressedAt" DATETIME,
    "suppressionReason" TEXT,
    "suppressionDetails" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "EmailContact_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "EmailContact_preferenceToken_key" ON "EmailContact"("preferenceToken");
CREATE UNIQUE INDEX "EmailContact_audience_email_key" ON "EmailContact"("audience", "email");
CREATE INDEX "EmailContact_userId_idx" ON "EmailContact"("userId");
CREATE INDEX "EmailContact_audience_marketingSubscribed_suppressedAt_idx" ON "EmailContact"("audience", "marketingSubscribed", "suppressedAt");

CREATE TABLE "EmailDeliveryEvent" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "provider" TEXT NOT NULL,
    "providerEventId" TEXT NOT NULL,
    "eventType" TEXT NOT NULL,
    "recipient" TEXT,
    "messageId" TEXT,
    "details" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX "EmailDeliveryEvent_providerEventId_key" ON "EmailDeliveryEvent"("providerEventId");
CREATE INDEX "EmailDeliveryEvent_provider_eventType_createdAt_idx" ON "EmailDeliveryEvent"("provider", "eventType", "createdAt");
CREATE INDEX "EmailDeliveryEvent_recipient_createdAt_idx" ON "EmailDeliveryEvent"("recipient", "createdAt");
