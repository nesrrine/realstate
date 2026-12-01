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

  // Taux de commission (acheteur + vendeur) appliqué aux montants des étapes.
  const rate = tx.commission ? Number(tx.commission.commissionRate ?? 0) : 0;

  // Montant réellement encaissé pour une étape :
  // - étape TERMINÉE -> paidAmount, sinon plannedAmount (l'étape est soldée) ;
  // - sinon -> paidAmount seul (ce qui a été versé).
  const collectedAmount = (st: (typeof allSteps)[number]) =>
    st.status === "COMPLETED"
      ? Number(st.paidAmount ?? st.plannedAmount ?? 0)
      : Number(st.paidAmount ?? 0);

  // Commission encaissée par étape = montant encaissé × taux.
  const stepCommission = (st: (typeof allSteps)[number]) =>
    collectedAmount(st) * rate;

  // Totaux calculés à partir des étapes (prévu vs réellement encaissé).
  const totalPlanned = allSteps.reduce(
    (s, st) => s + Number(st.plannedAmount ?? 0),
    0,
  );
  const totalCollected = allSteps.reduce(
    (s, st) => s + collectedAmount(st),
    0,
  );

  // Commission totale (transaction) et commission déjà encaissée via les étapes.
  const totalCommission = tx.commission ? Number(tx.commission.amount) : 0;
  const collectedCommission = allSteps.reduce(
    (s, st) => s + stepCommission(st),
    0,
  );
  const remainingCommission = Math.max(0, totalCommission - collectedCommission);
  const percent =
    totalCommission > 0
      ? Math.min(100, (collectedCommission / totalCommission) * 100)
      : 0;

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
                  <TableHead className="text-right">Commission</TableHead>
                  <TableHead className="text-right">Reste</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {allSteps.map((st) => {
                  const planned = Number(st.plannedAmount ?? 0);
                  const paid = collectedAmount(st);
                  const remaining = Math.max(0, planned - paid);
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
                      <TableCell className="text-right font-medium tabular-nums text-primary">
                        {formatTND(stepCommission(st))}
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
                  <TableCell className="text-right tabular-nums text-primary">
                    {formatTND(collectedCommission)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums text-amber-600">
                    {formatTND(Math.max(0, totalPlanned - totalCollected))}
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
            <p className="text-xs text-muted-foreground">Commission encaissée</p>
            <p className="font-semibold text-emerald-600">
              {formatTND(collectedCommission)}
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
            <span>Commission encaissée : {formatTND(collectedCommission)}</span>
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