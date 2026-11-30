
import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Clock, Check, FileText, Home, LayoutGrid, Loader2, Save, Tag, Target, User } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

import { transactionsService } from '@/services/transactions.service';
import { commissionsService, type CommissionPreview } from '@/services/commissions.service';
import { propertiesService, type Property } from '@/services/properties.service';
import { clientsService, type Client } from '@/services/clients.service';
import { agentsService } from '@/services/agents.service';
import { getErrorMessage } from '@/lib/errors';
import { PropertySelect, type PropertyOption } from './property-select';
import { ClientSelect, type ClientOption } from './client-select';
import { AgentSelect } from './agent-select';

const schema = z.object({
  propertyId: z.string().min(1, 'Bien requis'),
  clientId: z.string().min(1, 'Client requis'),
  ownerId: z.string().min(1, 'Propriétaire requis'),
  fieldAgentId: z.string().min(1, 'Agent terrain requis'),
  officeAgentId: z.string().min(1, 'Agent bureau requis'),
  transactionType: z.enum(['SALE', 'RENTAL']),
  amount: z.coerce.number().min(0, 'Montant invalide'),
  date: z.string().optional(),
  status: z.enum(['PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']),
  notes: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

function formatDt(value: number | string | undefined | null) {
  const number = Number(value ?? 0);

  return new Intl.NumberFormat('fr-TN', {
    style: 'decimal',
    maximumFractionDigits: 2,
  }).format(Number.isFinite(number) ? number : 0);
}

function formatRate(value: number | string | undefined | null) {
  return (Number(value ?? 0) * 100).toFixed(2);
}

/** Transaction créée depuis la fiche d'un bien */
export function TransactionForm({
  defaultPropertyId,
}: {
  defaultPropertyId?: string;
} = {}) {
  const router = useRouter();
  const qc = useQueryClient();

  const [preview, setPreview] = useState<CommissionPreview | null>(null);

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      transactionType: 'SALE',
      status: 'PENDING',
      date: new Date().toISOString().slice(0, 10),
      propertyId: defaultPropertyId ?? '',
    },
  });

  const propertyId = watch('propertyId');
  const amount = watch('amount');

  const { data: properties = [] } = useQuery({
    queryKey: ['properties', 'all-options'],
    queryFn: async () => {
      const pageSize = 100;
      const all: Property[] = [];
      let page = 1;
      let totalPages = 1;

      do {
        const result = await propertiesService.getAll({ page, limit: pageSize });
        all.push(...result.data);
        totalPages = result.meta?.totalPages ?? 1;
        page += 1;
      } while (page <= totalPages && page <= 200);

      return all;
    },
    staleTime: 60_000,
  });

  const { data: clients = [] } = useQuery({
    queryKey: ['clients', 'all-options'],
    queryFn: async () => {
      const pageSize = 100;
      const all: Client[] = [];
      let page = 1;
      let totalPages = 1;

      do {
        const result = await clientsService.getAll({ page, limit: pageSize });
        all.push(...result.data);
        totalPages = result.meta?.totalPages ?? 1;
        page += 1;
      } while (page <= totalPages && page <= 200);

      return all;
    },
    staleTime: 60_000,
  });

  const propertyOptions: PropertyOption[] = properties.map((p) => ({
    id: String(p.id),
    reference: p.reference ?? undefined,
    title: p.title,
    city: p.city,
    address: p.address ?? undefined,
    type: p.type ?? undefined,
    transactionType: p.transactionType ?? undefined,
    status: p.status ?? undefined,
    price: typeof p.price === 'number' ? p.price : null,
    surface: typeof p.surface === 'number' ? p.surface : null,
  }));

  const clientOptions: ClientOption[] = clients.map((c) => ({
    id: String(c.id),
    firstName: c.firstName,
    lastName: c.lastName,
    phone: c.phone ?? null,
    email: c.email ?? null,
    cinOrPassport: c.cinOrPassport ?? null,
    status: c.status ?? null,
  }));

  const { data: agents = [] } = useQuery({
    queryKey: ['agents', 'options'],
    queryFn: () => agentsService.getOptions(),
  });

  const { data: config } = useQuery({
    queryKey: ['commissions', 'config'],
    queryFn: () => commissionsService.getConfig(),
  });

  const selectedProperty = useMemo(
    () => properties.find((p) => p.id === propertyId),
    [properties, propertyId],
  );

  useEffect(() => {
    if (selectedProperty?.owner?.id) {
      setValue('ownerId', selectedProperty.owner.id);
    }

    if (selectedProperty?.fieldAgent?.id) {
      setValue('fieldAgentId', selectedProperty.fieldAgent.id);
    }

    if (selectedProperty?.officeAgent?.id) {
      setValue('officeAgentId', selectedProperty.officeAgent.id);
    }

    if (selectedProperty?.price && !amount) {
      setValue('amount', Number(selectedProperty.price));
    }

    if (selectedProperty?.transactionType) {
      setValue('transactionType', selectedProperty.transactionType);
    }
  }, [selectedProperty, setValue, amount]);

  // Aperçu des commissions calculé par le backend
  useEffect(() => {
    if (amount === undefined || amount === null || !Number.isFinite(Number(amount)) || Number(amount) <= 0) {
      setPreview(null);
      return;
    }

    let cancelled = false;

    const timeout = setTimeout(async () => {
      try {
        const result = await commissionsService.preview(Number(amount));

        if (!cancelled) {
          setPreview(result);
        }
      } catch {
        if (!cancelled) {
          setPreview(null);
        }
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
  }, [amount]);

  const mutation = useMutation({
    mutationFn: (values: FormValues) =>
      transactionsService.create({
        ...values,
        createCommission: true,
      }),

    onSuccess: () => {
      toast.success('Transaction créée');

      qc.invalidateQueries({ queryKey: ['transactions'] });
      qc.invalidateQueries({ queryKey: ['commissions'] });

      router.push('/crm/transactions');
    },

    onError: (err) => toast.error(getErrorMessage(err)),
  });

  return (
    <form
      onSubmit={handleSubmit((values) => mutation.mutate(values))}
      className="space-y-6"
    >
      {/* Informations principales */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <LayoutGrid className="h-5 w-5" />
            Informations principales
          </CardTitle>
          <CardDescription>
            Sélectionnez le bien et le client pour cette transaction.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2 md:col-span-2">
            <Label className="flex items-center gap-2">
              <Home className="h-4 w-4" />
              Bien <span className="text-destructive">*</span>
            </Label>

            <PropertySelect
              options={propertyOptions}
              value={watch('propertyId')}
              onChange={(id) => setValue('propertyId', id)}
              placeholder="Sélectionner un bien…"
            />

            {errors.propertyId && (
              <p className="text-sm text-destructive">
                {errors.propertyId.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              <User className="h-4 w-4" />
              Client <span className="text-destructive">*</span>
            </Label>

            <ClientSelect
              options={clientOptions}
              value={watch('clientId')}
              onChange={(id) => setValue('clientId', id)}
              placeholder="Sélectionner un client…"
            />

            {errors.clientId && (
              <p className="text-sm text-destructive">
                {errors.clientId.message}
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Affectation des agents */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="h-5 w-5" />
            Affectation des agents
          </CardTitle>
          <CardDescription>
            Désignez les agents terrain et bureau de la transaction.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              <User className="h-4 w-4" />
              Agent terrain <span className="text-destructive">*</span>
            </Label>

            <AgentSelect
              options={agents.map((a) => ({
                id: String(a.id),
                firstName: a.user.firstName,
                lastName: a.user.lastName,
                email: a.user.email ?? null,
              }))}
              value={watch('fieldAgentId')}
              onChange={(id) => setValue('fieldAgentId', id)}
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
              options={agents.map((a) => ({
                id: String(a.id),
                firstName: a.user.firstName,
                lastName: a.user.lastName,
                email: a.user.email ?? null,
              }))}
              value={watch('officeAgentId')}
              onChange={(id) => setValue('officeAgentId', id)}
              placeholder="Sélectionner l'agent bureau…"
            />

            {errors.officeAgentId && (
              <p className="text-sm text-destructive">
                {errors.officeAgentId.message}
              </p>
            )}
          </div>

          <input type="hidden" {...register('ownerId')} />
        </CardContent>
      </Card>

      {/* Détails de transaction */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Détails de transaction
          </CardTitle>
          <CardDescription>
            Type, statut, montant et date de la transaction.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              <Tag className="h-4 w-4" />
              Type
            </Label>

            <Controller
              control={control}
              name="transactionType"
              render={({ field }) => (
                <Select
                  value={field.value}
                  onValueChange={field.onChange}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Type de transaction" />
                  </SelectTrigger>

                  <SelectContent>
                    <SelectItem value="SALE" className="text-emerald-700">
                      <span className="flex items-center gap-2">
                        <Tag className="h-3.5 w-3.5" />
                        Vente
                      </span>
                    </SelectItem>
                    <SelectItem value="RENTAL" className="text-blue-700">
                      <span className="flex items-center gap-2">
                        <Tag className="h-3.5 w-3.5" />
                        Location
                      </span>
                    </SelectItem>
                  </SelectContent>
                </Select>
              )}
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
                    <SelectValue />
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

          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              <Tag className="h-4 w-4" />
              Montant (DT) <span className="text-destructive">*</span>
            </Label>
            <Input
              type="number"
              min="0"
              step="0.01"
              {...register('amount')}
            />

            {errors.amount && (
              <p className="text-sm text-destructive">
                {errors.amount.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              <Clock className="h-4 w-4" />
              Date
            </Label>
            <Input type="date" {...register('date')} />
          </div>

          <div className="space-y-2 md:col-span-2">
            <Label className="flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Notes
            </Label>
            <Input {...register('notes')} />
          </div>
        </CardContent>
      </Card>

      {preview && config && (
        <Card>
          <CardHeader>
            <CardTitle>Aperçu des commissions</CardTitle>

            <CardDescription>
              Acheteur : {formatRate(preview.buyerCommissionRate)} % —
              Vendeur : {formatRate(preview.sellerCommissionRate)} % —
              Terrain : {formatRate(preview.fieldAgentShareRate)} % —
              Bureau : {formatRate(preview.officeAgentShareRate)} %
            </CardDescription>
          </CardHeader>

          <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 text-sm">
            <div>
              <span className="text-muted-foreground">
                Commission acheteur
              </span>
              <p className="text-lg font-semibold">
                {formatDt(preview.buyerAmount)} DT
              </p>
            </div>

            <div>
              <span className="text-muted-foreground">
                Commission vendeur
              </span>
              <p className="text-lg font-semibold">
                {formatDt(preview.sellerAmount)} DT
              </p>
            </div>

            <div>
              <span className="text-muted-foreground">
                Commission totale
              </span>
              <p className="text-lg font-bold">
                {formatDt(preview.amount)} DT
              </p>
            </div>

            <div>
              <span className="text-muted-foreground">
                Part agence
              </span>
              <p className="text-lg font-semibold text-green-600">
                {formatDt(preview.agencyAmount)} DT
              </p>
            </div>

            <div>
              <span className="text-muted-foreground">
                Part agent terrain
              </span>
              <p className="text-lg font-semibold text-blue-600">
                {formatDt(preview.fieldAgentAmount)} DT
              </p>
            </div>

            <div>
              <span className="text-muted-foreground">
                Part agent bureau
              </span>
              <p className="text-lg font-semibold text-teal-600">
                {formatDt(preview.officeAgentAmount)} DT
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      <Button type="submit" disabled={mutation.isPending}>
        {mutation.isPending ? (
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        ) : (
          <Save className="mr-2 h-4 w-4" />
        )}

        Enregistrer
      </Button>
    </form>
  );
}
