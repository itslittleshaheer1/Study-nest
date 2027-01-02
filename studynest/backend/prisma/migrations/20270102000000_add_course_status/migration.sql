-- CreateEnum
CREATE TYPE "CourseStatus" AS ENUM ('DRAFT', 'PUBLISHED');

-- AlterTable: default new courses to DRAFT for safe publishing workflow
ALTER TABLE "Course" ADD COLUMN "status" "CourseStatus" NOT NULL DEFAULT 'DRAFT';

-- Preserve visibility of courses that already existed prior to this migration
UPDATE "Course" SET "status" = 'PUBLISHED';

-- CreateIndex
CREATE INDEX "Course_status_idx" ON "Course"("status");

-- CreateIndex
CREATE INDEX "Course_status_category_level_idx" ON "Course"("status", "category", "level");
