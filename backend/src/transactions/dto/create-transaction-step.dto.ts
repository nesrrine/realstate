import { z } from "zod";
import {
  TransactionStepStatus,
  TransactionStepType,
  TransactionParty,
  PaymentMethod,
} from "@prisma/client";

export const CreateTransactionStepSchema = z.object({
  transactionId: z.string().min(1, "transactionId requis"),
  stepType: z.nativeEnum(TransactionStepType),
  party: z.nativeEnum(TransactionParty).optional(),
  status: z.nativeEnum(TransactionStepStatus).optional(),
  plannedAmount: z.coerce.number().min(0).optional(),
  signingDate: z.string().datetime().optional(),
  paymentDate: z.string().datetime().optional(),
  paymentMethod: z.nativeEnum(PaymentMethod).optional(),
  paymentReference: z.string().optional(),
  receiverName: z.string().optional(),
  notes: z.string().optional(),
});

export const UpdateTransactionStepSchema = z.object({
  party: z.nativeEnum(TransactionParty).optional(),
  status: z.nativeEnum(TransactionStepStatus).optional(),
  plannedAmount: z.coerce.number().min(0).optional(),
  signingDate: z.string().datetime().optional(),
  paymentDate: z.string().datetime().optional(),
  paymentMethod: z.nativeEnum(PaymentMethod).optional(),
  paymentReference: z.string().optional(),
  receiverName: z.string().optional(),
  notes: z.string().optional(),
});

export type CreateTransactionStepDto = z.infer<typeof CreateTransactionStepSchema>;
export type UpdateTransactionStepDto = z.infer<typeof UpdateTransactionStepSchema>;
