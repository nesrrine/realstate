"use client";

import { Clock, Circle, CheckCircle2, CreditCard, FileSignature, Home, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { transactionStepsService } from "@/services/transaction-steps.service";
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

  const {
    data: steps,
    isLoading,
  } = useQuery({
    queryKey: ["transaction-steps", transactionId],
    queryFn: () =>
      transactionStepsService.getAll({ transactionId, limit: 100 }),
  });

  const orderedSteps = ["ADVANCE", "PROMISE", "FINAL_SALE"].map((type) =>
    steps?.data.find((s) => s.stepType === type),
  );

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
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
          Étapes de la transaction
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-4">
        <div className="relative">
          <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-px bg-muted" />
          <div className="flex flex-col md:flex-row gap-4 md:gap-8 px-4 md:px-0">
            {orderedSteps.map((step, idx) => {
              const isLast = idx === orderedSteps.length - 1;
              const isCompleted = step?.status === "COMPLETED";
              const isInProgress = step?.status === "IN_PROGRESS";
              const StepIcon = step ? STEP_ICONS[step.stepType] : Circle;

              return (
                <div key={step?.stepType ?? idx} className="relative z-10 flex flex-col items-center gap-2 md:w-1/3">
                  {/* Étape cercle */}
                  <div className="relative flex h-12 w-12 flex-col items-center justify-center rounded-full border-2 transition-colors duration-300">
                    {isCompleted ? (
                      <>
                        <div className={`absolute flex h-full w-full items-center justify-center rounded-full ${STEP_COLORS[step.stepType]}`} />
                        <CheckCircle2 className="relative h-6 w-6 text-white" />
                      </>
                    ) : (
                      <>
                        <div className={`flex h-full w-full items-center justify-center rounded-full border-2 ${isInProgress ? STEP_COLORS[step.stepType] : "border-muted"}`} />
                        <StepIcon className={`relative h-5 w-5 ${isCompleted ? "text-white" : isInProgress ? "text-primary" : "text-muted-foreground"}`} />
                      </>
                    )}
                  </div>

                  <div className="text-center w-full">
                    <h3 className="text-sm font-semibold">
                      {STEP_LABELS[step?.stepType ?? ""]}
                    </h3>
                    {step ? (
                      <div className="mt-1 space-y-1">
                        <div className="flex items-center justify-center gap-1.5">
                          <span
                            className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                              PARTY_STYLES[step.party] ?? PARTY_STYLES.BOTH
                            }`}
                          >
                            {PARTY_LABELS[step.party] ?? "Les deux"}
                          </span>
                          <span className="text-xs font-medium">
                            {STATUS_LABELS[step.status] ?? step.status}
                          </span>
                        </div>
                        {step.paymentDate && (
                          <span className="block text-xs text-muted-foreground">
                            {new Date(step.paymentDate).toLocaleDateString("fr-FR")}
                          </span>
                        )}
                        {step.paidAmount != null && (
                          <span className="block text-xs font-mono text-muted-foreground">
                            {step.paidAmount.toLocaleString("fr-FR", {
                              style: "currency",
                              currency: "TND",
                              maximumFractionDigits: 0,
                            })} DT
                          </span>
                        )}
                      </div>
                    ) : (
                      <span className="text-xs text-muted-foreground">
                        Non créée
                      </span>
                    )}
                  </div>

                  <Button
                    type="button"
                    size="sm"
                    variant={isCompleted ? "default" : "outline"}
                    onClick={() => {
                      setEditingStepType(step?.stepType);
                      setStepDialogOpen(true);
                    }}
                  >
                    {step ? "Gérer" : "Créer"}
                  </Button>

                  {!isLast && (
                    <div className="absolute -top-1/2 left-1/2 -translate-y-full -translate-x-1/2 h-3 w-3 rounded-full bg-muted border-4 border-background" />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </CardContent>
    </Card>

    <TransactionStepFormDialog
      transactionId={transactionId}
      open={stepDialogOpen}
      onClose={() => setStepDialogOpen(false)}
      stepType={editingStepType}
    />
    </>
  );
}
