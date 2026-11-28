-- Store product galleries and engineer portfolio photos as normalized records.
CREATE TABLE "ProductImage" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "productId" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "altText" TEXT,
    "position" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ProductImage_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "EngineerPortfolioImage" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "engineerProfileId" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "caption" TEXT,
    "position" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "EngineerPortfolioImage_engineerProfileId_fkey" FOREIGN KEY ("engineerProfileId") REFERENCES "EngineerProfile" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "ProductImage_productId_position_key" ON "ProductImage"("productId", "position");
CREATE INDEX "ProductImage_productId_createdAt_idx" ON "ProductImage"("productId", "createdAt");
CREATE UNIQUE INDEX "EngineerPortfolioImage_engineerProfileId_position_key" ON "EngineerPortfolioImage"("engineerProfileId", "position");
CREATE INDEX "EngineerPortfolioImage_engineerProfileId_createdAt_idx" ON "EngineerPortfolioImage"("engineerProfileId", "createdAt");
