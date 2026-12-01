"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { Save, X } from "lucide-react";
import {
  transactionStepsService,
  type CreateTransactionStepDto,
} from "@/services/transaction-steps.service";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { toast } from "sonner";

const schema = z.object({
  stepType: z.enum(["ADVANCE", "PROMISE", "FINAL_SALE"]),
  party: z.enum(["BUYER", "SELLER", "BOTH"]),
  status: z.enum(["PENDING", "IN_PROGRESS", "COMPLETED", "CANCELLED"]),
  plannedAmount: z.coerce.number().min(0).optional(),
  signingDate: z.string().optional(),
  paymentDate: z.string().optional(),
  paymentMethod: z
    .enum(["CASH", "CHECK", "BANK_TRANSFER", "OTHER"])
    .optional(),
  paymentReference: z.string().optional(),
  receiverName: z.string().optional(),
  notes: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

interface TransactionStepFormDialogProps {
  transactionId: string;
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  stepType?: string;
}

export function TransactionStepFormDialog({
  transactionId,
  open,
  onClose,
  onSuccess,
  stepType,
}: TransactionStepFormDialogProps) {
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      stepType: (stepType ?? "ADVANCE") as FormValues["stepType"],
      party: (stepType === "ADVANCE" || !stepType ? "BUYER" : "BOTH") as FormValues["party"],
      status: "PENDING",
      paymentMethod: "CASH",
    },
  });

  const selectedStepType = watch("stepType") as string | undefined;

  const mutation = useMutation({
    mutationFn: (values: FormValues) => {
      // Les champs date du formulaire sont au format YYYY-MM-DD ; le backend attend un datetime ISO.
      const toIso = (v?: string) => {
        if (!v) return undefined;
        const d = new Date(v);
        return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
      };
      return transactionStepsService.create({
        transactionId,
        ...values,
        signingDate: toIso(values.signingDate),
        paymentDate: toIso(values.paymentDate),
      } as CreateTransactionStepDto);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["transaction-steps", transactionId],
      });
      queryClient.invalidateQueries({
        queryKey: ["transaction", transactionId],
      });
      queryClient.invalidateQueries({ queryKey: ["commissions"] });
      onSuccess?.();
      onClose();
    },
    onError: (err: unknown) => {
      toast.error(
        err instanceof Error ? err.message : "Erreur lors de la création",
      );
    },
  });

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nouvelle étape de transaction</DialogTitle>
          <DialogDescription>
            Enregistrez une étape (avance, promesse ou vente définitive).
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={handleSubmit((values) => mutation.mutate(values))}
          className="space-y-4"
        >
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2 md:col-span-2">
              <Label>Type d&apos;étape</Label>
              <Select
                value={selectedStepType ?? "ADVANCE"}
                onValueChange={(val) => {
                  setValue("stepType", val as FormValues["stepType"]);
                  // Méthode logique : l'acompte est versé par l'acheteur, les autres étapes concernent les deux parties.
                  setValue(
                    "party",
                    val === "ADVANCE" ? "BUYER" : "BOTH",
                  );
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Choisir l'étape" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ADVANCE">Avance / Acompte</SelectItem>
                  <SelectItem value="PROMISE">Promesse de vente</SelectItem>
                  <SelectItem value="FINAL_SALE">
                    Vente définitive / Acte final
                  </SelectItem>
                </SelectContent>
              </Select>
              {errors.stepType && (
                <p className="text-sm text-destructive">
                  {errors.stepType.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label>Partie concernée</Label>
              <Select
                value={watch("party") ?? "BOTH"}
                onValueChange={(val) =>
                  setValue("party", val as FormValues["party"])
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Partie" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="BUYER">Acheteur</SelectItem>
                  <SelectItem value="SELLER">Vendeur</SelectItem>
                  <SelectItem value="BOTH">Les deux</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Statut</Label>
              <Select
                value={watch("status") ?? "PENDING"}
                onValueChange={(val) => setValue("status", val as FormValues["status"])}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Statut" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PENDING">En attente</SelectItem>
                  <SelectItem value="IN_PROGRESS">En cours</SelectItem>
                  <SelectItem value="COMPLETED">Terminée</SelectItem>
                  <SelectItem value="CANCELLED">Annulée</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label>Montant prévu (DT)</Label>
              <Input
                type="number"
                min="0"
                step="0.01"
                {...register("plannedAmount")}
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label>Date de signature</Label>
              <Input type="date" {...register("signingDate")} />
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label>Date de paiement</Label>
              <Input type="date" {...register("paymentDate")} />
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label>Mode de paiement</Label>
              <Select
                value={watch("paymentMethod") ?? "CASH"}
                onValueChange={(val) =>
                  setValue("paymentMethod", val as FormValues["paymentMethod"])
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Mode de paiement" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="CASH">Espèces</SelectItem>
                  <SelectItem value="CHECK">Chèque</SelectItem>
                  <SelectItem value="BANK_TRANSFER">
                    Virement bancaire
                  </SelectItem>
                  <SelectItem value="OTHER">Autre</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label>Référence de paiement</Label>
              <Input {...register("paymentReference")} />
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label>Nom du destinataire</Label>
              <Input {...register("receiverName")} />
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label>Notes et observations</Label>
              <Input {...register("notes")} />
            </div>
          </div>

          <div className="flex justify-end gap-2 mt-6">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={mutation.isPending}
            >
              Annuler
            </Button>
            <Button
              type="submit"
              disabled={mutation.isPending}
            >
              {mutation.isPending ? (
                <>
                  <X className="mr-2 h-4 w-4 animate-spin" />
                  Enregistrement…
                </>
              ) : (
                <>
                  <Save className="mr-2 h-4 w-4" />
                  Créer l&apos;étape
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
