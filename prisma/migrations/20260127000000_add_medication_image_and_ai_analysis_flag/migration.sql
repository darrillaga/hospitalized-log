-- AlterTable
ALTER TABLE "Medication" ADD COLUMN "imageUrl" TEXT;

-- AlterTable
ALTER TABLE "FeatureFlag" ADD COLUMN "aiMedicationAnalysis" BOOLEAN NOT NULL DEFAULT false;
