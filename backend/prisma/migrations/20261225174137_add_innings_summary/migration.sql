-- CreateTable
CREATE TABLE "InningsSummary" (
    "id" TEXT NOT NULL,
    "matchId" TEXT NOT NULL,
    "innings" INTEGER NOT NULL,
    "team" TEXT NOT NULL,
    "totalRuns" INTEGER NOT NULL,
    "wickets" INTEGER NOT NULL,
    "legalBalls" INTEGER NOT NULL,
    "runRate" DOUBLE PRECISION NOT NULL,
    "summary" TEXT NOT NULL,
    "keyMoments" TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "InningsSummary_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "InningsSummary_matchId_innings_idx" ON "InningsSummary"("matchId", "innings");

-- CreateIndex
CREATE UNIQUE INDEX "InningsSummary_matchId_innings_key" ON "InningsSummary"("matchId", "innings");

-- AddForeignKey
ALTER TABLE "InningsSummary" ADD CONSTRAINT "InningsSummary_matchId_fkey" FOREIGN KEY ("matchId") REFERENCES "Match"("id") ON DELETE CASCADE ON UPDATE CASCADE;
