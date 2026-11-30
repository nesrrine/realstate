import apiClient from "@/lib/api-client";

export type TransactionPaymentStatus = "PENDING" | "VALIDATED" | "CANCELLED";
export type PaymentMethod = "CASH" | "CHECK" | "BANK_TRANSFER" | "OTHER";

export interface TransactionPayment {
  id: string;
  stepId: string;
  transactionId: string;
  amount: number | string;
  date: string;
  paymentMethod: PaymentMethod;
  reference?: string | null;
  status: TransactionPaymentStatus;
  justificationUrl?: string | null;
  agentId: string;
  createdAt: string;
  updatedAt: string;
  agent?: {
    id: string;
    user: {
      firstName: string;
      lastName: string;
    };
  };
}

export interface CreateTransactionPaymentDto {
  stepId: string;
  amount: number;
  date: string;
  paymentMethod: PaymentMethod;
  reference?: string;
  status?: TransactionPaymentStatus;
  agentId: string;
}

export interface UpdateTransactionPaymentDto {
  amount?: number;
  date?: string;
  paymentMethod?: PaymentMethod;
  reference?: string;
  status?: TransactionPaymentStatus;
  justificationUrl?: string;
  agentId?: string;
}

export interface TransactionPaymentFilter {
  page?: number;
  limit?: number;
  stepId?: string;
  transactionId?: string;
  agentId?: string;
  status?: TransactionPaymentStatus;
  paymentMethod?: PaymentMethod;
  fromDate?: string;
  toDate?: string;
}

export interface PaginatedTransactionPayments {
  data: TransactionPayment[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNext?: boolean;
    hasPrev?: boolean;
  };
}

export const transactionPaymentsService = {
  async getAll(
    filters?: TransactionPaymentFilter,
  ): Promise<PaginatedTransactionPayments> {
    const { transactionId, ...rest } = filters ?? {};
    const { data } = await apiClient.get(
      `/transactions/${transactionId ?? ""}/payments`,
      { params: rest },
    );
    return data;
  },

  async getById(id: string): Promise<TransactionPayment> {
    const { data } = await apiClient.get(`/transactions/payments/${id}`);
    return data;
  },

  async create(
    transactionId: string,
    payload: CreateTransactionPaymentDto,
  ): Promise<TransactionPayment> {
    const { data } = await apiClient.post(
      `/transactions/${transactionId}/payments`,
      payload,
    );
    return data;
  },

  async update(
    id: string,
    payload: UpdateTransactionPaymentDto,
  ): Promise<TransactionPayment> {
    const { data } = await apiClient.put(
      `/transactions/payments/${id}`,
      payload,
    );
    return data;
  },

  async remove(id: string): Promise<void> {
    await apiClient.delete(`/transactions/payments/${id}`);
  },
};
