"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  FileText,
  DollarSign,
  Plus,
  RefreshCw,
  Upload,
  Download,
  Trash2,
  X,
  Save,
} from "lucide-react";

import { transactionsService } from "@/services/transactions.service";
import { transactionStepsService } from "@/services/transaction-steps.service";
import { transactionDocumentsService } from "@/services/transaction-documents.service";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogTrigger, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { toast } from "sonner";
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
  const queryClient = useQueryClient();

  const [stepDialogOpen, setStepDialogOpen] = useState(false);
  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
  const [docDialogOpen, setDocDialogOpen] = useState(false);
  const [docTitle, setDocTitle] = useState('');
  const [docCategory, setDocCategory] = useState('');
  const [docStepId, setDocStepId] = useState('');
  const [docFile, setDocFile] = useState<File | null>(null);

  const {
    data: docs,
    isLoading: docsLoading,
  } = useQuery({
    queryKey: ['transaction-documents', id],
    queryFn: () => transactionDocumentsService.getAllByTransaction(id),
    enabled: !!id,
  });

  const uploadMutation = useMutation({
    mutationFn: async () => {
      if (!docFile) throw new Error('Fichier requis');
      return transactionDocumentsService.upload(id, docFile, {
        title: docTitle,
        description: '',
        stepId: docStepId || undefined,
        category: docCategory || undefined,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['transaction-documents', id],
      });
      setDocDialogOpen(false);
      setDocTitle('');
      setDocCategory('');
      setDocStepId('');
      setDocFile(null);
    },
    onError: (err: unknown) => {
      toast.error(
        err instanceof Error ? err.message : "Erreur lors de l'upload",
      );
    },
  });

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
              Suivez l&apos;avancement : avance → promesse → vente définitive.
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setStepDialogOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Ajouter une étape
            </Button>
            <Button type="button" variant="outline" size="sm" disabled={steps.length === 0} onClick={() => setPaymentDialogOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Ajouter un paiement
            </Button>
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

      {/* Documents */}
      <Card>
        <CardHeader className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Upload className="h-5 w-5" />
              Documents
            </CardTitle>
            <CardDescription>
              Reçus, promesses, actes et justificatifs liés à la transaction.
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
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setDocDialogOpen(true)}
            >
              <Upload className="mr-2 h-4 w-4" />
              Ajouter un document
            </Button>
          </div>
        </CardHeader>
        <CardContent className="pt-4">
          {docsLoading ? (
            <p className="text-muted-foreground text-sm">Chargement…</p>
          ) : docs && docs.length === 0 ? (
            <p className="text-muted-foreground text-sm text-center py-4">
              Aucun document pour le moment.
            </p>
          ) : (
            <div className="space-y-2">
              {(docs ?? []).map((doc) => (
                <div
                  key={doc.id}
                  className="flex items-center gap-3 px-3 py-2 rounded-lg border bg-muted/50 hover:bg-muted/100 transition-colors"
                >
                  <FileText className="h-4 w-4 text-muted-foreground" />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium truncate">
                      {doc.title}
                    </div>
                    <div className="text-xs text-muted-foreground truncate">
                      {doc.originalName ?? doc.url}
                      {doc.category ? ` · ${doc.category}` : ''}
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 p-0"
                    onClick={() => {
                      transactionDocumentsService.download(doc.id).then((blob) => {
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = doc.originalName || `document-${doc.id}`;
                        document.body.appendChild(a);
                        a.click();
                        document.body.removeChild(a);
                        URL.revokeObjectURL(url);
                      });
                    }}
                  >
                    <Download className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 p-0 text-destructive"
                    onClick={() => {
                      if (
                        window.confirm(
                          'Supprimer ce document ? Cette action est irréversible.',
                        )
                      ) {
                        transactionDocumentsService.remove(doc.id).then(() => {
                          queryClient.invalidateQueries({
                            queryKey: ['transaction-documents', id],
                          });
                        });
                      }
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Dialog d'upload de document */}
      <Dialog open={docDialogOpen} onOpenChange={setDocDialogOpen}>
        <DialogTrigger asChild>
          <Button type="button" style={{ display: 'none' }} />
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nouveau document</DialogTitle>
            <DialogDescription>
              Joignez un reçu, une promesse, un acte ou un justificatif.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={(e) => { e.preventDefault(); uploadMutation.mutate(); }} className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label>Fichier</Label>
                <Input
                  type="file"
                  onChange={(e) => setDocFile(e.target.files?.[0] ?? null)}
                  disabled={uploadMutation.isPending}
                />
                {docFile && (
                  <p className="text-xs text-muted-foreground">
                    {docFile.name} ({(docFile.size / 1024).toFixed(1)} KB)
                  </p>
                )}
              </div>

              <div className="space-y-2 md:col-span-2">
                <Label>Titre</Label>
                <Input
                  value={docTitle}
                  onChange={(e) => setDocTitle(e.target.value)}
                  placeholder="Ex: Reçu d'avance, Promesse de vente…"
                  disabled={uploadMutation.isPending}
                />
              </div>

              <div className="space-y-2">
                <Label>Étape liée</Label>
                <Select
                  value={docStepId}
                  onValueChange={(val) => setDocStepId(val)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Aucune étape" />
                  </SelectTrigger>
                  <SelectContent>
                    {steps.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.stepType} — {s.status}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2 md:col-span-2">
                <Label>Catégorie</Label>
                <Input
                  value={docCategory}
                  onChange={(e) => setDocCategory(e.target.value)}
                  placeholder="Ex: Reçu, Contrat, Acte…"
                  disabled={uploadMutation.isPending}
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 mt-6">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDocDialogOpen(false)}
                disabled={uploadMutation.isPending}
              >
                Annuler
              </Button>
              <Button
                type="submit"
                disabled={uploadMutation.isPending || !docFile || !docTitle}
              >
                {uploadMutation.isPending ? (
                  <>
                    <X className="mr-2 h-4 w-4 animate-spin" />
                    Upload…
                  </>
                ) : (
                  <>
                    <Save className="mr-2 h-4 w-4" />
                    Upload
                  </>
                )}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
