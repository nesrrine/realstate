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
  CreateTransactionStepDto,
  UpdateTransactionStepDto,
} from "./dto/create-transaction-step.dto";
import { TransactionStepFilterDto } from "./dto/transaction-step-filter.dto";
import {
  TransactionStepStatus,
  TransactionStepType,
} from "@prisma/client";

const STEP_SELECT = {
  id: true,
  stepType: true,
  status: true,
  plannedAmount: true,
  paidAmount: true,
  signingDate: true,
  paymentDate: true,
  paymentMethod: true,
  paymentReference: true,
  receiverName: true,
  notes: true,
  documentUrl: true,
  createdAt: true,
  updatedAt: true,
  payments: {
    select: {
      id: true,
      amount: true,
      date: true,
      paymentMethod: true,
      reference: true,
      status: true,
      createdAt: true,
    },
    orderBy: { date: "desc" as const },
  },
  documents: {
    select: {
      id: true,
      title: true,
      url: true,
      category: true,
      createdAt: true,
    },
    orderBy: { createdAt: "desc" as const },
  },
};

@Injectable()
export class TransactionStepService {
  private readonly logger = new Logger(TransactionStepService.name);
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateTransactionStepDto, user: any) {
    const transaction = await this.prisma.transaction.findUnique({
      where: { id: dto.transactionId },
      select: { id: true, fieldAgentId: true, officeAgentId: true, status: true },
    });

    if (!transaction) {
      throw new NotFoundException(`Transaction ${dto.transactionId} not found`);
    }

    if (user.role === Role.AGENT) {
      const agentId = await this.getAgentId(user.id);
      if (
        transaction.fieldAgentId !== agentId &&
        transaction.officeAgentId !== agentId
      ) {
        throw new ForbiddenException("Access denied");
      }
    }

    // Une seule étape par type par transaction (pour l'instant)
    const existing = await this.prisma.transactionStep.findFirst({
      where: {
        transactionId: dto.transactionId,
        stepType: dto.stepType,
      },
    });
    if (existing) {
      throw new BadRequestException(
        `Étape ${dto.stepType} déjà existante pour cette transaction`,
      );
    }

    return this.prisma.transactionStep.create({
      data: {
        transactionId: dto.transactionId,
        stepType: dto.stepType,
        status: dto.status ?? TransactionStepStatus.PENDING,
        plannedAmount: dto.plannedAmount ?? null,
        signingDate: dto.signingDate ? new Date(dto.signingDate) : null,
        paymentDate: dto.paymentDate ? new Date(dto.paymentDate) : null,
        paymentMethod: dto.paymentMethod ?? null,
        paymentReference: dto.paymentReference ?? null,
        receiverName: dto.receiverName ?? null,
        notes: dto.notes ?? null,
      },
      select: STEP_SELECT,
    });
  }

  async findAll(filter: TransactionStepFilterDto, user: any) {
    const page = Math.max(1, filter.page ?? 1);
    const limit = Math.min(Math.max(1, filter.limit ?? 20), 100);
    const skip = (page - 1) * limit;

    const where: any = {};
    if (filter.transactionId) where.transactionId = filter.transactionId;
    if (filter.stepType) where.stepType = filter.stepType;
    if (filter.status) where.status = filter.status;

    if (user.role === Role.AGENT) {
      const agentId = await this.getAgentId(user.id);
      where.transaction = {
        OR: [{ fieldAgentId: agentId }, { officeAgentId: agentId }],
      };
    }

    const [total, data] = await this.prisma.$transaction([
      this.prisma.transactionStep.count({ where }),
      this.prisma.transactionStep.findMany({
        where,
        select: STEP_SELECT,
        orderBy: { createdAt: "desc" },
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
    const step = await this.prisma.transactionStep.findUnique({
      where: { id },
      select: {
        ...STEP_SELECT,
        transaction: {
          select: {
            id: true,
            fieldAgentId: true,
            officeAgentId: true,
            client: { select: { id: true, firstName: true, lastName: true } },
            property: { select: { id: true, title: true, reference: true } },
          },
        },
      },
    });

    if (!step) throw new NotFoundException(`Step ${id} not found`);

    if (user.role === Role.AGENT) {
      const agentId = await this.getAgentId(user.id);
      if (
        step.transaction.fieldAgentId !== agentId &&
        step.transaction.officeAgentId !== agentId
      ) {
        throw new ForbiddenException("Access denied");
      }
    }

    return step;
  }

  async update(id: string, dto: UpdateTransactionStepDto, user: any) {
    const existing = await this.prisma.transactionStep.findUnique({
      where: { id },
      include: { transaction: true },
    });

    if (!existing) throw new NotFoundException(`Step ${id} not found`);

    if (user.role === Role.AGENT) {
      const agentId = await this.getAgentId(user.id);
      if (
        existing.transaction.fieldAgentId !== agentId &&
        existing.transaction.officeAgentId !== agentId
      ) {
        throw new ForbiddenException("Access denied");
      }
    }

    const data: any = {};
    if (dto.status !== undefined) data.status = dto.status;
    if (dto.plannedAmount !== undefined) data.plannedAmount = dto.plannedAmount;
    if (dto.signingDate !== undefined)
      data.signingDate = dto.signingDate ? new Date(dto.signingDate) : null;
    if (dto.paymentDate !== undefined)
      data.paymentDate = dto.paymentDate ? new Date(dto.paymentDate) : null;
    if (dto.paymentMethod !== undefined) data.paymentMethod = dto.paymentMethod;
    if (dto.paymentReference !== undefined)
      data.paymentReference = dto.paymentReference;
    if (dto.receiverName !== undefined) data.receiverName = dto.receiverName;
    if (dto.notes !== undefined) data.notes = dto.notes;

    return this.prisma.transactionStep.update({
      where: { id },
      data,
      select: STEP_SELECT,
    });
  }

  async remove(id: string, user: any) {
    const step = await this.prisma.transactionStep.findUnique({
      where: { id },
      include: { transaction: true },
    });

    if (!step) throw new NotFoundException(`Step ${id} not found`);

    if (user.role !== Role.ADMIN && user.role !== Role.MANAGER) {
      throw new ForbiddenException("Only ADMIN/MANAGER can delete steps");
    }

    await this.prisma.transactionStep.delete({ where: { id } });
    return { message: `Step ${id} deleted` };
  }

  private async getAgentId(userId: string): Promise<string> {
    const agent = await this.prisma.agent.findUnique({ where: { userId } });
    if (!agent) throw new ForbiddenException("No agent profile found");
    return agent.id;
  }
}
