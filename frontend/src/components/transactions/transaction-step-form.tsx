"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { Save, Trash2, X } from "lucide-react";
import {
  transactionStepsService,
  type CreateTransactionStepDto,
  type TransactionStep,
} from "@/services/transaction-steps.service";
import { getErrorMessage } from "@/lib/errors";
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
  step?: TransactionStep | null;
}

// Date input (YYYY-MM-DD) ← valeur stockée (ISO ou null)
function toDateInput(v?: string | null): string {
  if (!v) return "";
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString().slice(0, 10);
}

export function TransactionStepFormDialog({
  transactionId,
  open,
  onClose,
  onSuccess,
  stepType,
  step,
}: TransactionStepFormDialogProps) {
  const queryClient = useQueryClient();
  const isEdit = !!step;

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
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

  // Pré-remplir le formulaire à l'ouverture (édition) ou réinitialiser (création).
  useEffect(() => {
    if (!open) return;
    if (step) {
      reset({
        stepType: step.stepType,
        party: step.party ?? "BOTH",
        status: step.status,
        plannedAmount: step.plannedAmount ?? undefined,
        signingDate: toDateInput(step.signingDate),
        paymentDate: toDateInput(step.paymentDate),
        paymentMethod: step.paymentMethod ?? "CASH",
        paymentReference: step.paymentReference ?? "",
        receiverName: step.receiverName ?? "",
        notes: step.notes ?? "",
      });
    } else {
      reset({
        stepType: (stepType ?? "ADVANCE") as FormValues["stepType"],
        party: (stepType === "ADVANCE" || !stepType ? "BUYER" : "BOTH") as FormValues["party"],
        status: "PENDING",
        paymentMethod: "CASH",
      });
    }
  }, [open, step, stepType, reset]);

  const selectedStepType = watch("stepType") as string | undefined;

  const mutation = useMutation({
    mutationFn: (values: FormValues) => {
      // Les champs date du formulaire sont au format YYYY-MM-DD ; le backend attend un datetime ISO.
      const toIso = (v?: string) => {
        if (!v) return undefined;
        const d = new Date(v);
        return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
      };
      const normalized = {
        ...values,
        plannedAmount: values.plannedAmount ?? undefined,
        signingDate: toIso(values.signingDate),
        paymentDate: toIso(values.paymentDate),
      };
      if (step) {
        return transactionStepsService.update(step.id, normalized);
      }
      return transactionStepsService.create({
        transactionId,
        ...normalized,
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
      toast.error(getErrorMessage(err));
    },
  });

  const removeMutation = useMutation({
    mutationFn: (id: string) => transactionStepsService.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["transaction-steps", transactionId],
      });
      queryClient.invalidateQueries({
        queryKey: ["transaction", transactionId],
      });
      queryClient.invalidateQueries({ queryKey: ["commissions"] });
      toast.success("Étape supprimée");
      onSuccess?.();
      onClose();
    },
    onError: (err: unknown) => toast.error(getErrorMessage(err)),
  });

  const handleDelete = () => {
    if (!step) return;
    if (window.confirm("Supprimer cette étape ? Cette action est irréversible.")) {
      removeMutation.mutate(step.id);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {isEdit ? "Modifier l'étape" : "Nouvelle étape de transaction"}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Mettez à jour les informations de cette étape."
              : "Enregistrez une étape (avance, promesse ou vente définitive)."}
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
                disabled={isEdit}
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
            {isEdit && (
              <Button
                type="button"
                variant="destructive"
                onClick={handleDelete}
                disabled={removeMutation.isPending || mutation.isPending}
                className="mr-auto"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Supprimer
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={mutation.isPending || removeMutation.isPending}
            >
              Annuler
            </Button>
            <Button
              type="submit"
              disabled={mutation.isPending || removeMutation.isPending}
            >
              {mutation.isPending ? (
                <>
                  <X className="mr-2 h-4 w-4 animate-spin" />
                  Enregistrement…
                </>
              ) : (
                <>
                  <Save className="mr-2 h-4 w-4" />
                  {isEdit ? "Enregistrer" : "Créer l'étape"}
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
