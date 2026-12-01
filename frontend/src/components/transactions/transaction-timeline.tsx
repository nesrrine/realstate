"use client";

import { Clock, Circle, CheckCircle2, CreditCard, FileSignature, Home, Loader2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { transactionStepsService } from "@/services/transaction-steps.service";
import type { TransactionStep } from "@/services/transaction-steps.service";
import { TransactionStepFormDialog } from "@/components/transactions/transaction-step-form";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

const STEP_LABELS: Record<string, string> = {
  ADVANCE: "Avance / Acompte",
  PROMISE: "Promesse de vente",
  FINAL_SALE: "Vente définitive / Acte final",
};

const STEP_ICONS: Record<string, React.ElementType> = {
  ADVANCE: CreditCard,
  PROMISE: FileSignature,
  FINAL_SALE: Home,
};

const STEP_COLORS: Record<string, string> = {
  ADVANCE: "bg-blue-500",
  PROMISE: "bg-amber-500",
  FINAL_SALE: "bg-emerald-500",
};

const STATUS_LABELS: Record<string, string> = {
  PENDING: "En attente",
  IN_PROGRESS: "En cours",
  COMPLETED: "Terminée",
  CANCELLED: "Annulée",
};

const PARTY_LABELS: Record<string, string> = {
  BUYER: "Acheteur",
  SELLER: "Vendeur",
  BOTH: "Les deux",
};

const PARTY_STYLES: Record<string, string> = {
  BUYER: "bg-sky-50 text-sky-700 border-sky-200",
  SELLER: "bg-violet-50 text-violet-700 border-violet-200",
  BOTH: "bg-slate-50 text-slate-700 border-slate-200",
};

export function TransactionTimeline({ transactionId }: { transactionId: string }) {
  const [stepDialogOpen, setStepDialogOpen] = useState(false);
  const [editingStepType, setEditingStepType] = useState<string | undefined>(undefined);
  const [editingStep, setEditingStep] = useState<TransactionStep | null>(null);

  const {
    data: steps,
    isLoading,
  } = useQuery({
    queryKey: ["transaction-steps", transactionId],
    queryFn: () =>
      transactionStepsService.getAll({ transactionId, limit: 100 }),
  });

  // Toutes les étapes, classées par date de création (plusieurs étapes par type autorisées).
  const allSteps = [...(steps?.data ?? [])].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  );

  // Regroupement logique par partie concernée.
  const groups: Array<{ key: string; label: string; items: typeof allSteps }> = [
    { key: "BUYER", label: "Acheteur", items: allSteps.filter((s) => s.party === "BUYER") },
    { key: "SELLER", label: "Vendeur", items: allSteps.filter((s) => s.party === "SELLER") },
    { key: "BOTH", label: "Les deux parties", items: allSteps.filter((s) => s.party === "BOTH") },
  ];

  if (isLoading) {
    return (
      <Card>
        <CardContent className="py-8 text-center">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Chargement des étapes…
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-3 space-y-0">
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Étapes de la transaction
          </CardTitle>
          <Button
            type="button"
            size="sm"
            onClick={() => {
              setEditingStep(null);
              setEditingStepType(undefined);
              setStepDialogOpen(true);
            }}
          >
            <Plus className="mr-2 h-4 w-4" />
            Ajouter une étape
          </Button>
        </CardHeader>
        <CardContent className="space-y-6 pt-4">
          {allSteps.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              Aucune étape créée pour l&apos;instant.
            </p>
          ) : (
            groups
              .filter((g) => g.items.length > 0)
              .map((group) => (
                <div key={group.key} className="space-y-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    {group.label}
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {group.items.map((step) => {
                      const isCompleted = step.status === "COMPLETED";
                      const isInProgress = step.status === "IN_PROGRESS";
                      const StepIcon = STEP_ICONS[step.stepType] ?? Circle;
                      return (
                        <div
                          key={step.id}
                          className="flex flex-col gap-3 rounded-xl border p-4 transition-colors hover:bg-muted/40"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span
                                className={`flex h-9 w-9 items-center justify-center rounded-full ${
                                  isCompleted
                                    ? STEP_COLORS[step.stepType]
                                    : isInProgress
                                      ? "bg-primary/10 text-primary"
                                      : "bg-muted text-muted-foreground"
                                }`}
                              >
                                {isCompleted ? (
                                  <CheckCircle2 className="h-5 w-5 text-white" />
                                ) : (
                                  <StepIcon className="h-4 w-4" />
                                )}
                              </span>
                              <h3 className="text-sm font-semibold">
                                {STEP_LABELS[step.stepType] ?? step.stepType}
                              </h3>
                            </div>
                            <span
                              className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                                PARTY_STYLES[step.party] ?? PARTY_STYLES.BOTH
                              }`}
                            >
                              {PARTY_LABELS[step.party] ?? "Les deux"}
                            </span>
                          </div>

                          <div className="space-y-1 text-xs">
                            <span className="font-medium">
                              {STATUS_LABELS[step.status] ?? step.status}
                            </span>
                            {step.paymentDate && (
                              <span className="block text-muted-foreground">
                                {new Date(step.paymentDate).toLocaleDateString("fr-FR")}
                              </span>
                            )}
                            {step.plannedAmount != null && (
                              <span className="block font-mono text-muted-foreground">
                                Prévu : {step.plannedAmount.toLocaleString("fr-FR", {
                                  style: "currency",
                                  currency: "TND",
                                  maximumFractionDigits: 0,
                                })}{" "}
                                DT
                              </span>
                            )}
                            {step.paidAmount != null && (
                              <span className="block font-mono text-muted-foreground">
                                Versé : {step.paidAmount.toLocaleString("fr-FR", {
                                  style: "currency",
                                  currency: "TND",
                                  maximumFractionDigits: 0,
                                })}{" "}
                                DT
                              </span>
                            )}
                          </div>

                          <Button
                            type="button"
                            size="sm"
                            variant={isCompleted ? "default" : "outline"}
                            onClick={() => {
                              setEditingStep(step);
                              setEditingStepType(step.stepType);
                              setStepDialogOpen(true);
                            }}
                          >
                            Gérer
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))
          )}
        </CardContent>
      </Card>

      <TransactionStepFormDialog
        transactionId={transactionId}
        open={stepDialogOpen}
        onClose={() => setStepDialogOpen(false)}
        stepType={editingStepType}
        step={editingStep}
      />
    </>
  );
}
