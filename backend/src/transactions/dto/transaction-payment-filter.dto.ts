import { z } from "zod";
import { TransactionPaymentStatus, PaymentMethod } from "@prisma/client";

export const TransactionPaymentFilterSchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(20),
  stepId: z.string().optional(),
  transactionId: z.string().optional(),
  agentId: z.string().optional(),
  status: z.nativeEnum(TransactionPaymentStatus).optional(),
  paymentMethod: z.nativeEnum(PaymentMethod).optional(),
  fromDate: z.string().optional(),
  toDate: z.string().optional(),
});

export type TransactionPaymentFilterDto = z.infer<typeof TransactionPaymentFilterSchema>;
