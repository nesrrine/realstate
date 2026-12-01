"use client";

import { Percent, TrendingDown, Wallet } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { transactionsService } from "@/services/transactions.service";
import { transactionStepsService } from "@/services/transaction-steps.service";
import { useQuery } from "@tanstack/react-query";

function formatTND(value: number | string | undefined | null): string {
  const n = typeof value === "string" ? parseFloat(value) : (value ?? 0);
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "TND",
    maximumFractionDigits: 0,
  }).format(n);
}

export function TransactionFinancialSummary({ transactionId }: { transactionId: string }) {
  const {
    data: tx,
    isLoading,
  } = useQuery({
    queryKey: ["transaction", transactionId],
    queryFn: () => transactionsService.getById(transactionId),
    enabled: !!transactionId,
  });

  const {
    data: steps,
    isLoading: stepsLoading,
  } = useQuery({
    queryKey: ["transaction-steps", transactionId],
    queryFn: () =>
      transactionStepsService.getAll({ transactionId, limit: 100 }),
    enabled: !!transactionId,
  });

  if (isLoading || stepsLoading) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-muted-foreground">
          Chargement du tableau financier…
        </CardContent>
      </Card>
    );
  }

  if (!tx) {
    return null;
  }

  // Le tableau financier porte sur la COMMISSION (revenu de l'agence), pas le prix de vente.
  const totalCommission = tx.commission ? Number(tx.commission.amount) : 0;

  // Acomptes (ADVANCE) terminés : déjà encaissés sur la commission.
  const advancePaid = (steps?.data ?? [])
    .filter((st) => st.stepType === "ADVANCE" && st.status === "COMPLETED")
    .reduce((s, st) => s + Number(st.paidAmount ?? st.plannedAmount ?? 0), 0);

  // Reste de commission à encaisser après l'acompte.
  const remainingCommission = Math.max(0, totalCommission - advancePaid);
  const percent =
    totalCommission > 0
      ? Math.min(100, (advancePaid / totalCommission) * 100)
      : 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Wallet className="h-5 w-5" />
          Tableau financier (commission)
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border p-3">
            <p className="text-xs text-muted-foreground">Commission totale</p>
            <p className="font-semibold text-primary">
              {formatTND(totalCommission)}
            </p>
          </div>
          <div className="rounded-lg border p-3">
            <p className="text-xs text-muted-foreground">Acompte encaissé</p>
            <p className="font-semibold text-emerald-600">
              {formatTND(advancePaid)}
            </p>
          </div>
          <div className="rounded-lg border p-3">
            <p className="text-xs text-muted-foreground">Reste à payer</p>
            <p className="font-semibold text-amber-600">
              {formatTND(remainingCommission)}
            </p>
          </div>
          <div className="rounded-lg border p-3">
            <p className="text-xs text-muted-foreground">Pourcentage payé</p>
            <p className="font-semibold">{percent.toFixed(0)} %</p>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">
              Progression de la commission
            </span>
            <span className="text-sm font-mono">{percent.toFixed(0)} %</span>
          </div>
          <Progress value={percent} className="h-3" />
        </div>

        <div className="border-t pt-4">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Percent className="h-3 w-3" />
            <span>Acomptes encaissés : {formatTND(advancePaid)}</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
            <TrendingDown className="h-3 w-3" />
            <span>Reste de commission dû : {formatTND(remainingCommission)}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}