-- Budget : ordre d'affichage modifiable par glisser-déposer.
-- Les lignes existantes gardent leur ordre actuel (date de création).

ALTER TABLE "Subscription" ADD COLUMN "position" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Purchase" ADD COLUMN "position" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Salary" ADD COLUMN "position" INTEGER NOT NULL DEFAULT 0;

UPDATE "Subscription" t SET "position" = r.rn
FROM (SELECT "id", ROW_NUMBER() OVER (ORDER BY "createdAt", "id") - 1 AS rn FROM "Subscription") r
WHERE t."id" = r."id";

UPDATE "Purchase" t SET "position" = r.rn
FROM (SELECT "id", ROW_NUMBER() OVER (ORDER BY "createdAt", "id") - 1 AS rn FROM "Purchase") r
WHERE t."id" = r."id";

UPDATE "Salary" t SET "position" = r.rn
FROM (SELECT "id", ROW_NUMBER() OVER (ORDER BY "createdAt", "id") - 1 AS rn FROM "Salary") r
WHERE t."id" = r."id";

CREATE INDEX "Subscription_position_idx" ON "Subscription"("position");
CREATE INDEX "Purchase_position_idx" ON "Purchase"("position");
CREATE INDEX "Salary_position_idx" ON "Salary"("position");
