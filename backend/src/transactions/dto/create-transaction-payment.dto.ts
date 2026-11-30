import { z } from "zod";
import { PaymentMethod, TransactionPaymentStatus } from "@prisma/client";

export const CreateTransactionPaymentSchema = z.object({
  stepId: z.string().min(1, "stepId requis"),
  amount: z.coerce.number().min(0, "Montant invalide"),
  date: z.string().date(),
  paymentMethod: z.nativeEnum(PaymentMethod),
  reference: z.string().optional(),
  status: z.nativeEnum(TransactionPaymentStatus).optional(),
  agentId: z.string().min(1, "agentId requis"),
});

export const UpdateTransactionPaymentSchema = z.object({
  amount: z.coerce.number().min(0).optional(),
  date: z.string().date().optional(),
  paymentMethod: z.nativeEnum(PaymentMethod).optional(),
  reference: z.string().optional(),
  status: z.nativeEnum(TransactionPaymentStatus).optional(),
  justificationUrl: z.string().optional(),
  agentId: z.string().min(1).optional(),
});

export type CreateTransactionPaymentDto = z.infer<typeof CreateTransactionPaymentSchema>;
export type UpdateTransactionPaymentDto = z.infer<typeof UpdateTransactionPaymentSchema>;
