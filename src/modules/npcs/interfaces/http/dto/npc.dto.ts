import { ApiProperty, ApiPropertyOptional, ApiSchema } from '@nestjs/swagger';
import type { AccessType } from '../../../../shared/domain/entities/access-type.js';
import { PaginationDto } from '../../../../shared/interfaces/http/dto/page.dto.js';
import type { NpcItem } from '../../../domain/aggregates/npc-props.js';
import type { NpcView } from '../../../application/cqrs/npc-view.js';
import type { NpcAccess } from '../../../domain/services/npc-access.js';
import type {
  NpcAttack,
  NpcCriticalCodes,
  NpcDetails,
  NpcEncounter,
  NpcMovement,
  NpcResistances,
  NpcRunning,
  NpcShield,
  NpcSkill,
  NpcSource,
  NpcStats,
  NpcTalent,
} from '../../../domain/value-objects/npc-stat-block.vo.js';
import {
  ARCHETYPES,
  CREATURE_SIZES,
  LEVEL_SPREADS,
  NPC_CATEGORIES,
  OUTLOOK_TYPES,
  type CreatureSize,
  type LevelSpread,
  type NpcArchetype,
  type NpcCategory,
  type NpcOutlookType,
} from '../../../domain/value-objects/npc-types.vo.js';
import {
  NpcAttackDto,
  NpcCriticalCodesDto,
  NpcDetailsDto,
  NpcEncounterDto,
  NpcItemDto,
  NpcMovementDto,
  NpcResistancesDto,
  NpcRunningDto,
  NpcShieldDto,
  NpcSkillDto,
  NpcSourceDto,
  NpcStatsDto,
  NpcTalentDto,
} from './npc-stat-block.dto.js';

