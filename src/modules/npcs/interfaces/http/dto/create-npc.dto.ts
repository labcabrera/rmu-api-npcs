import { ApiProperty, ApiPropertyOptional, ApiSchema } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { CreateNpcCommand } from '../../../application/cqrs/commands/create-npc.command.js';
import type { NpcCreationProps, NpcUpdateProps } from '../../../domain/aggregates/npc-props.js';
import { MAX_FRIGHT_LEVEL, MIN_FRIGHT_LEVEL, Npc } from '../../../domain/aggregates/npc.aggregate.js';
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
import type { AccessType } from '../../../../shared/domain/entities/access-type.js';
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
  NpcStatsDto,
  NpcTalentDto,
} from './npc-stat-block.dto.js';

/** The ids of core: letters, digits, dashes and underscores (UUIDs and the old slugs). */
export const REALM_ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

@ApiSchema({
  description:
    'The data of a new NPC. Only the name, category, level, size, hits, armor type, defensive bonus and initiative are required.',
})
export class CreateNpcDto {
  @ApiPropertyOptional({
    description:
      'Identifier of the realm the NPC belongs to, from the Core API. Absent or null creates a global NPC, which only an administrator may do',
    type: String,
    nullable: true,
    example: 'ad49b7af-7a26-44f9-b004-11afe0fba79a',
  })
  @ValidateIf((dto: CreateNpcDto) => dto.realmId != null)
  @IsString()
  // An id of core: it goes in the URL of the realm check, so no slashes or dots.
  @Matches(REALM_ID_PATTERN, { message: 'realmId must be an id: letters, digits, - and _' })
  realmId: string | null | undefined;

  @ApiPropertyOptional({
    description:
      'public: part of the shared catalog of creatures, which only administrators create and change; private: an NPC of its realm',
    enum: ['public', 'private'],
    default: 'private',
  })
  @IsOptional()
  @IsIn(['public', 'private'])
  accessType: AccessType | undefined;

  @ApiProperty({ description: 'Name of the NPC', example: 'Bear, black' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ description: 'Category of creature', enum: NPC_CATEGORIES, example: 'animal' })
  @IsIn(NPC_CATEGORIES)
  category: NpcCategory;

  @ApiPropertyOptional({ description: 'Type within the category, as free text', type: String, nullable: true, example: 'carnivore' })
  @IsOptional()
  @IsString()
  type: string | null;

  @ApiPropertyOptional({ description: 'Group within the type, as free text', type: String, nullable: true, example: 'bear' })
  @IsOptional()
  @IsString()
  group: string | null;

  @ApiProperty({ description: 'Level', example: 3 })
  @IsInt()
  @Min(0)
  level: number;

  @ApiPropertyOptional({ description: 'Level spread code of the creature', enum: LEVEL_SPREADS, nullable: true })
  @IsOptional()
  @IsIn(LEVEL_SPREADS)
  levelSpread: LevelSpread | null;

  @ApiPropertyOptional({ description: 'Outlook: the usual attitude of the creature', enum: OUTLOOK_TYPES, nullable: true })
  @IsOptional()
  @IsIn(OUTLOOK_TYPES)
  outlookType: NpcOutlookType | null;

  @ApiPropertyOptional({
    description: 'Fright level of the creature: the base of the fear check it causes',
    type: Number,
    nullable: true,
    minimum: MIN_FRIGHT_LEVEL,
    maximum: MAX_FRIGHT_LEVEL,
    example: 10,
  })
  @IsOptional()
  @IsInt()
  @Min(MIN_FRIGHT_LEVEL)
  @Max(MAX_FRIGHT_LEVEL)
  frightLevel: number | null;

  @ApiPropertyOptional({
    description: 'Archetype: what the creature is trained for, as a profession is for a character',
    enum: ARCHETYPES,
    nullable: true,
  })
  @IsOptional()
  @IsIn(ARCHETYPES)
  archetype: NpcArchetype | null;

