-- CreateTable
CREATE TABLE "ChatTrace" (
    "id" SERIAL NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sessionId" INTEGER,
    "userId" INTEGER,
    "mode" TEXT NOT NULL,
    "lang" TEXT NOT NULL,
    "intent" TEXT NOT NULL,
    "verdict" TEXT NOT NULL,
    "question" TEXT NOT NULL,
    "reply" TEXT NOT NULL,
    "tools" JSONB,
    "sources" JSONB,
    "ticketId" INTEGER,
    "model" TEXT,
    "inputTokens" INTEGER,
    "outputTokens" INTEGER,
    "latencyMs" INTEGER NOT NULL,

    CONSTRAINT "ChatTrace_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ChatTrace_createdAt_idx" ON "ChatTrace"("createdAt");

-- CreateIndex
CREATE INDEX "ChatTrace_verdict_idx" ON "ChatTrace"("verdict");