@ApiSchema({ description: 'An NPC or creature: its stat block, the realm it belongs to and what the caller may do with it.' })
export class NpcDto {
  @ApiProperty({ description: 'Identifier of the NPC', example: '6a1f0e8e-3b7c-4d2a-9f41-5c8e2b7d1a90' }) id: string;
  @ApiProperty({
    description: 'Version for concurrent changes: it grows with each change, and a PATCH may send back the one it read',
    example: 0,
  })
  version: number;
  @ApiProperty({
    description: 'Identifier of the realm the NPC belongs to. Null for a global NPC, which everyone reads and only administrators manage',
    type: String,
    nullable: true,
  })
  realmId: string | null;
  @ApiProperty({
    description:
      'public: part of the shared catalog of creatures, which only administrators create and change; private: an NPC of its realm',
    enum: ['public', 'private'],
  })
  accessType: AccessType;
  @ApiProperty({ description: 'Name of the NPC' }) name: string;
  @ApiProperty({ description: 'Category of creature', enum: NPC_CATEGORIES }) category: NpcCategory;
  @ApiPropertyOptional({ description: 'Type within the category, as free text', type: String, nullable: true }) type: string | null;
  @ApiPropertyOptional({ description: 'Group within the type, as free text', type: String, nullable: true }) group: string | null;
  @ApiProperty({ description: 'Level' }) level: number;
  @ApiPropertyOptional({ description: 'Level spread code of the creature', enum: LEVEL_SPREADS, nullable: true })
  levelSpread: LevelSpread | null;
  @ApiPropertyOptional({ description: 'Outlook: the usual attitude of the creature', enum: OUTLOOK_TYPES, nullable: true })
  outlookType: NpcOutlookType | null;
  @ApiPropertyOptional({
    description: 'Fright level of the creature: the base of the fear check it causes',
    type: Number,
    nullable: true,
    minimum: 0,
    maximum: 30,
  })
  frightLevel: number | null;
  @ApiPropertyOptional({
    description: 'Archetype: what the creature is trained for, as a profession is for a character',
    enum: ARCHETYPES,
    nullable: true,
  })
  archetype: NpcArchetype | null;
  @ApiProperty({ description: 'Modes of movement', type: [NpcMovementDto] }) movement: NpcMovement[];
  @ApiPropertyOptional({ description: 'Endurance: rounds of exertion before fatigue checks', type: Number, nullable: true }) endurance:
    number | null;
  @ApiProperty({ description: 'Size category', enum: CREATURE_SIZES }) size: CreatureSize;
  @ApiPropertyOptional({ description: 'Size used for criticals, when it differs from the size', enum: CREATURE_SIZES, nullable: true })
  criticalSize: CreatureSize | null;
  @ApiProperty({ description: 'How criticals affect the creature', type: NpcCriticalCodesDto }) criticalCodes: NpcCriticalCodes;
  @ApiProperty({ description: 'Hits the creature can take' }) hp: number;
  @ApiPropertyOptional({ description: 'Hit total at which the creature dies', type: Number, nullable: true }) deathHits: number | null;
  @ApiProperty({ description: 'Armor type' }) at: number;
  @ApiProperty({ description: 'Defensive bonus, without the shield' }) db: number;
  @ApiPropertyOptional({ description: 'Ranks and bonus of the Running skill', type: NpcRunningDto, nullable: true })
  running: NpcRunning | null;
  @ApiPropertyOptional({ description: 'Shield of the creature and its skill with it', type: NpcShieldDto, nullable: true })
  shield: NpcShield | null;
  @ApiProperty({ description: 'Initiative bonus' }) initiative: number;
  @ApiProperty({ description: 'Attacks of the stat block', type: [NpcAttackDto] }) attacks: NpcAttack[];
  @ApiPropertyOptional({ description: 'Power points', type: Number, nullable: true }) powerPoints: number | null;
  @ApiPropertyOptional({ description: 'Bonuses to the resistance rolls', type: NpcResistancesDto, nullable: true })
  resistances: NpcResistances | null;
  @ApiProperty({ description: 'Skills, each with its total bonus', type: [NpcSkillDto] }) skills: NpcSkill[];
  @ApiPropertyOptional({
    description: 'How the creature is met: its group, their number and the biomes it lives in',
    type: NpcEncounterDto,
    nullable: true,
  })
  encounter: NpcEncounter | null;
  @ApiPropertyOptional({ description: 'Stats of the creature', type: NpcStatsDto, nullable: true }) stats: NpcStats | null;
  @ApiPropertyOptional({ description: 'Free-text details of the stat block', type: NpcDetailsDto, nullable: true })
  details: NpcDetails | null;
  @ApiProperty({
    description: 'Talents and flaws of the creature. They are informational, except the senses, which carry a trait identifier',
    type: [NpcTalentDto],
  })
  talents: NpcTalent[];
  @ApiProperty({ description: 'Items the NPC carries', type: [NpcItemDto] }) items: NpcItem[];
  @ApiPropertyOptional({
    description: 'Where the data comes from, for an NPC imported from a book; null for the rest',
    type: NpcSourceDto,
    nullable: true,
  })
  source: NpcSource | null;
  @ApiPropertyOptional({ description: 'Description, as free text', type: String, nullable: true }) description: string | null;
  @ApiPropertyOptional({ description: 'Address of the image of the NPC', type: String, nullable: true }) imageUrl: string | null;
  @ApiProperty({ description: 'Identifier of the user who created it. It gives no permission: the realm decides' }) owner: string;
  @ApiProperty({ description: 'When it was created' }) createdAt: Date;
  @ApiPropertyOptional({ description: 'When it was last changed; null if never', type: Date, nullable: true }) updatedAt: Date | null;
  @ApiProperty({
    description:
      'What the caller may do with the NPC, from its level on the realm: read only reads it, write also changes and deletes it, manage is an administrator',
    enum: ['read', 'write', 'manage'],
  })
  access: NpcAccess;

  static fromView({ npc, access }: NpcView): NpcDto {
    return Object.assign(new NpcDto(), npc.getProps(), { version: npc.version, access });
  }
}

@ApiSchema({ description: 'A page of NPCs.' })
export class NpcPageDto {
  @ApiProperty({ description: 'NPCs of the page', type: [NpcDto] })
  content!: NpcDto[];

  @ApiProperty({ description: 'Position of the page in the collection', type: PaginationDto })
  pagination!: PaginationDto;
}
