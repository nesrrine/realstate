
import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
  ParseUUIDPipe,
  UseInterceptors,
  UploadedFile,
  Res,
} from "@nestjs/common";

import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiParam,
  ApiResponse,
  ApiConsumes,
  ApiBody,
} from "@nestjs/swagger";

import { FileInterceptor } from "@nestjs/platform-express";
import { StreamableFile } from "@nestjs/common";
import { Response } from "express";

import { TransactionsService } from "./transactions.service";
import { TransactionStepService } from "./transaction-step.service";
import { TransactionPaymentService } from "./transaction-payment.service";
import { TransactionDocumentService } from "./transaction-document.service";

import { CreateTransactionDto } from "./dto/create-transaction.dto";
import { UpdateTransactionDto } from "./dto/update-transaction.dto";
import { TransactionFilterDto } from "./dto/transaction-filter.dto";
import { CreateTransactionStepDto } from "./dto/create-transaction-step.dto";
import { UpdateTransactionStepDto } from "./dto/create-transaction-step.dto";
import { TransactionStepFilterDto } from "./dto/transaction-step-filter.dto";
import { CreateTransactionPaymentDto } from "./dto/create-transaction-payment.dto";
import { UpdateTransactionPaymentDto } from "./dto/create-transaction-payment.dto";
import { TransactionPaymentFilterDto } from "./dto/transaction-payment-filter.dto";
import { UploadTransactionDocumentDto } from "./dto/upload-transaction-document.dto";

import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { RolesGuard } from "../common/guards/roles.guard";

import { Roles } from "../common/decorators/roles.decorator";
import { CurrentUser } from "../common/decorators/current-user.decorator";

import { Role } from "../common/enums/role.enum";

@ApiTags("Transactions")
@ApiBearerAuth("JWT")
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller("transactions")
export class TransactionsController {
  constructor(
    private readonly transactionsService: TransactionsService,
    private readonly stepService: TransactionStepService,
    private readonly paymentService: TransactionPaymentService,
    private readonly documentService: TransactionDocumentService,
  ) {}

  /**
   * GET /transactions
   * Liste paginée des transactions.
   */
  @Get()
  @Roles(Role.ADMIN, Role.MANAGER, Role.AGENT)
  @ApiOperation({
    summary: "Lister les transactions",
    description:
      "Retourne une liste paginée avec filtres et recherche. " +
      "Les agents ne voient que leurs propres transactions.",
  })
  @ApiResponse({
    status: 200,
    description:
      "Liste paginée avec les relations property, client, owner, agents et commission.",
  })
  @ApiResponse({
    status: 401,
    description: "Non authentifié.",
  })
  findAll(
    @Query() filter: TransactionFilterDto,
    @CurrentUser() user: any,
  ) {
    return this.transactionsService.findAll(filter, user);
  }

  /**
   * GET /transactions/:id
   * Détail d'une transaction.
   */
  @Get(":id")
  @Roles(Role.ADMIN, Role.MANAGER, Role.AGENT)
  @ApiOperation({
    summary: "Récupérer une transaction",
    description:
      "Retourne les détails complets d'une transaction avec sa commission.",
  })
  @ApiParam({
    name: "id",
    description: "Identifiant de la transaction",
    type: String,
  })
  @ApiResponse({
    status: 200,
    description: "Transaction trouvée.",
  })
  @ApiResponse({
    status: 403,
    description: "Accès refusé à cette transaction.",
  })
  @ApiResponse({
    status: 404,
    description: "Transaction introuvable.",
  })
  findOne(
    @Param("id") id: string,
    @CurrentUser() user: any,
  ) {
    return this.transactionsService.findOne(id, user);
  }

  /**
   * POST /transactions
   * Création d'une transaction.
   */
  @Post()
  @Roles(Role.ADMIN, Role.MANAGER)
  @ApiOperation({
    summary: "Créer une transaction",
    description:
      "Crée une transaction et sa commission associée par défaut. " +
      "Les taux sont récupérés depuis la configuration des commissions.",
  })
  @ApiResponse({
    status: 201,
    description: "Transaction créée avec succès.",
  })
  @ApiResponse({
    status: 400,
    description: "Données invalides ou erreur de calcul de commission.",
  })
  @ApiResponse({
    status: 403,
    description: "Seuls ADMIN et MANAGER peuvent créer une transaction.",
  })
  create(
    @Body() dto: CreateTransactionDto,
    @CurrentUser() user: any,
  ) {
    return this.transactionsService.create(dto, user);
  }

  /**
   * PUT /transactions/:id
   * Modification d'une transaction.
   */
  @Put(":id")
  @Roles(Role.ADMIN, Role.MANAGER)
  @ApiOperation({
    summary: "Modifier une transaction",
    description:
      "Modifie le montant, la date, le statut, les notes et les agents. " +
      "Lorsque le montant change, la commission existante est recalculée " +
      "avec les taux historiques. Une commission déjà payée ne peut pas " +
      "être recalculée.",
  })
  @ApiParam({
    name: "id",
    description: "Identifiant de la transaction à modifier",
    type: String,
  })
  @ApiResponse({
    status: 200,
    description: "Transaction modifiée avec succès.",
  })
  @ApiResponse({
    status: 400,
    description: "Données invalides ou commission déjà payée.",
  })
  @ApiResponse({
    status: 403,
    description: "Modification réservée à ADMIN et MANAGER.",
  })
  @ApiResponse({
    status: 404,
    description: "Transaction introuvable.",
  })
  update(
    @Param("id") id: string,
    @Body() dto: UpdateTransactionDto,
    @CurrentUser() user: any,
  ) {
    return this.transactionsService.update(id, dto, user);
  }

