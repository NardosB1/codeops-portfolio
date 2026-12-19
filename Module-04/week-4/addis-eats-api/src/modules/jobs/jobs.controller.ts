import { Controller, Get, Param } from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiNotFoundResponse,
  ApiOperation,
  ApiTags,
} from "@nestjs/swagger";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { AuthenticatedUser } from "../../common/interfaces/auth.types";
import { JobsService } from "./jobs.service";

@ApiTags("jobs")
@ApiBearerAuth()
@Controller("jobs")
export class JobsController {
  constructor(private readonly jobsService: JobsService) {}

  @Get(":jobId")
  @ApiOperation({
    summary: "Get status and result for an owned background job",
  })
  @ApiNotFoundResponse({ description: "Job not found" })
  findById(
    @Param("jobId") jobId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.jobsService.findById(jobId, user);
  }
}
