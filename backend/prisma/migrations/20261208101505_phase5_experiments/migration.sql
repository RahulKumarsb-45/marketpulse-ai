-- CreateEnum
CREATE TYPE "ExperimentStatus" AS ENUM ('DRAFT', 'SCHEDULED', 'RUNNING', 'PAUSED', 'COMPLETED', 'CANCELLED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "ExperimentDecisionType" AS ENUM ('ADOPT_TREATMENT', 'KEEP_CONTROL', 'CONTINUE_TESTING', 'INCONCLUSIVE', 'REJECT_BOTH');

-- CreateTable
CREATE TABLE "Experiment" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "campaignId" TEXT,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "objective" TEXT NOT NULL,
    "hypothesis" TEXT NOT NULL,
    "primaryMetric" TEXT NOT NULL,
    "secondaryMetrics" JSONB,
    "startDate" DATE NOT NULL,
    "endDate" DATE NOT NULL,
    "targetAudience" TEXT,
    "channel" TEXT NOT NULL,
    "experimentType" TEXT NOT NULL,
    "minimumSampleSize" INTEGER,
    "minimumDetectableEffect" DECIMAL(6,2),
    "confidenceLevel" INTEGER NOT NULL DEFAULT 95,
    "status" "ExperimentStatus" NOT NULL DEFAULT 'DRAFT',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Experiment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExperimentVariant" (
    "id" TEXT NOT NULL,
    "experimentId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "isControl" BOOLEAN NOT NULL DEFAULT false,
    "description" TEXT,
    "hypothesis" TEXT,
    "channel" TEXT NOT NULL,
    "creativeDescription" TEXT,
    "landingPageUrl" TEXT,
    "budgetAllocation" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "targetAudience" TEXT,
    "startDate" DATE,
    "endDate" DATE,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ExperimentVariant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExperimentObservation" (
    "id" TEXT NOT NULL,
    "experimentId" TEXT NOT NULL,
    "variantId" TEXT NOT NULL,
    "reportDate" DATE NOT NULL,
    "source" TEXT NOT NULL DEFAULT 'MANUAL',
    "impressions" INTEGER NOT NULL DEFAULT 0,
    "reach" INTEGER NOT NULL DEFAULT 0,
    "clicks" INTEGER NOT NULL DEFAULT 0,
    "visitors" INTEGER NOT NULL DEFAULT 0,
    "leads" INTEGER NOT NULL DEFAULT 0,
    "qualifiedLeads" INTEGER NOT NULL DEFAULT 0,
    "customers" INTEGER NOT NULL DEFAULT 0,
    "conversions" INTEGER NOT NULL DEFAULT 0,
    "revenue" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "spend" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ExperimentObservation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExperimentDecision" (
    "id" TEXT NOT NULL,
    "experimentId" TEXT NOT NULL,
    "decision" "ExperimentDecisionType" NOT NULL,
    "actorId" TEXT,
    "explanation" TEXT NOT NULL,
    "supportingEvidence" TEXT,
    "businessConsiderations" TEXT,
    "statisticalSnapshot" JSONB,
    "decidedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ExperimentDecision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExperimentActivity" (
    "id" TEXT NOT NULL,
    "experimentId" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "actorId" TEXT,
    "eventType" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ExperimentActivity_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExperimentAmendment" (
    "id" TEXT NOT NULL,
    "experimentId" TEXT NOT NULL,
    "actorId" TEXT,
    "fieldChanged" TEXT NOT NULL,
    "previousValue" TEXT NOT NULL,
    "newValue" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ExperimentAmendment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DemoExperiment" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "demoBusinessSlug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "objective" TEXT NOT NULL,
    "hypothesis" TEXT NOT NULL,
    "primaryMetric" TEXT NOT NULL,
    "channel" TEXT NOT NULL,
    "experimentType" TEXT NOT NULL,
    "disclaimer" TEXT NOT NULL,
    "dashboardJson" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DemoExperiment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Experiment_workspaceId_status_idx" ON "Experiment"("workspaceId", "status");

-- CreateIndex
CREATE INDEX "Experiment_businessId_idx" ON "Experiment"("businessId");

-- CreateIndex
CREATE INDEX "Experiment_productId_idx" ON "Experiment"("productId");

-- CreateIndex
CREATE INDEX "Experiment_campaignId_idx" ON "Experiment"("campaignId");

-- CreateIndex
CREATE INDEX "ExperimentVariant_experimentId_idx" ON "ExperimentVariant"("experimentId");

-- CreateIndex
CREATE INDEX "ExperimentObservation_experimentId_reportDate_idx" ON "ExperimentObservation"("experimentId", "reportDate");

-- CreateIndex
CREATE UNIQUE INDEX "ExperimentObservation_variantId_reportDate_source_key" ON "ExperimentObservation"("variantId", "reportDate", "source");

-- CreateIndex
CREATE INDEX "ExperimentDecision_experimentId_decidedAt_idx" ON "ExperimentDecision"("experimentId", "decidedAt");

-- CreateIndex
CREATE INDEX "ExperimentActivity_experimentId_createdAt_idx" ON "ExperimentActivity"("experimentId", "createdAt");

-- CreateIndex
CREATE INDEX "ExperimentActivity_workspaceId_idx" ON "ExperimentActivity"("workspaceId");

-- CreateIndex
CREATE INDEX "ExperimentAmendment_experimentId_createdAt_idx" ON "ExperimentAmendment"("experimentId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "DemoExperiment_slug_key" ON "DemoExperiment"("slug");

-- CreateIndex
CREATE INDEX "DemoExperiment_demoBusinessSlug_idx" ON "DemoExperiment"("demoBusinessSlug");

-- AddForeignKey
ALTER TABLE "Experiment" ADD CONSTRAINT "Experiment_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Experiment" ADD CONSTRAINT "Experiment_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Experiment" ADD CONSTRAINT "Experiment_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Experiment" ADD CONSTRAINT "Experiment_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "Campaign"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExperimentVariant" ADD CONSTRAINT "ExperimentVariant_experimentId_fkey" FOREIGN KEY ("experimentId") REFERENCES "Experiment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExperimentObservation" ADD CONSTRAINT "ExperimentObservation_experimentId_fkey" FOREIGN KEY ("experimentId") REFERENCES "Experiment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExperimentObservation" ADD CONSTRAINT "ExperimentObservation_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "ExperimentVariant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExperimentDecision" ADD CONSTRAINT "ExperimentDecision_experimentId_fkey" FOREIGN KEY ("experimentId") REFERENCES "Experiment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExperimentDecision" ADD CONSTRAINT "ExperimentDecision_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExperimentActivity" ADD CONSTRAINT "ExperimentActivity_experimentId_fkey" FOREIGN KEY ("experimentId") REFERENCES "Experiment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExperimentActivity" ADD CONSTRAINT "ExperimentActivity_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExperimentAmendment" ADD CONSTRAINT "ExperimentAmendment_experimentId_fkey" FOREIGN KEY ("experimentId") REFERENCES "Experiment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExperimentAmendment" ADD CONSTRAINT "ExperimentAmendment_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
