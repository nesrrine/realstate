-- CreateTransactionStepType
CREATE TYPE "TransactionStepType" AS ENUM ('ADVANCE', 'PROMISE', 'FINAL_SALE');

-- CreateTransactionStepStatus
CREATE TYPE "TransactionStepStatus" AS ENUM ('PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED');

-- CreatePaymentMethod
CREATE TYPE "PaymentMethod" AS ENUM ('CASH', 'CHECK', 'BANK_TRANSFER', 'OTHER');

-- CreateTransactionPaymentStatus
CREATE TYPE "TransactionPaymentStatus" AS ENUM ('PENDING', 'VALIDATED', 'CANCELLED');

-- AlterCashEntryType
ALTER TYPE "CashEntryType" ADD VALUE IF NOT EXISTS 'TRANSACTION_PAYMENT';

-- CreateTable
CREATE TABLE "transaction_steps" (
    "id" TEXT NOT NULL,
    "transactionId" TEXT NOT NULL,
    "stepType" "TransactionStepType" NOT NULL,
    "status" "TransactionStepStatus" NOT NULL DEFAULT 'PENDING',
    "plannedAmount" DECIMAL(12,2),
    "paidAmount" DECIMAL(12,2),
    "signingDate" TIMESTAMP(3),
    "paymentDate" TIMESTAMP(3),
    "paymentMethod" "PaymentMethod",
    "paymentReference" TEXT,
    "receiverName" TEXT,
    "notes" TEXT,
    "documentUrl" TEXT,
    "documentStorageKey" TEXT,
    "documentMimeType" TEXT,
    "documentOriginalName" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "transaction_steps_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "transaction_payments" (
    "id" TEXT NOT NULL,
    "transactionId" TEXT NOT NULL,
    "stepId" TEXT NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "date" DATE NOT NULL,
    "paymentMethod" "PaymentMethod" NOT NULL,
    "reference" TEXT,
    "status" "TransactionPaymentStatus" NOT NULL DEFAULT 'PENDING',
    "justificationUrl" TEXT,
    "justificationStorageKey" TEXT,
    "justificationMimeType" TEXT,
    "justificationOriginalName" TEXT,
    "agentId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "transaction_payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "transaction_documents" (
    "id" TEXT NOT NULL,
    "transactionId" TEXT NOT NULL,
    "stepId" TEXT,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "url" TEXT NOT NULL,
    "storageKey" TEXT NOT NULL,
    "size" INTEGER,
    "mimeType" TEXT,
    "originalName" TEXT,
    "category" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "transaction_documents_pkey" PRIMARY KEY ("id")
);

-- AlterTable
ALTER TABLE "cash_entries" ADD COLUMN "transactionPaymentId" TEXT UNIQUE;

-- AddForeignKey
ALTER TABLE "transaction_steps" ADD CONSTRAINT "transaction_steps_transactionId_fkey" FOREIGN KEY ("transactionId") REFERENCES "transactions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transaction_payments" ADD CONSTRAINT "transaction_payments_transactionId_fkey" FOREIGN KEY ("transactionId") REFERENCES "transactions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transaction_payments" ADD CONSTRAINT "transaction_payments_stepId_fkey" FOREIGN KEY ("stepId") REFERENCES "transaction_steps"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transaction_payments" ADD CONSTRAINT "transaction_payments_agentId_fkey" FOREIGN KEY ("agentId") REFERENCES "agents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transaction_documents" ADD CONSTRAINT "transaction_documents_transactionId_fkey" FOREIGN KEY ("transactionId") REFERENCES "transactions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transaction_documents" ADD CONSTRAINT "transaction_documents_stepId_fkey" FOREIGN KEY ("stepId") REFERENCES "transaction_steps"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cash_entries" ADD CONSTRAINT "cash_entries_transactionPaymentId_fkey" FOREIGN KEY ("transactionPaymentId") REFERENCES "transaction_payments"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- CreateIndex
CREATE INDEX "transaction_steps_transactionId_idx" ON "transaction_steps"("transactionId");

-- CreateIndex
CREATE INDEX "transaction_steps_stepType_idx" ON "transaction_steps"("stepType");

-- CreateIndex
CREATE INDEX "transaction_steps_status_idx" ON "transaction_steps"("status");

-- CreateIndex
CREATE INDEX "transaction_payments_transactionId_idx" ON "transaction_payments"("transactionId");

-- CreateIndex
CREATE INDEX "transaction_payments_stepId_idx" ON "transaction_payments"("stepId");

-- CreateIndex
CREATE INDEX "transaction_payments_status_idx" ON "transaction_payments"("status");

-- CreateIndex
CREATE INDEX "transaction_payments_agentId_idx" ON "transaction_payments"("agentId");

-- CreateIndex
CREATE INDEX "transaction_payments_date_idx" ON "transaction_payments"("date");

-- CreateIndex
CREATE INDEX "transaction_documents_transactionId_idx" ON "transaction_documents"("transactionId");

-- CreateIndex
CREATE INDEX "transaction_documents_stepId_idx" ON "transaction_documents"("stepId");

-- CreateIndex
CREATE INDEX "cash_entries_transactionPaymentId_idx" ON "cash_entries"("transactionPaymentId");
