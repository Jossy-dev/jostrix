-- CreateEnum
CREATE TYPE "SuspensionReason" AS ENUM ('QUOTA', 'ADMIN');

-- AlterTable
ALTER TABLE "Database" ADD COLUMN     "memoryMb" INTEGER NOT NULL DEFAULT 64,
ADD COLUMN     "suspensionReason" "SuspensionReason",
ADD COLUMN     "usagePeriodStart" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "disabledAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "UsageCursor" (
    "databaseId" TEXT NOT NULL,
    "runId" TEXT NOT NULL,
    "commands" BIGINT NOT NULL,
    "busyMicros" BIGINT NOT NULL,
    "networkBytes" BIGINT NOT NULL,
    "sampledAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UsageCursor_pkey" PRIMARY KEY ("databaseId")
);

-- CreateIndex
CREATE INDEX "APIKey_secretHash_idx" ON "APIKey"("secretHash");

-- CreateIndex
CREATE INDEX "Database_organizationId_deletedAt_idx" ON "Database"("organizationId", "deletedAt");

-- CreateIndex
CREATE INDEX "Database_hostId_deletedAt_idx" ON "Database"("hostId", "deletedAt");

-- CreateIndex
CREATE INDEX "ProvisioningTask_status_createdAt_idx" ON "ProvisioningTask"("status", "createdAt");

-- AddForeignKey
ALTER TABLE "UsageCursor" ADD CONSTRAINT "UsageCursor_databaseId_fkey" FOREIGN KEY ("databaseId") REFERENCES "Database"("id") ON DELETE CASCADE ON UPDATE CASCADE;

