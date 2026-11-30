import { z } from "zod";

export const UploadTransactionDocumentSchema = z.object({
  transactionId: z.string().min(1, "transactionId requis"),
  stepId: z.string().optional(),
  title: z.string().min(1, "Titre requis"),
  description: z.string().optional(),
  category: z.string().optional(),
});

export type UploadTransactionDocumentDto = z.infer<typeof UploadTransactionDocumentSchema>;
