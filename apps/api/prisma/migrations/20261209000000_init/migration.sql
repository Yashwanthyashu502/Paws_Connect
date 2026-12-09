-- CreateEnum
CREATE TYPE "pet_type" AS ENUM ('dog', 'cat', 'bird', 'other');

-- CreateEnum
CREATE TYPE "pet_gender" AS ENUM ('male', 'female', 'unknown');

-- CreateEnum
CREATE TYPE "yes_no_unknown" AS ENUM ('yes', 'no', 'partially', 'unknown');

-- CreateEnum
CREATE TYPE "pet_status" AS ENUM ('available', 'reserved', 'adopted', 'removed');

-- CreateEnum
CREATE TYPE "request_status" AS ENUM ('pending', 'approved', 'declined', 'cancelled');

-- CreateEnum
CREATE TYPE "user_role" AS ENUM ('user', 'admin');

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "phone" VARCHAR(15) NOT NULL,
    "name" VARCHAR(60),
    "city" VARCHAR(40),
    "role" "user_role" NOT NULL DEFAULT 'user',
    "phone_verified" BOOLEAN NOT NULL DEFAULT false,
    "is_blocked" BOOLEAN NOT NULL DEFAULT false,
    "deleted_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "otp_codes" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "phone" VARCHAR(15) NOT NULL,
    "code_hash" TEXT NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "expires_at" TIMESTAMPTZ NOT NULL,
    "used_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT "otp_codes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pets" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "owner_id" UUID NOT NULL,
    "name" VARCHAR(40) NOT NULL,
    "type" "pet_type" NOT NULL,
    "breed" VARCHAR(40),
    "age_months" INTEGER NOT NULL CHECK ("age_months" BETWEEN 0 AND 300),
    "gender" "pet_gender" NOT NULL,
    "vaccinated" "yes_no_unknown" NOT NULL,
    "neutered" "yes_no_unknown" NOT NULL,
    "temperament" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "reason" VARCHAR(500) NOT NULL,
    "city" VARCHAR(40) NOT NULL,
    "area" VARCHAR(60),
    "status" "pet_status" NOT NULL DEFAULT 'available',
    "removed_reason" VARCHAR(40),
    "adopted_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT "pets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pet_photos" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "pet_id" UUID NOT NULL,
    "url" TEXT NOT NULL,
    "position" INTEGER NOT NULL,

    CONSTRAINT "pet_photos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "visit_requests" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "pet_id" UUID NOT NULL,
    "requester_id" UUID NOT NULL,
    "home_type" VARCHAR(20) NOT NULL,
    "has_other_pets" BOOLEAN NOT NULL,
    "other_pets_note" VARCHAR(100),
    "experience" VARCHAR(20) NOT NULL,
    "message" VARCHAR(500) NOT NULL,
    "status" "request_status" NOT NULL DEFAULT 'pending',
    "decided_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT "visit_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reports" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "pet_id" UUID NOT NULL,
    "reporter_id" UUID NOT NULL,
    "reason" VARCHAR(30) NOT NULL,
    "details" VARCHAR(300),
    "resolved_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT "reports_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_phone_key" ON "users"("phone");

-- CreateIndex
CREATE INDEX "otp_codes_phone_created_at_idx" ON "otp_codes"("phone", "created_at" DESC);

-- CreateIndex
CREATE INDEX "pets_city_status_type_created_at_idx" ON "pets"("city", "status", "type", "created_at" DESC);

-- CreateIndex
CREATE INDEX "pets_owner_id_idx" ON "pets"("owner_id");

-- CreateIndex
CREATE UNIQUE INDEX "pet_photos_pet_id_position_key" ON "pet_photos"("pet_id", "position");

-- CreateIndex
CREATE UNIQUE INDEX "one_pending_request" ON "visit_requests"("pet_id", "requester_id") WHERE ("status" = 'pending');

-- CreateIndex
CREATE UNIQUE INDEX "reports_pet_id_reporter_id_key" ON "reports"("pet_id", "reporter_id");

-- AddForeignKey
ALTER TABLE "pets" ADD CONSTRAINT "pets_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pet_photos" ADD CONSTRAINT "pet_photos_pet_id_fkey" FOREIGN KEY ("pet_id") REFERENCES "pets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "visit_requests" ADD CONSTRAINT "visit_requests_pet_id_fkey" FOREIGN KEY ("pet_id") REFERENCES "pets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "visit_requests" ADD CONSTRAINT "visit_requests_requester_id_fkey" FOREIGN KEY ("requester_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reports" ADD CONSTRAINT "reports_pet_id_fkey" FOREIGN KEY ("pet_id") REFERENCES "pets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reports" ADD CONSTRAINT "reports_reporter_id_fkey" FOREIGN KEY ("reporter_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