  @ApiPropertyOptional({ description: 'Modes of movement', type: [NpcMovementDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => NpcMovementDto)
  movement: NpcMovementDto[] | undefined;

  @ApiPropertyOptional({ description: 'Endurance: rounds of exertion before fatigue checks', type: Number, nullable: true })
  @IsOptional()
  @IsInt()
  @Min(0)
  endurance: number | null;

  @ApiProperty({ description: 'Size category', enum: CREATURE_SIZES, example: 'medium' })
  @IsIn(CREATURE_SIZES)
  size: CreatureSize;

  @ApiPropertyOptional({ description: 'Size used for criticals, when it differs from the size', enum: CREATURE_SIZES, nullable: true })
  @IsOptional()
  @IsIn(CREATURE_SIZES)
  criticalSize: CreatureSize | null;

  @ApiPropertyOptional({ description: 'How criticals affect the creature', type: NpcCriticalCodesDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => NpcCriticalCodesDto)
  criticalCodes: NpcCriticalCodesDto | undefined;

  @ApiProperty({ description: 'Hits the creature can take', example: 80 })
  @IsInt()
  @Min(1)
  hp: number;

  @ApiPropertyOptional({ description: 'Hit total at which the creature dies', type: Number, nullable: true, example: 110 })
  @IsOptional()
  @IsInt()
  @Min(1)
  deathHits: number | null;

  @ApiProperty({ description: 'Armor type', example: 3 })
  @IsInt()
  @Min(1)
  at: number;

  @ApiProperty({ description: 'Defensive bonus, without the shield', example: 10 })
  @IsNumber()
  db: number;

  @ApiPropertyOptional({ description: 'Ranks and bonus of the Running skill', type: NpcRunningDto, nullable: true })
  @IsOptional()
  @ValidateNested()
  @Type(() => NpcRunningDto)
  running: NpcRunningDto | null;

  @ApiPropertyOptional({ description: 'Shield of the creature and its skill with it', type: NpcShieldDto, nullable: true })
  @IsOptional()
  @ValidateNested()
  @Type(() => NpcShieldDto)
  shield: NpcShieldDto | null;

  @ApiProperty({ description: 'Initiative bonus', example: 2 })
  @IsNumber()
  initiative: number;

  @ApiPropertyOptional({ description: 'Attacks of the stat block', type: [NpcAttackDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => NpcAttackDto)
  attacks: NpcAttackDto[] | undefined;

  @ApiPropertyOptional({ description: 'Power points', type: Number, nullable: true })
  @IsOptional()
  @IsInt()
  @Min(0)
  powerPoints: number | null;

  @ApiPropertyOptional({ description: 'Bonuses to the resistance rolls', type: NpcResistancesDto, nullable: true })
  @IsOptional()
  @ValidateNested()
  @Type(() => NpcResistancesDto)
  resistances: NpcResistancesDto | null;

  @ApiPropertyOptional({ description: 'Skills, each with its total bonus', type: [NpcSkillDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => NpcSkillDto)
  skills: NpcSkillDto[] | undefined;

  @ApiPropertyOptional({
    description: 'How the creature is met: its group, their number and the biomes it lives in',
    type: NpcEncounterDto,
    nullable: true,
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => NpcEncounterDto)
  encounter: NpcEncounterDto | null;

  @ApiPropertyOptional({ description: 'Stats of the creature', type: NpcStatsDto, nullable: true })
  @IsOptional()
  @ValidateNested()
  @Type(() => NpcStatsDto)
  stats: NpcStatsDto | null;

  @ApiPropertyOptional({ description: 'Free-text details of the stat block', type: NpcDetailsDto, nullable: true })
  @IsOptional()
  @ValidateNested()
  @Type(() => NpcDetailsDto)
  details: NpcDetailsDto | null;

  @ApiPropertyOptional({
    description: 'Talents and flaws of the creature. They are informational, except the senses, which get a trait identifier',
    type: [NpcTalentDto],
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => NpcTalentDto)
  talents: NpcTalentDto[] | undefined;

  @ApiPropertyOptional({ description: 'Items the NPC carries', type: [NpcItemDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => NpcItemDto)
  items: NpcItemDto[] | undefined;

  @ApiPropertyOptional({ description: 'Description, as free text', type: String, nullable: true })
  @IsOptional()
  @IsString()
  description: string | null;

  @ApiPropertyOptional({ description: 'Address of the image of the NPC', type: String, nullable: true })
  @IsOptional()
  @IsString()
  imageUrl: string | null;

  static toCommand(dto: CreateNpcDto, userId: string, roles: string[]): CreateNpcCommand {
    const defaults: Omit<
      NpcCreationProps,
      'owner' | 'realmId' | 'source' | 'name' | 'category' | 'level' | 'size' | 'hp' | 'at' | 'db' | 'initiative'
    > = {
      accessType: 'private',
      type: null,
      group: null,
      levelSpread: null,
      outlookType: null,
      frightLevel: null,
      archetype: null,
      movement: [],
      endurance: null,
      criticalSize: null,
      criticalCodes: Npc.emptyCriticalCodes(),
      deathHits: null,
      running: null,
      shield: null,
      attacks: [],
      powerPoints: null,
      resistances: null,
      skills: [],
      encounter: null,
      stats: null,
      details: null,
      talents: [],
      items: [],
      description: null,
      imageUrl: null,
    };
    const props: Omit<NpcCreationProps, 'owner'> = {
      ...defaults,
      ...(toNpcProps(dto) as Omit<NpcCreationProps, 'owner' | 'source' | 'realmId'>),
      realmId: dto.realmId ?? null,
      source: null,
    };
    return new CreateNpcCommand(props, userId, roles);
  }
}

/**
 * The domain values of the fields a DTO sends. Absent fields are left out; null clears a nullable field and is ignored
 * on a required one (name, size, hits…) and on the lists, so the PATCH keeps the stored value.
 */
export function toNpcProps(dto: Partial<CreateNpcDto>): NpcUpdateProps {
  const props: NpcUpdateProps = {};
  const set = <K extends keyof NpcUpdateProps>(key: K, value: NpcUpdateProps[K] | undefined) => {
    if (value !== undefined) props[key] = value;
  };
  const nullable = <T, R>(value: T | null | undefined, map: (v: T) => R): R | null | undefined =>
    value === undefined ? undefined : value === null ? null : map(value);
  const required = <T, R>(value: T | null | undefined, map: (v: T) => R): R | undefined =>
    value === undefined || value === null ? undefined : map(value);
  const same = <T>(v: T) => v;

  set('accessType', required(dto.accessType, same));
  set('name', required(dto.name, same));
  set('category', required(dto.category, same));
  set('type', nullable(dto.type, same));
  set('group', nullable(dto.group, same));
  set('level', required(dto.level, same));
  set('levelSpread', nullable(dto.levelSpread, same));
  set('outlookType', nullable(dto.outlookType, same));
  set('frightLevel', nullable(dto.frightLevel, same));
  set('archetype', nullable(dto.archetype, same));
  set(
    'movement',
    required(dto.movement, list => list.map(m => NpcMovementDto.toEntity(m))),
  );
  set('endurance', nullable(dto.endurance, same));
  set('size', required(dto.size, same));
  set('criticalSize', nullable(dto.criticalSize, same));
  set(
    'criticalCodes',
    required(dto.criticalCodes, c => NpcCriticalCodesDto.toEntity(c)),
  );
  set('hp', required(dto.hp, same));
  set('deathHits', nullable(dto.deathHits, same));
  set('at', required(dto.at, same));
  set('db', required(dto.db, same));
  set(
    'running',
    nullable(dto.running, r => ({ ranks: r.ranks, bonus: r.bonus })),
  );
  set(
    'shield',
    nullable(dto.shield, s => NpcShieldDto.toEntity(s)),
  );
  set('initiative', required(dto.initiative, same));
  set(
    'attacks',
    required(dto.attacks, list => list.map(a => NpcAttackDto.toEntity(a))),
  );
  set('powerPoints', nullable(dto.powerPoints, same));
  set(
    'resistances',
    nullable(dto.resistances, r => ({ ...r })),
  );
  set(
    'skills',
    required(dto.skills, list => list.map(s => NpcSkillDto.toEntity(s))),
  );
  set(
    'encounter',
    nullable(dto.encounter, e => NpcEncounterDto.toEntity(e)),
  );
  set(
    'stats',
    nullable(dto.stats, s => ({ ...s })),
  );
  set(
    'details',
    nullable(dto.details, d => NpcDetailsDto.toEntity(d)),
  );
  set(
    'talents',
    required(dto.talents, list => list.map(t => NpcTalentDto.toEntity(t))),
  );
  set(
    'items',
    required(dto.items, list => list.map(i => NpcItemDto.toEntity(i))),
  );
  set('description', nullable(dto.description, same));
  set('imageUrl', nullable(dto.imageUrl, same));
  return props;
}
