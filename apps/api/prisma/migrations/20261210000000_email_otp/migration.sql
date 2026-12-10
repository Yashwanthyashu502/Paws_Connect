-- AlterTable
ALTER TABLE "users"
  ADD COLUMN "email" VARCHAR(255),
  ADD COLUMN "email_verified" BOOLEAN NOT NULL DEFAULT false,
  ALTER COLUMN "phone" DROP NOT NULL;

-- AlterTable
ALTER TABLE "otp_codes"
  ADD COLUMN "email" VARCHAR(255),
  ALTER COLUMN "phone" DROP NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "otp_codes_email_created_at_idx" ON "otp_codes"("email", "created_at" DESC);
