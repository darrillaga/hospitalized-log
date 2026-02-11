-- AlterEnum
ALTER TYPE "NoteType" ADD VALUE 'WHATSAPP_IMPORT';

-- AlterTable
ALTER TABLE "Note" ADD COLUMN     "source" TEXT,
ADD COLUMN     "sourceHash" TEXT,
ADD COLUMN     "sourceMetadata" JSONB;

-- AlterTable
ALTER TABLE "FeatureFlag" ADD COLUMN     "chatImport" BOOLEAN NOT NULL DEFAULT false;

-- CreateIndex
CREATE INDEX "Note_source_idx" ON "Note"("source");

-- CreateIndex
CREATE UNIQUE INDEX "Note_patientId_sourceHash_key" ON "Note"("patientId", "sourceHash");
