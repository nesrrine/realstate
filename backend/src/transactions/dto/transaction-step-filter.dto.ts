import { z } from "zod";
import { TransactionStepType, TransactionStepStatus } from "@prisma/client";

export const TransactionStepFilterSchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(20),
  transactionId: z.string().optional(),
  stepType: z.nativeEnum(TransactionStepType).optional(),
  status: z.nativeEnum(TransactionStepStatus).optional(),
});

export type TransactionStepFilterDto = z.infer<typeof TransactionStepFilterSchema>;
