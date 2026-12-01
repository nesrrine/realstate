
'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { FileText, Plus } from 'lucide-react';

import {
  transactionsService,
  type TransactionFilters,
} from '@/services/transactions.service';
import { agentsService } from '@/services/agents.service';
import { propertiesService } from '@/services/properties.service';
import { clientsService } from '@/services/clients.service';
import { useAuth } from '@/providers/AuthProvider';
import { useDebounce } from '@/hooks/use-debounce';
import { getErrorMessage } from '@/lib/errors';
import { queryKeys } from '@/lib/query-keys';
import {
  TRANSACTION_LABELS,
  TRANSACTION_STATUS_LABELS,
} from '@/lib/property-constants';

import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { PageHeader } from '@/components/shared/page-header';
import { EmptyState } from '@/components/shared/empty-state';
import { DataTablePagination } from '@/components/shared/data-table-pagination';
import { usePersistentState } from '@/hooks/use-persistent-state';
import { ExportExcelButton } from '@/components/shared/export-excel-button';

import { TransactionsFiltersBar } from '@/components/transactions/transactions-filters-bar';
import {
  TransactionsTable,
  TransactionsTableSkeleton,
} from '@/components/transactions/transactions-table';

const DEFAULT_LIMIT = 20;

function formatDT(value: number | string): string {
  const n = typeof value === 'string' ? parseFloat(value) : value;
  if (Number.isNaN(n)) return '—';
  return new Intl.NumberFormat('fr-TN', { maximumFractionDigits: 0 }).format(n);
}

