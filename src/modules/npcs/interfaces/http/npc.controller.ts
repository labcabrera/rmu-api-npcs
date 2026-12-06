import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { ApiNoContentResponse, ApiOkResponse, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../shared/infrastructure/security/jwt-auth.guard.js';
import { ApiErrors } from '../../../shared/interfaces/http/api-errors.decorator.js';
import type { AuthenticatedUser } from '../../../shared/interfaces/http/authenticated-request.js';
import { ApiCreated } from '../../../shared/interfaces/http/created-location.js';
import { CurrentUser } from '../../../shared/interfaces/http/current-user.decorator.js';
import { CatalogPagedQueryDto } from '../../../shared/interfaces/http/dto/paged-rsql-query.js';
import { Page } from '../../../shared/application/pagination/page.js';
import { CreateNpcCommand } from '../../application/cqrs/commands/create-npc.command.js';
import { DeleteNpcCommand } from '../../application/cqrs/commands/delete-npc.command.js';
import { UpdateNpcCommand } from '../../application/cqrs/commands/update-npc.command.js';
import { GetNpcQuery } from '../../application/cqrs/queries/get-npc.query.js';
import { GetNpcsQuery } from '../../application/cqrs/queries/get-npcs.query.js';
import type { NpcView } from '../../application/cqrs/npc-view.js';
import { CreateNpcDto } from './dto/create-npc.dto.js';
import { NpcDto, NpcPageDto } from './dto/npc.dto.js';
import { UpdateNpcDto } from './dto/update-npc.dto.js';

const NPC_ID = { name: 'id', description: 'Identifier of the NPC', example: '6a1f0e8e-3b7c-4d2a-9f41-5c8e2b7d1a90' };

@UseGuards(JwtAuthGuard)
@Controller('v1/npcs')
@ApiTags('NPCs')
export class NpcController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Get(':id')
  @ApiOperation({
    operationId: 'findNpcById',
    summary: 'Get an NPC',
    description: 'Returns an NPC with its whole stat block and what the caller may do with it. The caller must read its realm.',
  })
  @ApiParam(NPC_ID)
  @ApiOkResponse({ type: NpcDto, description: 'The NPC, with the access of the caller' })
  @ApiErrors({
    404: 'NPC not found',
    403: 'The caller does not read the realm of the NPC',
    502: 'Core did not answer the realm access',
    504: 'Core did not answer the realm access in time',
  })
  async findById(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    const view = await this.queryBus.execute<GetNpcQuery, NpcView>(new GetNpcQuery(id, user.id, user.roles));
    return NpcDto.fromView(view);
  }

  @Get('')
  @ApiOperation({
    operationId: 'findNpcs',
    summary: 'Search NPCs',
    description:
      'Returns a page of the NPCs the caller reads: the global ones and those of the realms it reads, or all of them for an administrator. An RSQL expression narrows the search.',
  })
  @ApiOkResponse({ type: NpcPageDto, description: 'A page of NPCs, each with the access of the caller' })
  @ApiErrors({
    400: 'Invalid RSQL query, page or size',
    502: 'Core did not answer the realm access',
    504: 'Core did not answer the realm access in time',
  })
  // Up to 1000: the catalog of generic creatures is loaded whole.
  async find(@Query() dto: CatalogPagedQueryDto, @CurrentUser() user: AuthenticatedUser) {
    const page = await this.queryBus.execute<GetNpcsQuery, Page<NpcView>>(new GetNpcsQuery(dto.q, dto.page, dto.size, user.id, user.roles));
    const mapped = page.content.map(view => NpcDto.fromView(view));
    return new Page<NpcDto>(mapped, page.pagination.page, page.pagination.size, page.pagination.totalElements);
  }

  @Post('')
  @ApiOperation({
    operationId: 'createNpc',
    summary: 'Create an NPC',
    description:
      'Creates an NPC in a realm the caller writes in. Only an administrator creates a public NPC or one without a realm. The fields left out take their defaults.',
  })
  @ApiCreated(NpcDto, 'The NPC created, with the access of the caller')
  @ApiErrors({
    400: 'Bad request, invalid data, unknown realm or a realm the caller does not read (`realm-not-readable`)',
    403: 'Without rmu-user or rmu-admin, a public NPC or one without a realm without rmu-admin, or a realm read only (`realm-not-writable`)',
    502: 'Core did not answer the realm check',
    504: 'Core did not answer the realm check in time',
  })
  async create(@Body() dto: CreateNpcDto, @CurrentUser() user: AuthenticatedUser) {
    const view = await this.commandBus.execute<CreateNpcCommand, NpcView>(CreateNpcDto.toCommand(dto, user.id, user.roles));
    return NpcDto.fromView(view);
  }

  @Patch(':id')
  @ApiOperation({
    operationId: 'updateNpc',
    summary: 'Update an NPC',
    description:
      'Changes the fields sent and keeps the rest. A list or a block that is sent replaces the stored one whole. A request that changes nothing writes nothing.',
  })
  @ApiParam(NPC_ID)
  @ApiOkResponse({ type: NpcDto, description: 'The NPC after the change, with the access of the caller' })
  @ApiErrors({
    404: 'NPC not found',
    400: 'Bad request, invalid data',
    403: 'Without write on the realm of the NPC, or a public or global NPC without rmu-admin',
    409: 'The NPC changed since the version sent',
    502: 'Core did not answer the realm access',
    504: 'Core did not answer the realm access in time',
  })
  async update(@Param('id') id: string, @Body() dto: UpdateNpcDto, @CurrentUser() user: AuthenticatedUser) {
    const view = await this.commandBus.execute<UpdateNpcCommand, NpcView>(UpdateNpcDto.toCommand(id, dto, user.id, user.roles));
    return NpcDto.fromView(view);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({
    operationId: 'deleteNpc',
    summary: 'Delete an NPC',
    description: 'Deletes an NPC. The caller must write in its realm, and only an administrator deletes a public or global NPC.',
  })
  @ApiParam(NPC_ID)
  @ApiNoContentResponse({ description: 'The NPC was deleted' })
  @ApiErrors({
    404: 'NPC not found',
    403: 'Without write on the realm of the NPC, or a public or global NPC without rmu-admin',
    502: 'Core did not answer the realm access',
    504: 'Core did not answer the realm access in time',
  })
  async delete(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    await this.commandBus.execute(new DeleteNpcCommand(id, user.id, user.roles));
  }
}
