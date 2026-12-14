BEGIN;

-- Create transaction type enum
CREATE TYPE "TransactionType" AS ENUM (
  'TEAM_CREATION',
  'CONTEST_JOINING'
);

-- Update Transaction table
ALTER TABLE "Transaction"
  ALTER COLUMN "teamId" DROP NOT NULL,
  ADD COLUMN "contestEntryId" TEXT,
  ADD COLUMN "type" "TransactionType" NOT NULL DEFAULT 'TEAM_CREATION';

-- Create unique index
CREATE UNIQUE INDEX "Transaction_contestEntryId_key"
ON "Transaction"("contestEntryId");

-- Add foreign key
ALTER TABLE "Transaction"
ADD CONSTRAINT "Transaction_contestEntryId_fkey"
FOREIGN KEY ("contestEntryId")
REFERENCES "ContestEntry"("id")
ON DELETE RESTRICT
ON UPDATE CASCADE;

-- Enforce valid transaction relations
ALTER TABLE "Transaction"
ADD CONSTRAINT "Transaction_type_relation_check"
CHECK (
  (
    "type" = 'TEAM_CREATION'
    AND "teamId" IS NOT NULL
    AND "contestEntryId" IS NULL
  )
  OR
  (
    "type" = 'CONTEST_JOINING'
    AND "teamId" IS NULL
    AND "contestEntryId" IS NOT NULL
  )
);

COMMIT;