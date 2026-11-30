import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  Logger,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { Role } from "../common/enums/role.enum";
import {
  CreateTransactionPaymentDto,
  UpdateTransactionPaymentDto,
} from "./dto/create-transaction-payment.dto";
import { TransactionPaymentFilterDto } from "./dto/transaction-payment-filter.dto";
import {
  TransactionPaymentStatus,
  CashEntryType,
} from "@prisma/client";

const PAYMENT_SELECT = {
  id: true,
  amount: true,
  date: true,
  paymentMethod: true,
  reference: true,
  status: true,
  justificationUrl: true,
  createdAt: true,
  updatedAt: true,
  agent: {
    select: {
      id: true,
      user: { select: { firstName: true, lastName: true } },
    },
  },
};

@Injectable()
export class TransactionPaymentService {
  private readonly logger = new Logger(TransactionPaymentService.name);
  constructor(
    private prisma: PrismaService,
  ) {}

  async create(dto: CreateTransactionPaymentDto, user: any) {
    const step = await this.prisma.transactionStep.findUnique({
      where: { id: dto.stepId },
      include: {
        transaction: {
          select: {
            id: true,
            amount: true,
            fieldAgentId: true,
            officeAgentId: true,
          },
        },
        payments: {
          where: { status: TransactionPaymentStatus.VALIDATED },
          select: { amount: true },
        },
      },
    });

    if (!step) throw new NotFoundException(`Step ${dto.stepId} not found`);

    if (user.role === Role.AGENT) {
      const agentId = await this.getAgentId(user.id);
      if (
        step.transaction.fieldAgentId !== agentId &&
        step.transaction.officeAgentId !== agentId
      ) {
        throw new ForbiddenException("Access denied");
      }
    }

    // Vérifier que le total des paiements validés ne dépasse pas le montant de la transaction
    const existingValidatedSum = step.payments.reduce(
      (s, p) => s + Number(p.amount),
      0,
    );
    const newTotal = existingValidatedSum + Number(dto.amount);
    const txAmount = Number(step.transaction.amount);

    if (newTotal > txAmount && user.role !== Role.ADMIN) {
      throw new BadRequestException(
        `Total des paiements validés (${newTotal}) dépasse le montant de la transaction (${txAmount}). Autorisation ADMIN requise.`,
      );
    }

    return this.prisma.$transaction(async (tx) => {
      const payment = await tx.transactionPayment.create({
        data: {
          stepId: dto.stepId,
          transactionId: step.transaction.id,
          amount: dto.amount,
          date: new Date(dto.date),
          paymentMethod: dto.paymentMethod,
          reference: dto.reference ?? null,
          status: dto.status ?? TransactionPaymentStatus.PENDING,
          agentId: dto.agentId,
        },
        select: PAYMENT_SELECT,
      });

      // Créer l'entrée de caisse si le paiement est validé
      if (payment.status === TransactionPaymentStatus.VALIDATED) {
        await tx.cashEntry.create({
          data: {
            type: CashEntryType.TRANSACTION_PAYMENT,
            date: new Date(dto.date),
            amount: dto.amount,
            label: `Paiement transaction ${step.transaction.id} - étape ${step.stepType}`,
            category: "TRANSACTION",
            paymentMethod: dto.paymentMethod,
            transactionPaymentId: payment.id,
            createdById: user.id,
          },
        });

        // Mettre à jour le montant payé de l'étape
        const stepPaidSum =
          existingValidatedSum + Number(dto.amount);
        await tx.transactionStep.update({
          where: { id: dto.stepId },
          data: { paidAmount: stepPaidSum },
        });
      }

      return tx.transactionPayment.findUnique({
        where: { id: payment.id },
        select: PAYMENT_SELECT,
      });
    });
  }