  /**
   * DELETE /transactions/:id
   * Suppression d'une transaction.
   */
  @Delete(":id")
  @Roles(Role.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Supprimer une transaction",
    description:
      "Supprime une transaction. Cette opération est réservée à ADMIN.",
  })
  @ApiParam({
    name: "id",
    description: "Identifiant de la transaction à supprimer",
    type: String,
  })
  @ApiResponse({
    status: 200,
    description: "Transaction supprimée avec succès.",
  })
  @ApiResponse({
    status: 403,
    description: "Seul ADMIN peut supprimer une transaction.",
  })
  @ApiResponse({
    status: 404,
    description: "Transaction introuvable.",
  })
  remove(
    @Param("id") id: string,
    @CurrentUser() user: any,
  ) {
    return this.transactionsService.remove(id, user);
  }

  // ════════════════════════════════════════════════════════════════════
  // ÉTAPES DE TRANSACTION
  // ════════════════════════════════════════════════════════════════════

  /**
   * GET /transactions/:id/steps
   * Liste les étapes d'une transaction.
   */
  @Get(":id/steps")
  @Roles(Role.ADMIN, Role.MANAGER, Role.AGENT)
  @ApiOperation({ summary: "Lister les étapes d'une transaction" })
  @ApiParam({ name: "id", description: "Identifiant de la transaction" })
  @ApiResponse({ status: 200, description: "Liste des étapes" })
  listSteps(
    @Param("id") id: string,
    @Query() filter: TransactionStepFilterDto,
    @CurrentUser() user: any,
  ) {
    return this.stepService.findAll({ ...filter, transactionId: id }, user);
  }

  /**
   * POST /transactions/:id/steps
   * Créer une étape pour une transaction.
   */
  @Post(":id/steps")
  @Roles(Role.ADMIN, Role.MANAGER, Role.AGENT)
  @ApiOperation({ summary: "Créer une étape de transaction" })
  @ApiParam({ name: "id", description: "Identifiant de la transaction" })
  @ApiResponse({ status: 201, description: "Étape créée" })
  createStep(
    @Param("id") id: string,
    @Body() dto: CreateTransactionStepDto,
    @CurrentUser() user: any,
  ) {
    return this.stepService.create({ ...dto, transactionId: id }, user);
  }

  /**
   * GET /transactions/steps/:id
   * Détail d'une étape.
   */
  @Get("steps/:id")
  @Roles(Role.ADMIN, Role.MANAGER, Role.AGENT)
  @ApiOperation({ summary: "Récupérer une étape" })
  @ApiParam({ name: "id", description: "Identifiant de l'étape" })
  @ApiResponse({ status: 200, description: "Étape trouvée" })
  getStep(
    @Param("id") id: string,
    @CurrentUser() user: any,
  ) {
    return this.stepService.findOne(id, user);
  }

  /**
   * PUT /transactions/steps/:id
   * Modifier une étape.
   */
  @Put("steps/:id")
  @Roles(Role.ADMIN, Role.MANAGER, Role.AGENT)
  @ApiOperation({ summary: "Modifier une étape de transaction" })
  @ApiParam({ name: "id", description: "Identifiant de l'étape" })
  @ApiResponse({ status: 200, description: "Étape modifiée" })
  updateStep(
    @Param("id") id: string,
    @Body() dto: UpdateTransactionStepDto,
    @CurrentUser() user: any,
  ) {
    return this.stepService.update(id, dto, user);
  }

  /**
   * DELETE /transactions/steps/:id
   * Supprimer une étape (ADMIN/MANAGER).
   */
  @Delete("steps/:id")
  @Roles(Role.ADMIN, Role.MANAGER)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Supprimer une étape de transaction" })
  @ApiParam({ name: "id", description: "Identifiant de l'étape" })
  @ApiResponse({ status: 200, description: "Étape supprimée" })
  deleteStep(
    @Param("id") id: string,
    @CurrentUser() user: any,
  ) {
    return this.stepService.remove(id, user);
  }

  // ════════════════════════════════════════════════════════════════════
  // PAIEMENTS DE TRANSACTION
  // ════════════════════════════════════════════════════════════════════

  /**
   * GET /transactions/:id/payments
   * Liste les paiements d'une transaction.
   */
  @Get(":id/payments")
  @Roles(Role.ADMIN, Role.MANAGER, Role.AGENT)
  @ApiOperation({ summary: "Lister les paiements d'une transaction" })
  @ApiParam({ name: "id", description: "Identifiant de la transaction" })
  @ApiResponse({ status: 200, description: "Liste des paiements" })
  listPayments(
    @Param("id") id: string,
    @Query() filter: TransactionPaymentFilterDto,
    @CurrentUser() user: any,
  ) {
    return this.paymentService.findAll({ ...filter, transactionId: id }, user);
  }

  /**
   * POST /transactions/:id/payments
   * Créer un paiement pour une étape.
   */
  @Post(":id/payments")
  @Roles(Role.ADMIN, Role.MANAGER, Role.AGENT)
  @ApiOperation({ summary: "Créer un paiement de transaction" })
  @ApiParam({ name: "id", description: "Identifiant de la transaction" })
  @ApiResponse({ status: 201, description: "Paiement créé" })
  createPayment(
    @Param("id") id: string,
    @Body() dto: CreateTransactionPaymentDto,
    @CurrentUser() user: any,
  ) {
    return this.paymentService.create(dto, user);
  }

  /**
   * PUT /transactions/payments/:id
   * Modifier un paiement.
   */
  @Put("payments/:id")
  @Roles(Role.ADMIN, Role.MANAGER, Role.AGENT)
  @ApiOperation({ summary: "Modifier un paiement de transaction" })
  @ApiParam({ name: "id", description: "Identifiant du paiement" })
  @ApiResponse({ status: 200, description: "Paiement modifié" })
  updatePayment(
    @Param("id") id: string,
    @Body() dto: UpdateTransactionPaymentDto,
    @CurrentUser() user: any,
  ) {
    return this.paymentService.update(id, dto, user);
  }

  /**
   * DELETE /transactions/payments/:id
   * Supprimer un paiement (ADMIN/MANAGER).
   */
  @Delete("payments/:id")
  @Roles(Role.ADMIN, Role.MANAGER)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Supprimer un paiement de transaction" })
  @ApiParam({ name: "id", description: "Identifiant du paiement" })
  @ApiResponse({ status: 200, description: "Paiement supprimé" })
  deletePayment(
    @Param("id") id: string,
    @CurrentUser() user: any,
  ) {
    return this.paymentService.remove(id, user);
  }

  // ════════════════════════════════════════════════════════════════════
  // DOCUMENTS DE TRANSACTION
  // ════════════════════════════════════════════════════════════════════

  /**
   * GET /transactions/:id/documents
   * Liste les documents d'une transaction.
   */
  @Get(":id/documents")
  @Roles(Role.ADMIN, Role.MANAGER, Role.AGENT)
  @ApiOperation({ summary: "Lister les documents d'une transaction" })
  @ApiParam({ name: "id", description: "Identifiant de la transaction" })
  @ApiResponse({ status: 200, description: "Liste des documents" })
  listDocuments(
    @Param("id") id: string,
    @CurrentUser() user: any,
  ) {
    return this.documentService.findAllByTransaction(id, user);
  }

  /**
   * POST /transactions/:id/documents
   * Uploader un document pour une transaction.
   */
  @Post(":id/documents")
  @Roles(Role.ADMIN, Role.MANAGER, Role.AGENT)
  @ApiConsumes("multipart/form-data")
  @ApiOperation({ summary: "Uploader un document de transaction" })
  @ApiParam({ name: "id", description: "Identifiant de la transaction" })
  @ApiBody({
    schema: {
      type: "object",
      properties: {
        file: { type: "string", format: "binary" },
        title: { type: "string" },
        description: { type: "string" },
        stepId: { type: "string" },
        category: { type: "string" },
      },
    },
  })
  @ApiResponse({ status: 201, description: "Document uploadé" })
  uploadDocument(
    @Param("id") id: string,
    @Body() dto: UploadTransactionDocumentDto,
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: any,
  ) {
    return this.documentService.upload({ ...dto, transactionId: id }, file, user);
  }

  /**
   * DELETE /transactions/documents/:id
   * Supprimer un document (ADMIN/MANAGER).
   */
  @Delete("documents/:id")
  @Roles(Role.ADMIN, Role.MANAGER)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Supprimer un document de transaction" })
  @ApiParam({ name: "id", description: "Identifiant du document" })
  @ApiResponse({ status: 200, description: "Document supprimé" })
  deleteDocument(
    @Param("id") id: string,
    @CurrentUser() user: any,
  ) {
    return this.documentService.remove(id, user);
  }

  /**
   * GET /transactions/documents/:id/download
   * Télécharger un document de transaction.
   */
  @Get("documents/:id/download")
  @Roles(Role.ADMIN, Role.MANAGER, Role.AGENT)
  @ApiOperation({ summary: "Télécharger un document de transaction" })
  @ApiParam({ name: "id", description: "Identifiant du document" })
  @ApiResponse({ status: 200, description: "Fichier du document" })
  async downloadDocument(
    @Param("id") id: string,
    @CurrentUser() user: any,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { stream, filename, contentType } = await this.documentService.download(id, user);

    const safeName = filename.replace(/["\r\n]/g, "");
    res.set({
      "Content-Type": contentType,
      "Content-Disposition": `attachment; filename="${encodeURIComponent(safeName)}"; filename*=UTF-8''${encodeURIComponent(safeName)}`,
    });

    return new StreamableFile(stream);
  }
}
