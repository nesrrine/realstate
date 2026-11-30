
"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft, Check, Clock, FileText, Home, Loader2, Save, Tag, Target, User } from "lucide-react";

import { transactionsService } from "@/services/transactions.service";
import type { UpdateTransactionDto } from "@/services/transactions.service";
import { agentsService } from "@/services/agents.service";
import { getErrorMessage } from "@/lib/errors";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AgentSelect } from "@/components/transactions/agent-select";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const schema = z.object({
  amount: z.coerce
    .number()
    .positive("Le montant doit être supérieur à zéro"),
  date: z.string().optional(),
  status: z.enum([
    "PENDING",
    "IN_PROGRESS",
    "COMPLETED",
    "CANCELLED",
  ]),
  notes: z.string().optional(),
  fieldAgentId: z.string().min(1, "Agent terrain requis"),
  officeAgentId: z.string().min(1, "Agent bureau requis"),
});

type FormValues = z.infer<typeof schema>;

function formatDt(value: number | string | undefined | null): string {
  const number = Number(value ?? 0);

  return new Intl.NumberFormat("fr-TN", {
    maximumFractionDigits: 2,
  }).format(Number.isFinite(number) ? number : 0);
}

function getDateInputValue(value?: string | null): string {
  if (!value) return "";

  if (/^\d{4}-\d{2}-\d{2}/.test(value)) {
    return value.slice(0, 10);
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return date.toISOString().slice(0, 10);
}

export function TransactionEditForm({ id }: { id: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      amount: 0,
      date: "",
      status: "PENDING",
      notes: "",
      fieldAgentId: "",
      officeAgentId: "",
    },
  });

  // Chargement de la transaction.
  const {
    data: transaction,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ["transaction", id],
    queryFn: () => transactionsService.getById(id),
    enabled: Boolean(id),
  });

  // Chargement des agents.
  const {
    data: agents = [],
    isLoading: agentsLoading,
    isError: agentsError,
  } = useQuery({
    queryKey: ["agents", "options"],
    queryFn: agentsService.getOptions,
    staleTime: 5 * 60 * 1000,
  });

  // Préremplissage du formulaire.
  useEffect(() => {
    if (!transaction) return;

    reset({
      amount: Number(transaction.amount),
      date: getDateInputValue(transaction.date),
      status: transaction.status,
      notes: transaction.notes ?? "",
      fieldAgentId: transaction.fieldAgentId ?? "",
      officeAgentId: transaction.officeAgentId ?? "",
    });
  }, [transaction, reset]);

  // Modification de la transaction.
  const mutation = useMutation({
    mutationFn: (values: FormValues) => {
      const payload: UpdateTransactionDto = {
        amount: values.amount,
        date: values.date || undefined,
        status: values.status,
        notes: values.notes ?? "",
        fieldAgentId: values.fieldAgentId,
        officeAgentId: values.officeAgentId,
      };

      return transactionsService.update(id, payload);
    },

    onSuccess: async () => {
      toast.success("Transaction modifiée avec succès");

      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["transactions"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["transaction", id],
        }),
        queryClient.invalidateQueries({
          queryKey: ["commissions"],
        }),
      ]);

      router.push(`/crm/transactions/${id}`);
    },

    onError: (err) => {
      toast.error(getErrorMessage(err));
    },
  });

  const onSubmit = (values: FormValues) => {
    mutation.mutate(values);
  };

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 text-muted-foreground py-8">
        <Loader2 className="h-5 w-5 animate-spin" />
        Chargement de la transaction...
      </div>
    );
  }

  if (isError || !transaction) {
    return (
      <Card>
        <CardContent className="space-y-4 py-6">
          <p className="text-sm text-destructive">
            {error
              ? getErrorMessage(error)
              : "Impossible de charger cette transaction."}
          </p>

          <Button
            type="button"
            variant="outline"
            onClick={() => router.push("/crm/transactions")}
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Retour aux transactions
          </Button>
        </CardContent>
      </Card>
    );
  }

  const commissionPaid =
    transaction.commission?.paymentStatus === "PAID";

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {/* Informations principales */}
      <Card>
        <CardHeader>
          <CardTitle>Informations de la transaction</CardTitle>
          <CardDescription>
            Les informations du bien, du client et le type de transaction
            sont conservés. Seuls les champs autorisés sont modifiables.
          </CardDescription>
        </CardHeader>

        <CardContent className="grid gap-5 md:grid-cols-2">
          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              <Home className="h-4 w-4" />
              Bien
            </Label>
            <Input
              value={transaction.property?.title ?? transaction.propertyId}
              disabled
            />
          </div>

          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              <User className="h-4 w-4" />
              Client
            </Label>
            <Input
              value={
                transaction.client
                  ? `${transaction.client.firstName} ${transaction.client.lastName}`
                  : transaction.clientId
              }
              disabled
            />
          </div>

          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              <Tag className="h-4 w-4" />
              Type de transaction
            </Label>
            <Input
              value={transaction.type === "SALE" ? "Vente" : "Location"}
              disabled
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="amount" className="flex items-center gap-2">
              <Tag className="h-4 w-4" />
              Montant (DT) <span className="text-destructive">*</span>
            </Label>
            <Input
              id="amount"
              type="number"
              min="0.01"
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
            <Label htmlFor="date" className="flex items-center gap-2">
              <Clock className="h-4 w-4" />
              Date
            </Label>
            <Input
              id="date"
              type="date"
              {...register("date")}
            />
          </div>

          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              <Target className="h-4 w-4" />
              Statut
            </Label>

            <Controller
              control={control}
              name="status"
              render={({ field }) => (
                <Select
                  value={field.value}
                  onValueChange={field.onChange}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Choisir un statut" />
                  </SelectTrigger>

                  <SelectContent>
                    <SelectItem value="PENDING" className="text-amber-700">
                      <span className="flex items-center gap-2">
                        <Clock className="h-3.5 w-3.5" />
                        En attente
                      </span>
                    </SelectItem>
                    <SelectItem value="IN_PROGRESS" className="text-blue-700">
                      <span className="flex items-center gap-2">
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        En cours
                      </span>
                    </SelectItem>
                    <SelectItem value="COMPLETED" className="text-emerald-700">
                      <span className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5" />
                        Finalisée
                      </span>
                    </SelectItem>
                    <SelectItem value="CANCELLED" className="text-rose-700">
                      <span className="flex items-center gap-2">
                        <span className="h-3.5 w-3.5 rounded-full border border-current" />
                        Annulée
                      </span>
                    </SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
          </div>
        </CardContent>
      </Card>

      {/* Affectation des agents */}
      <Card>
        <CardHeader>
          <CardTitle>Affectation des agents</CardTitle>
          <CardDescription>
            Modifier les agents associés à cette transaction.
          </CardDescription>
        </CardHeader>

        <CardContent className="grid gap-5 md:grid-cols-2">
          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              <User className="h-4 w-4" />
              Agent terrain <span className="text-destructive">*</span>
            </Label>

            <AgentSelect
              options={agents.map((agent) => ({
                id: String(agent.id),
                firstName: agent.user.firstName,
                lastName: agent.user.lastName,
                email: agent.user.email ?? null,
              }))}
              value={watch("fieldAgentId") || ""}
              onChange={(id) => setValue("fieldAgentId", id)}
              placeholder="Sélectionner l'agent terrain…"
            />

            {errors.fieldAgentId && (
              <p className="text-sm text-destructive">
                {errors.fieldAgentId.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              <User className="h-4 w-4" />
              Agent bureau <span className="text-destructive">*</span>
            </Label>

            <AgentSelect
              options={agents.map((agent) => ({
                id: String(agent.id),
                firstName: agent.user.firstName,
                lastName: agent.user.lastName,
                email: agent.user.email ?? null,
              }))}
              value={watch("officeAgentId") || ""}
              onChange={(id) => setValue("officeAgentId", id)}
              placeholder="Sélectionner l'agent bureau…"
            />

            {errors.officeAgentId && (
              <p className="text-sm text-destructive">
                {errors.officeAgentId.message}
              </p>
            )}
          </div>

          {agentsError && (
            <p className="text-sm text-destructive md:col-span-2">
              Impossible de charger la liste des agents. Réessaie de
              recharger la page.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Notes */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Notes
          </CardTitle>
          <CardDescription>
            Ajouter des informations complémentaires.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <Input
            placeholder="Ajouter une note..."
            {...register("notes")}
          />
        </CardContent>
      </Card>

      {/* Commission */}
      {transaction.commission && (
        <Card>
          <CardHeader>
            <CardTitle>Commission associée</CardTitle>
            <CardDescription>
              Les montants de commission sont gérés par le backend.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-3 text-sm">
            <div className="flex justify-between gap-4">
              <span className="text-muted-foreground">
                Commission totale
              </span>

              <strong>
                {formatDt(transaction.commission.amount)} DT
              </strong>
            </div>

            <div className="flex justify-between gap-4">
              <span className="text-muted-foreground">
                Statut du paiement
              </span>

              <strong>
                {transaction.commission.paymentStatus}
              </strong>
            </div>

            {commissionPaid && (
              <p className="text-amber-600">
                Cette commission est déjà payée. Toute modification
                incompatible avec ce paiement doit être bloquée par
                le backend.
              </p>
            )}
          </CardContent>
        </Card>
      )}

      {/* Actions */}
      <div className="flex flex-wrap gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push(`/crm/transactions/${id}`)}
          disabled={mutation.isPending}
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Annuler
        </Button>

        <Button
          type="submit"
          disabled={mutation.isPending || agentsLoading || agentsError}
        >
          {mutation.isPending ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Save className="mr-2 h-4 w-4" />
          )}

          {mutation.isPending
            ? "Enregistrement..."
            : "Enregistrer les modifications"}
        </Button>
      </div>
    </form>
  );
}
