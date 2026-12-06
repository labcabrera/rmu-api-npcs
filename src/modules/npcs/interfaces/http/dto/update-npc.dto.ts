import { ApiPropertyOptional, OmitType, PartialType, ApiSchema } from '@nestjs/swagger';
import { IsInt, IsOptional, Min } from 'class-validator';
import { UpdateNpcCommand } from '../../../application/cqrs/commands/update-npc.command.js';
import { CreateNpcDto, toNpcProps } from './create-npc.dto.js';

/**
 * A partial change: absent fields keep their stored value. The blocks and the lists (attacks, skills, movement…)
 * replace the stored ones whole, validated as in the creation (spec 054: no subresources for skills or attacks).
 */
@ApiSchema({
  description:
    'The fields of an NPC to change. The ones left out keep their value, and a list or a block replaces the stored one whole. The realm of an NPC cannot be changed.',
})
export class UpdateNpcDto extends PartialType(OmitType(CreateNpcDto, ['realmId'] as const)) {
  @ApiPropertyOptional({ description: 'Version the client read. When the stored one differs the answer is 409', example: 3 })
  @IsInt()
  @Min(0)
  @IsOptional()
  version?: number;

  static toCommand(npcId: string, dto: UpdateNpcDto, userId: string, roles: string[]): UpdateNpcCommand {
    return new UpdateNpcCommand(npcId, toNpcProps(dto), userId, roles, dto.version);
  }
}
