"use client";

import { Percent, TrendingDown, Wallet } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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

const STEP_LABELS: Record<string, string> = {
  ADVANCE: "Avance / Acompte",
  PROMISE: "Promesse de vente",
  FINAL_SALE: "Vente définitive",
};

const PARTY_LABELS: Record<string, string> = {
  BUYER: "Acheteur",
  SELLER: "Vendeur",
  BOTH: "Les deux",
};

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

  const allSteps = steps?.data ?? [];

  // Les montants des étapes SONT des montants de commission (ex. avance 2000 + final 5000 = 7000).
  // Montant encaissé d'une étape : étape terminée -> paidAmount sinon plannedAmount ; sinon paidAmount.
  const collectedAmount = (st: (typeof allSteps)[number]) =>
    st.status === "COMPLETED"
      ? Number(st.paidAmount ?? st.plannedAmount ?? 0)
      : Number(st.paidAmount ?? 0);

  const totalPlanned = allSteps.reduce(
    (s, st) => s + Number(st.plannedAmount ?? 0),
    0,
  );
  const totalCollected = allSteps.reduce(
    (s, st) => s + collectedAmount(st),
    0,
  );

  // Commission totale = commission de la transaction (ou somme des étapes prévues).
  const totalCommission = tx.commission
    ? Number(tx.commission.amount)
    : totalPlanned;
  // Reste = commission totale - montant saisi dans les étapes (plannedAmount).
  const remainingCommission = Math.max(0, totalCommission - totalPlanned);
  const percent =
    totalCommission > 0
      ? Math.min(100, (totalPlanned / totalCommission) * 100)
      : 0;

  // Étapes ordonnées logiquement (Avance -> Promesse -> Vente définitive) pour un reste CUMULATIF :
  // reste à l'étape N = commission totale - somme des montants saisis jusqu'à N.
  const STEP_ORDER: Record<string, number> = {
    ADVANCE: 0,
    PROMISE: 1,
    FINAL_SALE: 2,
  };
  const orderedSteps = [...allSteps].sort((a, b) => {
    const byType =
      (STEP_ORDER[a.stepType] ?? 9) - (STEP_ORDER[b.stepType] ?? 9);
    if (byType !== 0) return byType;
    return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
  });
  let cumulative = 0;
  const rows = orderedSteps.map((st) => {
    cumulative += Number(st.plannedAmount ?? 0);
    return {
      step: st,
      planned: Number(st.plannedAmount ?? 0),
      paid: collectedAmount(st),
      remaining: Math.max(0, totalCommission - cumulative),
    };
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Wallet className="h-5 w-5" />
          Tableau financier
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Détail par étape */}
        {allSteps.length > 0 && (
          <div className="overflow-x-auto rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Étape</TableHead>
                  <TableHead>Partie</TableHead>
                  <TableHead className="text-right">Prévu</TableHead>
                  <TableHead className="text-right">Encaissé</TableHead>
                  <TableHead className="text-right">Reste</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map(({ step: st, paid, remaining }) => {
                  return (
                    <TableRow key={st.id}>
                      <TableCell className="font-medium">
                        {STEP_LABELS[st.stepType] ?? st.stepType}
                        {st.status === "COMPLETED" && (
                          <span className="ml-2 inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                            Terminée
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {PARTY_LABELS[st.party] ?? "Les deux"}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatTND(st.plannedAmount)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatTND(paid)}
                      </TableCell>
                      <TableCell className="text-right font-medium tabular-nums text-amber-600">
                        {formatTND(remaining)}
                      </TableCell>
                    </TableRow>
                  );
                })}
                <TableRow className="bg-muted/40 font-semibold">
                  <TableCell colSpan={2}>Total</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatTND(totalPlanned)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatTND(totalCollected)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums text-amber-600">
                    {formatTND(Math.max(0, totalCommission - totalPlanned))}
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        )}

        {/* Synthèse commission */}
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border p-3">
            <p className="text-xs text-muted-foreground">Commission totale</p>
            <p className="font-semibold text-primary">
              {formatTND(totalCommission)}
            </p>
          </div>
          <div className="rounded-lg border p-3">
            <p className="text-xs text-muted-foreground">Montant saisi (étapes)</p>
            <p className="font-semibold text-emerald-600">
              {formatTND(totalPlanned)}
            </p>
          </div>
          <div className="rounded-lg border p-3">
            <p className="text-xs text-muted-foreground">Reste de commission</p>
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
            <span>Montant saisi (étapes) : {formatTND(totalPlanned)}</span>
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