export default function TransactionsPage() {
  const { user } = useAuth();

  const canManage =
    user?.role === 'ADMIN' || user?.role === 'MANAGER';

  const canDelete = user?.role === 'ADMIN' || user?.role === 'MANAGER';

  const [filters, setFilters] =
    usePersistentState<TransactionFilters>('transactions', {
      page: 1,
      limit: DEFAULT_LIMIT,
    });

  const debouncedFilters = useDebounce(filters, 300);

  // Mise à jour des filtres avec retour à la première page.
  const updateFilters = (patch: Partial<TransactionFilters>) => {
    setFilters((current) => ({
      ...current,
      ...patch,
      page: 1,
    }));
  };

  // Chargement des agents pour les filtres.
  const { data: agents = [] } = useQuery({
    queryKey: queryKeys.agents.options,
    queryFn: agentsService.getOptions,
    enabled: canManage,
    staleTime: 5 * 60_000,
  });

  // Chargement des biens pour le filtre.
  const { data: properties = [] } = useQuery({
    queryKey: ['properties', 'options'],
    queryFn: propertiesService.getOptions,
    staleTime: 5 * 60_000,
  });

  // Chargement des clients pour le filtre.
  const { data: clients = [] } = useQuery({
    queryKey: ['clients', 'options'],
    queryFn: clientsService.getOptions,
    staleTime: 5 * 60_000,
  });

  // Chargement des transactions.
  const {
    data: txData,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: queryKeys.transactions.list(debouncedFilters),
    queryFn: () => transactionsService.getAll(debouncedFilters),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });

  const rows = txData?.data ?? [];
  const meta = txData?.meta;
  const total = meta?.total ?? rows.length;

  // Résumé de la page courante (plus logique qu'un CA global).
  const active = rows.filter((t) => t.status !== 'CANCELLED');
  const sumAmount = active.reduce((s, t) => s + (parseFloat(String(t.amount)) || 0), 0);
  const sumCommission = active.reduce(
    (s, t) => s + (t.commission ? parseFloat(String(t.commission.amount)) || 0 : 0),
    0,
  );
  const completed = rows.filter((t) => t.status === 'COMPLETED').length;
  const completionRate = rows.length > 0 ? Math.round((completed / rows.length) * 100) : 0;

  const kpis = [
    { label: 'Transactions', value: formatDT(total), hint: `${rows.length} sur cette page` },
    { label: 'Montant total', value: `${formatDT(sumAmount)} DT`, hint: 'hors annulées' },
    { label: 'Commissions', value: `${formatDT(sumCommission)} DT`, hint: 'sur la page' },
    { label: 'Taux de complétion', value: `${completionRate}%`, hint: `${completed} terminées` },
  ];

  // Agent : uniquement la liste des noms des transactions qui le concernent.
  if (!canManage) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Transactions"
          description="Les transactions qui vous concernent"
        />

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <FileText className="h-5 w-5" />
              Liste ({total})
            </CardTitle>
          </CardHeader>

          <CardContent>
            {isLoading ? (
              <TransactionsTableSkeleton />
            ) : isError ? (
              <div className="flex flex-col items-center gap-4 py-8">
                <p className="text-sm text-destructive">{getErrorMessage(error)}</p>
                <Button variant="outline" onClick={() => refetch()}>
                  Réessayer
                </Button>
              </div>
            ) : rows.length === 0 ? (
              <EmptyState
                icon={FileText}
                title="Aucune transaction trouvée"
                description="Aucune transaction ne vous est rattachée pour le moment."
              />
            ) : (
              <ul className="divide-y divide-border">
                {rows.map((tx) => (
                  <li key={tx.id} className="flex flex-col gap-1 py-3 text-sm">
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-medium">
                        {tx.property?.title ?? tx.propertyId}
                      </span>
                      <span className="shrink-0 text-xs text-muted-foreground">
                        {TRANSACTION_LABELS[tx.type]}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                      <span>
                        Client :{' '}
                        {tx.client
                          ? `${tx.client.firstName} ${tx.client.lastName}`
                          : tx.clientId}
                      </span>
                      {tx.property?.city && <span>Bien : {tx.property.city}</span>}
                      <span>Statut : {TRANSACTION_STATUS_LABELS[tx.status]}</span>
                      {tx.date && (
                        <span>
                          Date :{' '}
                          {new Date(tx.date).toLocaleDateString('fr-FR')}
                        </span>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Transactions"
        description="Ventes et locations finalisées"
        actions={
          <div className="flex flex-wrap gap-2">
            <ExportExcelButton type="transactions" />

            {canManage && (
              <Link href="/crm/transactions/new">
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  Nouvelle transaction
                </Button>
              </Link>
            )}
          </div>
        }
      />

      {/* Résumé */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((k) => (
          <Card key={k.label} className="rounded-2xl border shadow-sm">
            <CardContent className="p-5">
              <p className="text-sm text-muted-foreground">{k.label}</p>
              <p className="mt-1 text-2xl font-bold tracking-tight">{k.value}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">{k.hint}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filtres */}
      <Card>
        <CardHeader>
          <CardTitle>Filtres</CardTitle>
        </CardHeader>

        <CardContent className="pt-0">
          <TransactionsFiltersBar
            filters={filters}
            agents={agents}
            properties={properties}
            clients={clients}
            canManage={canManage}
            onChange={updateFilters}
            onReset={() =>
              setFilters({
                page: 1,
                limit: DEFAULT_LIMIT,
              })
            }
          />
        </CardContent>
      </Card>

      {/* Liste des transactions */}
      <Card
        className={
          isFetching && !isLoading
            ? 'opacity-70 transition-opacity'
            : ''
        }
      >
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <FileText className="h-5 w-5" />
            Liste ({total})
          </CardTitle>
        </CardHeader>

        <CardContent>
          {isLoading ? (
            <TransactionsTableSkeleton />
          ) : isError ? (
            <div className="flex flex-col items-center gap-4 py-8">
              <p className="text-sm text-destructive">
                {getErrorMessage(error)}
              </p>

              <Button
                variant="outline"
                onClick={() => refetch()}
              >
                Réessayer
              </Button>
            </div>
          ) : rows.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="Aucune transaction trouvée"
              description="Aucune transaction ne correspond à vos critères de recherche."
            />
          ) : (
            <>
              <TransactionsTable
                items={rows}
                canManage={canManage}
                canDelete={canDelete}
              />

              {meta && meta.total > 0 && (
                <div className="border-t border-border px-6 py-4">
                  <DataTablePagination
                    meta={meta}
                    onPage={(page) =>
                      setFilters((current) => ({
                        ...current,
                        page,
                      }))
                    }
                    onLimit={(limit) =>
                      updateFilters({ limit })
                    }
                  />
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
