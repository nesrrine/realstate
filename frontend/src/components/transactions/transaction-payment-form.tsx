"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { Plus, Save, X } from "lucide-react";
import {
  transactionPaymentsService,
  type CreateTransactionPaymentDto,
} from "@/services/transaction-payments.service";
import { Button } from "@/components/ui/button";
import { CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogTrigger,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { toast } from "sonner";

const schema = z.object({
  stepId: z.string().min(1, "Étape requise"),
  amount: z.coerce.number().min(0, "Montant invalide"),
  date: z.string().date(),
  paymentMethod: z.enum(["CASH", "CHECK", "BANK_TRANSFER", "OTHER"]),
  reference: z.string().optional(),
  status: z.enum(["PENDING", "VALIDATED", "CANCELLED"]),
  agentId: z.string().min(1, "Agent requis"),
});

type FormValues = z.infer<typeof schema>;

interface TransactionPaymentFormDialogProps {
  transactionId: string;
  steps: { id: string; stepType: string; status: string }[];
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function TransactionPaymentFormDialog({
  transactionId,
  steps,
  open,
  onClose,
  onSuccess,
}: TransactionPaymentFormDialogProps) {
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
      stepId: steps[0]?.id ?? "",
      amount: 0,
      date: new Date().toISOString().slice(0, 10),
      paymentMethod: "CASH",
      status: "PENDING",
      agentId: "",
    },
  });

  const mutation = useMutation({
    mutationFn: (values: FormValues) =>
      transactionPaymentsService.create(values as CreateTransactionPaymentDto),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["transaction-payments", transactionId],
      });
      queryClient.invalidateQueries({
        queryKey: ["transaction-steps", transactionId],
      });
      queryClient.invalidateQueries({
        queryKey: ["transaction", transactionId],
      });
      onSuccess?.();
      onClose();
    },
    onError: (err: any) => {
      toast.error(
        err?.response?.data?.message ?? "Erreur lors de la création",
      );
    },
  });

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" size="sm" disabled={steps.length === 0}>
          <Plus className="mr-2 h-4 w-4" />
          Ajouter un paiement
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nouveau paiement</DialogTitle>
          <DialogDescription>
            Enregistrez un paiement lié à une étape de la transaction.
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={handleSubmit((values) => mutation.mutate(values))}
          className="space-y-4"
        >
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label>Étape</Label>
              <Select
                value={(watch("stepId") ?? "") as string}
                onValueChange={(val) => setValue("stepId", val as string)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Choisir une étape" />
                </SelectTrigger>
                <SelectContent>
                  {steps.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.stepType} — {s.status}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.stepId && (
                <p className="text-sm text-destructive">
                  {errors.stepId.message}
                </p>
              )}
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label>Montant (DT)</Label>
              <Input
                type="number"
                min="0"
                step="0.01"
                {...register("amount")}
              />
              {errors.amount && (
                <p className="text-sm text-destructive">
                  {errors.amount.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label>Date</Label>
              <Input type="date" {...register("date")} />
            </div>

            <div className="space-y-2">
              <Label>Mode de paiement</Label>
              <Select
                value={(watch("paymentMethod") ?? "CASH") as any}
                onValueChange={(val) => setValue("paymentMethod", val as any)}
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
              <Label>Statut</Label>
              <Select
                value={(watch("status") ?? "PENDING") as any}
                onValueChange={(val) => setValue("status", val as any)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Statut" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PENDING">En attente</SelectItem>
                  <SelectItem value="VALIDATED">Validé</SelectItem>
                  <SelectItem value="CANCELLED">Annulé</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label>Référence</Label>
              <Input {...register("reference")} />
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label>Agent responsable</Label>
              <Select
                value={(watch("agentId") ?? "") as string}
                onValueChange={(val) => setValue("agentId", val as string)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Agent" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">Sélectionner un agent</SelectItem>
                </SelectContent>
              </Select>
              {errors.agentId && (
                <p className="text-sm text-destructive">
                  {errors.agentId.message}
                </p>
              )}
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
              disabled={mutation.isPending || steps.length === 0}
            >
              {mutation.isPending ? (
                <>
                  <X className="mr-2 h-4 w-4 animate-spin" />
                  Enregistrement…
                </>
              ) : (
                <>
                  <Save className="mr-2 h-4 w-4" />
                  Créer le paiement
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
