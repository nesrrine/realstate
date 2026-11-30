import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  Logger,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { Role } from "../common/enums/role.enum";
import { UploadTransactionDocumentDto } from "./dto/upload-transaction-document.dto";
import { STORAGE_SERVICE, IStorageService } from "../storage/storage.interface";
import { Inject } from "@nestjs/common";

const DOCUMENT_SELECT = {
  id: true,
  title: true,
  description: true,
  url: true,
  storageKey: true,
  size: true,
  mimeType: true,
  originalName: true,
  category: true,
  stepId: true,
  createdAt: true,
};

@Injectable()
export class TransactionDocumentService {
  private readonly logger = new Logger(TransactionDocumentService.name);
  constructor(
    private prisma: PrismaService,
    @Inject(STORAGE_SERVICE) private storage: IStorageService,
  ) {}

  async upload(dto: UploadTransactionDocumentDto, file: Express.Multer.File, user: any) {
    const transaction = await this.prisma.transaction.findUnique({
      where: { id: dto.transactionId },
      select: {
        id: true,
        fieldAgentId: true,
        officeAgentId: true,
      },
    });

    if (!transaction) throw new NotFoundException(`Transaction ${dto.transactionId} not found`);

    if (user.role === Role.AGENT) {
      const agentId = await this.getAgentId(user.id);
      if (
        transaction.fieldAgentId !== agentId &&
        transaction.officeAgentId !== agentId
      ) {
        throw new ForbiddenException("Access denied");
      }
    }

    if (dto.stepId) {
      const step = await this.prisma.transactionStep.findUnique({
        where: { id: dto.stepId },
        select: { id: true, transactionId: true },
      });
      if (!step || step.transactionId !== dto.transactionId) {
        throw new NotFoundException(`Step ${dto.stepId} not found for this transaction`);
      }
    }

    const uploaded = await this.storage.upload(
      file.buffer,
      file.originalname,
      file.mimetype,
      "documents",
    );

    return this.prisma.transactionDocument.create({
      data: {
        transactionId: dto.transactionId,
        stepId: dto.stepId ?? null,
        title: dto.title,
        description: dto.description ?? null,
        url: uploaded.url,
        storageKey: uploaded.key,
        size: uploaded.size,
        mimeType: uploaded.mimeType,
        originalName: uploaded.originalName,
        category: dto.category ?? null,
      },
      select: DOCUMENT_SELECT,
    });
  }

  async findAllByTransaction(transactionId: string, user: any) {
    const transaction = await this.prisma.transaction.findUnique({
      where: { id: transactionId },
      select: {
        id: true,
        fieldAgentId: true,
        officeAgentId: true,
      },
    });

    if (!transaction) throw new NotFoundException(`Transaction ${transactionId} not found`);

    if (user.role === Role.AGENT) {
      const agentId = await this.getAgentId(user.id);
      if (
        transaction.fieldAgentId !== agentId &&
        transaction.officeAgentId !== agentId
      ) {
        throw new ForbiddenException("Access denied");
      }
    }

    return this.prisma.transactionDocument.findMany({
      where: { transactionId },
      select: DOCUMENT_SELECT,
      orderBy: { createdAt: "desc" },
    });
  }

  async remove(id: string, user: any) {
    const doc = await this.prisma.transactionDocument.findUnique({
      where: { id },
      include: {
        transaction: {
          select: { fieldAgentId: true, officeAgentId: true },
        },
      },
    });

    if (!doc) throw new NotFoundException(`Document ${id} not found`);

    if (user.role === Role.AGENT) {
      const agentId = await this.getAgentId(user.id);
      if (
        doc.transaction.fieldAgentId !== agentId &&
        doc.transaction.officeAgentId !== agentId
      ) {
        throw new ForbiddenException("Access denied");
      }
    }

    if (user.role !== Role.ADMIN && user.role !== Role.MANAGER) {
      throw new ForbiddenException("Only ADMIN/MANAGER can delete documents");
    }

    await this.storage.delete(doc.storageKey);
    await this.prisma.transactionDocument.delete({ where: { id } });
    return { message: `Document ${id} deleted` };
  }

  async download(id: string, user: any) {
    const doc = await this.prisma.transactionDocument.findUnique({
      where: { id },
      include: {
        transaction: {
          select: { fieldAgentId: true, officeAgentId: true },
        },
      },
    });

    if (!doc) throw new NotFoundException(`Document ${id} not found`);

    if (user.role === Role.AGENT) {
      const agentId = await this.getAgentId(user.id);
      if (
        doc.transaction.fieldAgentId !== agentId &&
        doc.transaction.officeAgentId !== agentId
      ) {
        throw new ForbiddenException("Access denied");
      }
    }

    const buffer = await this.storage.read(doc.storageKey);
    return {
      stream: buffer,
      filename: doc.originalName || `document-${doc.id}`,
      contentType: doc.mimeType || "application/octet-stream",
    };
  }

  private async getAgentId(userId: string): Promise<string> {
    const agent = await this.prisma.agent.findUnique({ where: { userId } });
    if (!agent) throw new ForbiddenException("No agent profile found");
    return agent.id;
  }
}
