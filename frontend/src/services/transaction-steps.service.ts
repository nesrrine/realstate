import apiClient from "@/lib/api-client";
import type { TransactionPayment } from "./transaction-payments.service";
import type { TransactionDocument } from "./transaction-documents.service";

export type TransactionStepType = "ADVANCE" | "PROMISE" | "FINAL_SALE";
export type TransactionStepStatus = "PENDING" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";
export type TransactionParty = "BUYER" | "SELLER" | "BOTH";
export type PaymentMethod = "CASH" | "CHECK" | "BANK_TRANSFER" | "OTHER";
export type TransactionPaymentStatus = "PENDING" | "VALIDATED" | "CANCELLED";

export interface TransactionStep {
  id: string;
  transactionId: string;
  stepType: TransactionStepType;
  party: TransactionParty;
  status: TransactionStepStatus;
  plannedAmount?: number | null;
  paidAmount?: number | null;
  signingDate?: string | null;
  paymentDate?: string | null;
  paymentMethod?: PaymentMethod | null;
  paymentReference?: string | null;
  receiverName?: string | null;
  notes?: string | null;
  documentUrl?: string | null;
  createdAt: string;
  updatedAt: string;
  payments: TransactionPayment[];
  documents: TransactionDocument[];
}

export interface CreateTransactionStepDto {
  transactionId: string;
  stepType: TransactionStepType;
  party?: TransactionParty;
  status?: TransactionStepStatus;
  plannedAmount?: number;
  signingDate?: string;
  paymentDate?: string;
  paymentMethod?: PaymentMethod;
  paymentReference?: string;
  receiverName?: string;
  notes?: string;
}

export interface UpdateTransactionStepDto {
  party?: TransactionParty;
  status?: TransactionStepStatus;
  plannedAmount?: number;
  signingDate?: string;
  paymentDate?: string;
  paymentMethod?: PaymentMethod;
  paymentReference?: string;
  receiverName?: string;
  notes?: string;
}

export interface TransactionStepFilter {
  page?: number;
  limit?: number;
  transactionId?: string;
  stepType?: TransactionStepType;
  status?: TransactionStepStatus;
}

export interface PaginatedTransactionSteps {
  data: TransactionStep[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNext?: boolean;
    hasPrev?: boolean;
  };
}

export const transactionStepsService = {
  async getAll(
    filters?: TransactionStepFilter,
  ): Promise<PaginatedTransactionSteps> {
    const { transactionId, ...rest } = filters ?? {};
    const { data } = await apiClient.get(
      `/transactions/${transactionId ?? ""}/steps`,
      { params: rest },
    );
    return data;
  },

  async getById(id: string): Promise<TransactionStep> {
    const { data } = await apiClient.get(`/transactions/steps/${id}`);
    return data;
  },

  async create(
    payload: CreateTransactionStepDto,
  ): Promise<TransactionStep> {
    const { data } = await apiClient.post(
      `/transactions/${payload.transactionId}/steps`,
      payload,
    );
    return data;
  },

  async update(
    id: string,
    payload: UpdateTransactionStepDto,
  ): Promise<TransactionStep> {
    const { data } = await apiClient.put(`/transactions/steps/${id}`, payload);
    return data;
  },

  async remove(id: string): Promise<void> {
    await apiClient.delete(`/transactions/steps/${id}`);
  },
};
