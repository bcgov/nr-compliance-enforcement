import { Resolver, Query, Args, Mutation } from "@nestjs/graphql";
import { TaskService } from "./task.service";
import { JwtRoleGuard } from "../../auth/jwtrole.guard";
import { Logger, UseGuards, NotFoundException } from "@nestjs/common";
import { GraphQLError } from "graphql";
import { coreRoles } from "../../enum/role.enum";
import { Roles } from "../../auth/decorators/roles.decorator";
import { validateActivityAccess } from "../../shared/app_user_activity_xref/utils/validate-activity-access";
import { CreateUpdateTaskInput } from "../../investigation/task/dto/task";

@UseGuards(JwtRoleGuard)
@Resolver("Task")
export class TaskResolver {
  constructor(private readonly taskService: TaskService) {}
  private readonly logger = new Logger(TaskResolver.name);

  @Query("tasks")
  @Roles(coreRoles)
  async findAll(@Args("investigationId") investigationGuid: string) {
    return await this.taskService.findMany(investigationGuid);
  }

  @Query("task")
  @Roles(coreRoles)
  async findOne(@Args("taskId") taskGuid: string) {
    try {
      return await this.taskService.findOne(taskGuid);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw new GraphQLError(error.message, { extensions: { code: "NOT_FOUND" } });
      }
      this.logger.error(error);
      throw new GraphQLError("Error fetching task", { extensions: { code: "INTERNAL_SERVER_ERROR" } });
    }
  }

  @Mutation("createTask")
  @Roles(coreRoles)
  async create(@Args("input") taskInput: CreateUpdateTaskInput) {
    validateActivityAccess(taskInput.investigationIdentifier);
    return await this.taskService.create(taskInput);
  }

  @Mutation("removeTask")
  @Roles(coreRoles)
  async remove(@Args("taskId") taskIdentifier: string) {
    const task = await this.taskService.findOne(taskIdentifier);
    validateActivityAccess(task.investigationIdentifier);
    return await this.taskService.remove(taskIdentifier);
  }

  @Mutation("updateTask")
  @Roles(coreRoles)
  async update(@Args("input") taskInput: CreateUpdateTaskInput) {
    const task = await this.taskService.findOne(taskInput.taskIdentifier);
    validateActivityAccess(task.investigationIdentifier);
    return await this.taskService.update(taskInput);
  }

  @Mutation("updateTaskTimestamp")
  @Roles(coreRoles)
  async updateTimestamp(@Args("taskId") taskIdentifier: string) {
    const task = await this.taskService.findOne(taskIdentifier);
    validateActivityAccess(task.investigationIdentifier);
    try {
      await this.taskService.updateTaskTimestamp(taskIdentifier);
      return await this.taskService.findOne(taskIdentifier);
    } catch (error) {
      this.logger.error("Update task timestamp error:", error);
      throw new GraphQLError("Error updating task timestamp", {
        extensions: { code: "INTERNAL_SERVER_ERROR" },
      });
    }
  }
}