  async findAll(filter: TransactionPaymentFilterDto, user: any) {
    const page = Math.max(1, filter.page ?? 1);
    const limit = Math.min(Math.max(1, filter.limit ?? 20), 100);
    const skip = (page - 1) * limit;

    const where: any = {};
    if (filter.stepId) where.stepId = filter.stepId;
    if (filter.transactionId) where.transactionId = filter.transactionId;
    if (filter.agentId) where.agentId = filter.agentId;
    if (filter.status) where.status = filter.status;
    if (filter.paymentMethod) where.paymentMethod = filter.paymentMethod;

    if (filter.fromDate || filter.toDate) {
      where.date = {};
      if (filter.fromDate) where.date.gte = new Date(filter.fromDate);
      if (filter.toDate) where.date.lte = new Date(filter.toDate);
    }

    if (user.role === Role.AGENT) {
      const agentId = await this.getAgentId(user.id);
      where.transaction = {
        OR: [{ fieldAgentId: agentId }, { officeAgentId: agentId }],
      };
    }

    const [total, data] = await this.prisma.$transaction([
      this.prisma.transactionPayment.count({ where }),
      this.prisma.transactionPayment.findMany({
        where,
        select: PAYMENT_SELECT,
        orderBy: { date: "desc" },
        skip,
        take: limit,
      }),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(id: string, user: any) {
    const payment = await this.prisma.transactionPayment.findUnique({
      where: { id },
      select: {
        ...PAYMENT_SELECT,
        step: {
          select: {
            id: true,
            stepType: true,
            transaction: {
              select: {
                id: true,
                fieldAgentId: true,
                officeAgentId: true,
              },
            },
          },
        },
      },
    });

    if (!payment) throw new NotFoundException(`Payment ${id} not found`);

    if (user.role === Role.AGENT) {
      const agentId = await this.getAgentId(user.id);
      if (
        payment.step.transaction.fieldAgentId !== agentId &&
        payment.step.transaction.officeAgentId !== agentId
      ) {
        throw new ForbiddenException("Access denied");
      }
    }

    return payment;
  }

  async update(id: string, dto: UpdateTransactionPaymentDto, user: any) {
    const existing = await this.prisma.transactionPayment.findUnique({
      where: { id },
      include: {
        step: {
          include: {
            transaction: true,
            payments: {
              where: { status: TransactionPaymentStatus.VALIDATED, id: { not: id } },
              select: { amount: true },
            },
          },
        },
      },
    });

    if (!existing) throw new NotFoundException(`Payment ${id} not found`);

    if (user.role === Role.AGENT) {
      const agentId = await this.getAgentId(user.id);
      if (
        existing.step.transaction.fieldAgentId !== agentId &&
        existing.step.transaction.officeAgentId !== agentId
      ) {
        throw new ForbiddenException("Access denied");
      }
    }

    // Seuls ADMIN/MANAGER peuvent changer le statut de VALIDATED/ANNULÉ
    if (
      dto.status !== undefined &&
      (user.role !== Role.ADMIN && user.role !== Role.MANAGER)
    ) {
      throw new ForbiddenException("Seuls ADMIN/MANAGER peuvent valider/annuler un paiement");
    }

    const data: any = {};
    if (dto.amount !== undefined) data.amount = dto.amount;
    if (dto.date !== undefined) data.date = new Date(dto.date);
    if (dto.paymentMethod !== undefined) data.paymentMethod = dto.paymentMethod;
    if (dto.reference !== undefined) data.reference = dto.reference;
    if (dto.status !== undefined) data.status = dto.status;
    if (dto.justificationUrl !== undefined) data.justificationUrl = dto.justificationUrl;
    if (dto.agentId !== undefined) data.agentId = dto.agentId;

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.transactionPayment.update({
        where: { id },
        data,
        select: PAYMENT_SELECT,
      });

      // Gérer la caisse et le montant payé de l'étape si le statut change vers VALIDATED
      if (dto.status === TransactionPaymentStatus.VALIDATED && existing.status !== TransactionPaymentStatus.VALIDATED) {
        // Créer entrée de caisse
        await tx.cashEntry.create({
          data: {
            type: CashEntryType.TRANSACTION_PAYMENT,
            date: existing.date,
            amount: existing.amount,
            label: `Paiement transaction ${existing.step.transaction.id} - étape ${existing.step.stepType}`,
            category: "TRANSACTION",
            paymentMethod: existing.paymentMethod,
            transactionPaymentId: existing.id,
            createdById: user.id,
          },
        });

        // Recalculer le paidAmount de l'étape
        const validatedSum = existing.step.payments.reduce(
          (s, p) => s + Number(p.amount),
          0,
        ) + Number(existing.amount);
        await tx.transactionStep.update({
          where: { id: existing.stepId },
          data: { paidAmount: validatedSum },
        });
      }

      if (
        dto.status === TransactionPaymentStatus.CANCELLED &&
        existing.status === TransactionPaymentStatus.VALIDATED
      ) {
        // Supprimer l'entrée de caisse liée
        await tx.cashEntry.deleteMany({
          where: { transactionPaymentId: existing.id },
        });

        // Recalculer le paidAmount de l'étape
        const validatedSum = existing.step.payments.reduce(
          (s, p) => s + Number(p.amount),
          0,
        );
        await tx.transactionStep.update({
          where: { id: existing.stepId },
          data: { paidAmount: validatedSum || null },
        });
      }

      return updated;
    });
  }

  async remove(id: string, user: any) {
    const payment = await this.prisma.transactionPayment.findUnique({
      where: { id },
      include: { step: { include: { transaction: true } } },
    });

    if (!payment) throw new NotFoundException(`Payment ${id} not found`);

    if (user.role !== Role.ADMIN && user.role !== Role.MANAGER) {
      throw new ForbiddenException("Only ADMIN/MANAGER can delete payments");
    }

    // Supprimer l'entrée de caisse si liée
    if (payment.status === TransactionPaymentStatus.VALIDATED) {
      await this.prisma.cashEntry.deleteMany({
        where: { transactionPaymentId: id },
      });

      // Recalculer le paidAmount de l'étape
      const remaining = await this.prisma.transactionPayment.findMany({
        where: {
          stepId: payment.stepId,
          status: TransactionPaymentStatus.VALIDATED,
          id: { not: id },
        },
        select: { amount: true },
      });
      const sum = remaining.reduce((s, p) => s + Number(p.amount), 0);
      await this.prisma.transactionStep.update({
        where: { id: payment.stepId },
        data: { paidAmount: sum > 0 ? sum : null },
      });
    }

    await this.prisma.transactionPayment.delete({ where: { id } });
    return { message: `Payment ${id} deleted` };
  }

  private async getAgentId(userId: string): Promise<string> {
    const agent = await this.prisma.agent.findUnique({ where: { userId } });
    if (!agent) throw new ForbiddenException("No agent profile found");
    return agent.id;
  }
}
