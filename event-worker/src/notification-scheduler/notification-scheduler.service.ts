import { Injectable, Logger, OnModuleInit } from "@nestjs/common";
import { CronExpression } from "@nestjs/schedule";
import { CronJob } from "cron";
import { GraphQLClient } from "graphql-request";

const GENERATE_NOTIFICATIONS_MUTATION = `
  mutation GenerateNotifications {
    generateNotifications
  }
`;

const DELETE_NOTIFICATIONS_MUTATION = `
  mutation DeleteNotifications {
    deleteNotifications
  }
`;

@Injectable()
export class NotificationScheduler implements OnModuleInit {
  private cronJob: CronJob;
  private deleteCronJob: CronJob;
  private readonly logger = new Logger(NotificationScheduler.name);
  private readonly graphqlClient: GraphQLClient;

  constructor() {
    this.graphqlClient = new GraphQLClient(`${process.env.CASE_MANAGEMENT_API_URL}`, {
      headers: {
        "x-api-key": process.env.CASE_API_KEY || "",
      },
    });
  }

  onModuleInit() {
    this.cronJob = new CronJob(CronExpression.EVERY_MINUTE, async () => {
      try {
        const data: any = await this.graphqlClient.request({
          document: GENERATE_NOTIFICATIONS_MUTATION,
          signal: AbortSignal.timeout(30_000),
        });
        if (data?.generateNotifications > 0) {
          this.logger.debug(`Generated ${data.generateNotifications} notifications`);
        }
      } catch (error) {
        this.logger.error(`Error generating notifications: ${error.message}`, error.stack);
      }
    });

    this.deleteCronJob = new CronJob(CronExpression.EVERY_DAY_AT_MIDNIGHT, async () => {
      try {
        const data: any = await this.graphqlClient.request({
          document: DELETE_NOTIFICATIONS_MUTATION,
          signal: AbortSignal.timeout(30_000),
        });
        if (data?.deleteNotifications > 0) {
          this.logger.debug(`Deleted ${data.deleteNotifications} notifications`);
        }
      } catch (error) {
        this.logger.error(`Error deleting notifications: ${error.message}`, error.stack);
      }
    });

    this.cronJob.start();
    this.deleteCronJob.start();
  }
}
