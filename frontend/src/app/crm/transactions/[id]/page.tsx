"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, FileText, DollarSign, Plus, RefreshCw } from "lucide-react";

import { transactionsService } from "@/services/transactions.service";
import { transactionStepsService } from "@/services/transaction-steps.service";
import { fullName } from "@/lib/property-constants";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TransactionTimeline } from "@/components/transactions/transaction-timeline";
import { TransactionFinancialSummary } from "@/components/transactions/transaction-financial-summary";
import { TransactionStepFormDialog } from "@/components/transactions/transaction-step-form";
import { TransactionPaymentFormDialog } from "@/components/transactions/transaction-payment-form";

function formatDt(value: number | string) {
  const n = typeof value === "string" ? parseFloat(value) : value;
  return new Intl.NumberFormat("fr-TN", {
    maximumFractionDigits: 2,
  }).format(n);
}

function formatRate(value: number | string | undefined) {
  return `${(Number(value ?? 0) * 100).toFixed(2)} %`;
}

const statusLabel: Record<string, string> = {
  PENDING: "En attente",
  IN_PROGRESS: "En cours",
  COMPLETED: "Finalisée",
  CANCELLED: "Annulée",
};

export default function TransactionDetailPage() {
  const params = useParams();
  const id = params.id as string;

  const [stepDialogOpen, setStepDialogOpen] = useState(false);
  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);

  const {
    data: tx,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ["transaction", id],
    queryFn: () => transactionsService.getById(id),
    enabled: !!id,
  });

  const {
    data: stepsData,
    isLoading: stepsLoading,
  } = useQuery({
    queryKey: ["transaction-steps", id],
    queryFn: () =>
      transactionStepsService.getAll({ transactionId: id, limit: 100 }),
    enabled: !!id,
  });

  const steps = stepsData?.data ?? [];

  if (isLoading) {
    return <p className="text-muted-foreground">Chargement…</p>;
  }

  if (error || !tx) {
    return (
      <div className="space-y-4">
        <Link href="/crm/transactions">
          <Button variant="outline" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <p className="text-destructive">Transaction introuvable.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/crm/transactions">
          <Button variant="outline" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Transaction
          </h1>
          <p className="text-muted-foreground">
            {tx.property?.title ?? tx.propertyId}
          </p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => refetch()}
          >
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Détails de la transaction */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <FileText className="h-5 w-5" />
            Détails
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Type</span>
            <span>{tx.type === "SALE" ? "Vente" : "Location"}</span>
          </div>

          <div className="flex justify-between">
            <span className="text-muted-foreground">Montant total</span>
            <span className="font-semibold">
              {formatDt(tx.amount)} DT
            </span>
          </div>

          <div className="flex justify-between">
            <span className="text-muted-foreground">Statut</span>
            <Badge variant="secondary">
              {statusLabel[tx.status] ?? tx.status}
            </Badge>
          </div>

          <div className="flex justify-between">
            <span className="text-muted-foreground">Date</span>
            <span>
              {tx.date
                ? new Date(tx.date).toLocaleDateString("fr-FR")
                : "—"}
            </span>
          </div>

          <div className="flex justify-between">
            <span className="text-muted-foreground">Client</span>
            <span>
              {tx.client
                ? `${tx.client.firstName} ${tx.client.lastName}`
                : tx.clientId}
            </span>
          </div>

          <div className="flex justify-between">
            <span className="text-muted-foreground">Propriétaire</span>
            <span>
              {tx.owner
                ? `${tx.owner.firstName} ${tx.owner.lastName}`
                : tx.ownerId}
            </span>
          </div>

          <div className="flex justify-between">
            <span className="text-muted-foreground">Agent terrain</span>
            <span>
              {tx.fieldAgent?.user
                ? fullName(tx.fieldAgent.user)
                : "—"}
            </span>
          </div>

          <div className="flex justify-between">
            <span className="text-muted-foreground">Agent bureau</span>
            <span>
              {tx.officeAgent?.user
                ? fullName(tx.officeAgent.user)
                : "—"}
            </span>
          </div>

          {tx.notes && (
            <div>
              <span className="text-muted-foreground">Notes</span>
              <p className="mt-1">{tx.notes}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Commission */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Commission</CardTitle>
        </CardHeader>
        <CardContent>
          {!tx.commission ? (
            <p className="text-muted-foreground text-sm">
              Aucune commission liée.
            </p>
          ) : (
            <div className="space-y-3 text-sm">
              <div className="rounded-lg border p-3 space-y-2">
                <p className="font-semibold">Commission acheteur</p>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Taux</span>
                  <span>{formatRate(tx.commission.buyerCommissionRate)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Montant</span>
                  <span className="font-semibold">
                    {formatDt(tx.commission.buyerAmount)} DT
                  </span>
                </div>
              </div>

              <div className="rounded-lg border p-3 space-y-2">
                <p className="font-semibold">Commission vendeur</p>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Taux</span>
                  <span>{formatRate(tx.commission.sellerCommissionRate)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Montant</span>
                  <span className="font-semibold">
                    {formatDt(tx.commission.sellerAmount)} DT
                  </span>
                </div>
              </div>

              <div className="flex justify-between border-t pt-3">
                <span className="font-semibold">Commission totale</span>
                <span className="font-bold text-base">
                  {formatDt(tx.commission.amount)} DT
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-muted-foreground">Paiement</span>
                <Badge variant="secondary">
                  {tx.commission.paymentStatus}
                </Badge>
              </div>

              <Link href="/crm/commissions">
                <Button variant="outline" size="sm" className="mt-2">
                  Voir toutes les commissions
                </Button>
              </Link>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Étapes de la transaction */}
      <Card>
        <CardHeader className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <DollarSign className="h-5 w-5" />
              Étapes de la transaction
            </CardTitle>
            <CardDescription>
              Suivez l'avancement : avance → promesse → vente définitive.
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <TransactionStepFormDialog
              transactionId={id}
              open={stepDialogOpen}
              onClose={() => setStepDialogOpen(false)}
              onSuccess={() => setStepDialogOpen(false)}
            />
            <TransactionPaymentFormDialog
              transactionId={id}
              steps={steps}
              open={paymentDialogOpen}
              onClose={() => setPaymentDialogOpen(false)}
              onSuccess={() => setPaymentDialogOpen(false)}
            />
          </div>
        </CardHeader>
        <CardContent className="pt-4">
          <TransactionTimeline transactionId={id} />
        </CardContent>
      </Card>

      {/* Tableau financier */}
      <TransactionFinancialSummary transactionId={id} />
    </div>
  );
}
