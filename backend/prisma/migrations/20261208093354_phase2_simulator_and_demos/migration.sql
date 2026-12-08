-- CreateTable
CREATE TABLE "MarketingSimulation" (
    "id" TEXT NOT NULL,
    "shareToken" TEXT NOT NULL,
    "workspaceId" TEXT,
    "businessName" TEXT,
    "businessCategory" TEXT NOT NULL,
    "businessLocation" TEXT,
    "productName" TEXT NOT NULL,
    "sellingPrice" DECIMAL(14,2) NOT NULL,
    "productCost" DECIMAL(14,2) NOT NULL,
    "currency" VARCHAR(3) NOT NULL DEFAULT 'INR',
    "totalBudget" DECIMAL(14,2) NOT NULL,
    "campaignDuration" TEXT NOT NULL,
    "targetAudience" TEXT,
    "resultsJson" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MarketingSimulation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SimulationChannelAllocation" (
    "id" TEXT NOT NULL,
    "simulationId" TEXT NOT NULL,
    "channelCode" TEXT NOT NULL,
    "channelName" TEXT NOT NULL,
    "calculationModel" TEXT NOT NULL,
    "allocatedBudget" DECIMAL(14,2) NOT NULL,
    "estimatedCpc" DECIMAL(14,2),
    "estimatedVisits" DECIMAL(14,2),
    "leadConversionRatePct" DECIMAL(6,2) NOT NULL,
    "leadToCustomerRatePct" DECIMAL(6,2) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SimulationChannelAllocation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SimulationScenario" (
    "id" TEXT NOT NULL,
    "simulationId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "cpcMultiplier" DECIMAL(6,2) NOT NULL,
    "trafficMultiplier" DECIMAL(6,2) NOT NULL,
    "conversionMultiplier" DECIMAL(6,2) NOT NULL,
    "summaryJson" JSONB NOT NULL,

    CONSTRAINT "SimulationScenario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DemoBusinessProfile" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "shortDescription" TEXT NOT NULL,
    "exampleProduct" TEXT NOT NULL,
    "sellingPrice" DECIMAL(14,2) NOT NULL,
    "variableCost" DECIMAL(14,2) NOT NULL,
    "currency" VARCHAR(3) NOT NULL,
    "marketingBudget" DECIMAL(14,2) NOT NULL,
    "disclaimer" TEXT NOT NULL,
    "dashboardJson" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DemoBusinessProfile_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "MarketingSimulation_shareToken_key" ON "MarketingSimulation"("shareToken");

-- CreateIndex
CREATE INDEX "MarketingSimulation_workspaceId_idx" ON "MarketingSimulation"("workspaceId");

-- CreateIndex
CREATE INDEX "MarketingSimulation_shareToken_idx" ON "MarketingSimulation"("shareToken");

-- CreateIndex
CREATE INDEX "SimulationChannelAllocation_simulationId_idx" ON "SimulationChannelAllocation"("simulationId");

-- CreateIndex
CREATE INDEX "SimulationScenario_simulationId_idx" ON "SimulationScenario"("simulationId");

-- CreateIndex
CREATE UNIQUE INDEX "DemoBusinessProfile_slug_key" ON "DemoBusinessProfile"("slug");

-- CreateIndex
CREATE INDEX "DemoBusinessProfile_slug_idx" ON "DemoBusinessProfile"("slug");

-- AddForeignKey
ALTER TABLE "MarketingSimulation" ADD CONSTRAINT "MarketingSimulation_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SimulationChannelAllocation" ADD CONSTRAINT "SimulationChannelAllocation_simulationId_fkey" FOREIGN KEY ("simulationId") REFERENCES "MarketingSimulation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SimulationScenario" ADD CONSTRAINT "SimulationScenario_simulationId_fkey" FOREIGN KEY ("simulationId") REFERENCES "MarketingSimulation"("id") ON DELETE CASCADE ON UPDATE CASCADE;
