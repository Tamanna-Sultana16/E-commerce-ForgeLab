-- CreateTable
CREATE TABLE "LoginRateLimit" (
    "key" TEXT NOT NULL PRIMARY KEY,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "windowStart" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lockedUntil" DATETIME
);

-- CreateIndex
CREATE INDEX "LoginRateLimit_lockedUntil_idx" ON "LoginRateLimit"("lockedUntil");
