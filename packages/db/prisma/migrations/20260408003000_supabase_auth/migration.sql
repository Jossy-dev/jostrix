ALTER TABLE "User"
ADD COLUMN IF NOT EXISTS "supabaseAuthUserId" TEXT,
ADD COLUMN IF NOT EXISTS "lastLoginAt" TIMESTAMP(3);

ALTER TABLE "User"
ALTER COLUMN "passwordHash" DROP NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS "User_supabaseAuthUserId_key" ON "User"("supabaseAuthUserId");
