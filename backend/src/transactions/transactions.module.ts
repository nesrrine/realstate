import { Module } from "@nestjs/common";
import { TransactionsService } from "./transactions.service";
import { TransactionsController } from "./transactions.controller";
import { TransactionStepService } from "./transaction-step.service";
import { TransactionPaymentService } from "./transaction-payment.service";
import { TransactionDocumentService } from "./transaction-document.service";
import { CommissionsModule } from "../commissions/commissions.module";
import { NotificationsModule } from "../notifications/notifications.module";
import { StorageModule } from "../storage/storage.module";

@Module({
  imports: [CommissionsModule, NotificationsModule, StorageModule],
  controllers: [TransactionsController],
  providers: [
    TransactionsService,
    TransactionStepService,
    TransactionPaymentService,
    TransactionDocumentService,
  ],
  exports: [
    TransactionsService,
    TransactionStepService,
    TransactionPaymentService,
    TransactionDocumentService,
  ],
})
export class TransactionsModule {}
