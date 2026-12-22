import { Module } from "@nestjs/common";
import { NotificationService } from "./notification.service";
import { NotificationResolver } from "./notification.resolver";
import { PrismaModuleShared } from "../../prisma/shared/prisma.shared.module";
import { PaginationModule } from "../../common/pagination.module";
import { UserModule } from "../../common/user.module";

@Module({
  imports: [PrismaModuleShared, PaginationModule, UserModule],
  providers: [NotificationService, NotificationResolver],
})
export class NotificationModule {}
