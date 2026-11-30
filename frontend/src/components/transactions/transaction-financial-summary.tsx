"use client";

import { DollarSign, ArrowDown, TrendingDown, CheckCircle2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { transactionsService } from "@/services/transactions.service";
import { transactionPaymentsService } from "@/services/transaction-payments.service";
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
    data: payments,
    isLoading: paymentsLoading,
  } = useQuery({
    queryKey: ["transaction-payments", transactionId],
    queryFn: () =>
      transactionPaymentsService.getAll({ transactionId, limit: 100 }),
    enabled: !!transactionId,
  });

  if (isLoading || paymentsLoading) {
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

  const validatedPayments = payments?.data.filter(
    (p) => p.status === "VALIDATED",
  ) ?? [];
  const totalPaid = validatedPayments.reduce(
    (s, p) => s + Number(p.amount),
    0,
  );
  const totalAmount = Number(tx.amount);
  const remaining = Math.max(0, totalAmount - totalPaid);
  const percent = totalAmount > 0 ? Math.min(100, (totalPaid / totalAmount) * 100) : 0;

  // Montants par étape
  const advancePaid = payments?.data.filter(
    (p) => p.status === "VALIDATED",
  ).reduce((s, p) => s + Number(p.amount), 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <DollarSign className="h-5 w-5" />
          Tableau financier
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border p-3">
            <p className="text-xs text-muted-foreground">Prix total</p>
            <p className="font-semibold">{formatTND(totalAmount)}</p>
          </div>
          <div className="rounded-lg border p-3">
            <p className="text-xs text-muted-foreground">Total encaissé</p>
            <p className="font-semibold text-emerald-600">
              {formatTND(totalPaid)}
            </p>
          </div>
          <div className="rounded-lg border p-3">
            <p className="text-xs text-muted-foreground">Reste à payer</p>
            <p className="font-semibold text-amber-600">
              {formatTND(remaining)}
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
              Progression financière
            </span>
            <span className="text-sm font-mono">{percent.toFixed(0)} %</span>
          </div>
          <Progress value={percent} className="h-3" />
        </div>

        <div className="border-t pt-4">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <CheckCircle2 className="h-3 w-3" />
            <span>Paiements validés : {validatedPayments.length}</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
            <ArrowDown className="h-3 w-3" />
            <span>Total versé : {formatTND(totalPaid)}</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
            <TrendingDown className="h-3 w-3" />
            <span>Reste dû : {formatTND(remaining)}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
