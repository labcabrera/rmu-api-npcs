import { ApiProperty, ApiPropertyOptional, ApiSchema } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsBoolean, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, ValidateNested } from 'class-validator';
import type {
  EncounterCheckResult,
  EncounterNextStep,
  EncounterPathStep,
  ResolveEncounterRequest,
} from '../../../domain/services/resolve-encounter.js';
import {
  ENCOUNTER_CONDITIONS,
  ENCOUNTER_ROLL_TYPES,
  POPULATIONS,
  type EncounterCondition,
  type EncounterRollType,
  type Population,
} from '../../../domain/value-objects/encounter-table.vo.js';
import { EncounterEntryDto } from './encounter-table.dto.js';

/** Rolls of one resolution: subtables and creatures of a few chained tables. */
const MAX_ROLLS = 20;

@ApiSchema({ description: 'A modifier chosen for a roll of the encounter check.' })
export class EncounterModifierChoiceDto {
  @ApiProperty({ description: 'Key of a modifier of the encounter settings', example: 'party-5-10' })
  @IsString()
  @IsNotEmpty()
  key: string;

  @ApiPropertyOptional({
    description: 'Value of a modifier the game master enters, which needs it; ignored by the others',
    type: Number,
    nullable: true,
    example: 15,
  })
  @IsOptional()
  @IsInt()
  value?: number | null;
}

@ApiSchema({ description: 'One of the two rolls of the encounter check, with its modifiers.' })
export class EncounterSideRollDto {
  @ApiProperty({ description: 'Total of the open-ended d100', example: 32 })
  @IsInt()
  roll: number;

  @ApiPropertyOptional({ description: 'Modifiers that apply to the roll', type: [EncounterModifierChoiceDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => EncounterModifierChoiceDto)
  modifiers?: EncounterModifierChoiceDto[];
}

@ApiSchema({ description: 'The encounter check: the population of the area and the avoidance and activity rolls.' })
export class EncounterCheckRequestDto {
  @ApiProperty({ description: 'How populated the area is', enum: POPULATIONS, example: 'light' })
  @IsIn(POPULATIONS)
  population: Population;

  @ApiProperty({ description: 'Avoidance roll, made by a player', type: EncounterSideRollDto })
  @ValidateNested()
  @Type(() => EncounterSideRollDto)
  avoidance: EncounterSideRollDto;

  @ApiProperty({ description: 'Activity roll, made by the game master', type: EncounterSideRollDto })
  @ValidateNested()
  @Type(() => EncounterSideRollDto)
  activity: EncounterSideRollDto;
}

@ApiSchema({ description: 'The rolls of an encounter made so far.' })
export class ResolveEncounterDto {
  @ApiPropertyOptional({
    description: 'The encounter check. Left out, the resolution goes straight to the table',
    type: EncounterCheckRequestDto,
    nullable: true,
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => EncounterCheckRequestDto)
  check?: EncounterCheckRequestDto | null;

  @ApiProperty({ description: 'Identifier of the table to roll on first', example: 'prairie' })
  @IsString()
  @IsNotEmpty()
  tableId: string;

  @ApiPropertyOptional({
    description: 'Biome or location table of the region, for the rows that send to it. It defaults to tableId when that is a biome table',
    type: String,
    nullable: true,
    example: 'prairie',
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  regionTableId?: string | null;

  @ApiPropertyOptional({
    description: 'False when there is no water around: a row that needs water is then unmet',
    type: Boolean,
    nullable: true,
  })
  @IsOptional()
  @IsBoolean()
  water?: boolean | null;

  @ApiPropertyOptional({
    description: 'False when there is no land around: a row that needs land is then unmet',
    type: Boolean,
    nullable: true,
  })
  @IsOptional()
  @IsBoolean()
  land?: boolean | null;

  @ApiPropertyOptional({
    description: 'Bonus of the game master to the open creature rolls, kept when a row sends to another table',
    type: Number,
    nullable: true,
    example: 0,
  })
  @IsOptional()
  @IsInt()
  creatureModifier?: number | null;

  @ApiPropertyOptional({
    description: 'The d100 that picked each subtable and the creature rolls, in the order they were made; at most 20',
    type: [Number],
    example: [62, 58],
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(MAX_ROLLS)
  @IsInt({ each: true })
  rolls?: number[];

  @ApiPropertyOptional({
    description: 'The unmodified die of each of those rolls, to tell an unmodified 66',
    type: [Number],
    example: [62, 58],
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(MAX_ROLLS)
  @IsInt({ each: true })
  unmodified?: number[];

  static toRequest(dto: ResolveEncounterDto): ResolveEncounterRequest {
    return { ...dto };
  }
}

@ApiSchema({ description: 'The result of the encounter check.' })
export class EncounterCheckResultDto implements EncounterCheckResult {
  @ApiProperty({ description: 'Avoidance roll with its modifiers', example: 12 })
  avoidance: number;

  @ApiProperty({ description: 'Activity roll with its modifiers', example: 107 })
  activity: number;

  @ApiProperty({ description: 'Activity minus avoidance', example: 95 })
  differential: number;

  @ApiProperty({ description: 'There is an encounter: the differential is 1 or more' })
  encounter: boolean;

  @ApiProperty({ description: 'Code of the encounter with the inhabitants; null for none', type: String, nullable: true, example: 'b' })
  social: string | null;

  @ApiProperty({ description: 'Code of the encounter with creatures; null for none', type: String, nullable: true, example: 's' })
  creature: string | null;
}

@ApiSchema({ description: 'A range of a roll.' })
class EncounterRangeDto {
  @ApiProperty({ description: 'Lowest value of the range', type: Number, nullable: true })
  min: number | null;

  @ApiProperty({ description: 'Highest value of the range', type: Number, nullable: true })
  max: number | null;
}

@ApiSchema({ description: 'A table walked in the resolution, with the roll used on it.' })
export class EncounterPathStepDto implements EncounterPathStep {
  @ApiProperty({ description: 'Identifier of the table', example: 'prairie' })
  tableId: string;

  @ApiProperty({ description: 'Range of the subtable used', type: EncounterRangeDto })
  subtable: { min: number; max: number };

  @ApiProperty({ description: 'The d100 that picked the subtable; null when the table is not split', type: Number, nullable: true })
  subtableRoll: number | null;

  @ApiProperty({ description: 'The creature roll sent', example: 58 })
  roll: number;

  @ApiProperty({ description: 'The roll plus creatureModifier and the bonus of the row that sent here, on open tables only', example: 58 })
  adjustedRoll: number;

  @ApiProperty({ description: 'Range of the row the roll gave; null values on the row of the unmodified 66', type: EncounterRangeDto })
  row: { min: number | null; max: number | null };

  @ApiProperty({
    description: 'The roll was below (low) or above (high) the table and took its first or last row',
    enum: ['low', 'high'],
    nullable: true,
  })
  clamped: 'low' | 'high' | null;
}

@ApiSchema({ description: 'The roll still missing to resolve the encounter.' })
export class EncounterNextStepDto implements EncounterNextStep {
  @ApiProperty({ description: 'subtable: the d100 that picks a subtable; creature: the roll on the table', enum: ['subtable', 'creature'] })
  step: 'subtable' | 'creature';

  @ApiProperty({ description: 'Identifier of the table to roll on', example: 'universal-monsters' })
  tableId: string;

  @ApiProperty({ description: 'How to roll: open-ended or straight', enum: ENCOUNTER_ROLL_TYPES })
  roll: EncounterRollType;

  @ApiProperty({ description: 'Bonus of the row that sent here, added with creatureModifier to an open roll', example: 100 })
  bonus: number;
}

@ApiSchema({ description: 'A special situation suggested for a table.' })
class EncounterSpecialKeyDto {
  @ApiProperty({ description: 'Key of the special situation', example: 'wild' })
  key: string;
}

@ApiSchema({ description: 'What the encounter gives.' })
export class EncounterResultDto {
  @ApiProperty({ description: 'The row the rolls gave', type: EncounterEntryDto })
  entry: EncounterEntryDto;

  @ApiProperty({ description: 'The roll was an unmodified 66: a special situation' })
  um66: boolean;

  @ApiProperty({ description: 'Special situation suggested for the table, if it has one', type: EncounterSpecialKeyDto, nullable: true })
  special: { key: string } | null;

  @ApiProperty({
    description: 'The row needs water or land and the request says there is none',
    enum: ENCOUNTER_CONDITIONS,
    nullable: true,
  })
  conditionUnmet: EncounterCondition | null;
}

@ApiSchema({ description: 'What the rolls sent give: the check, the tables walked, and the result or the roll still missing.' })
export class ResolveEncounterResponseDto {
  @ApiProperty({ description: 'Result of the check; null when none was sent', type: EncounterCheckResultDto, nullable: true })
  check: EncounterCheckResultDto | null;

  @ApiProperty({ description: 'Tables walked, with the roll used on each', type: [EncounterPathStepDto] })
  path: EncounterPathStepDto[];

  @ApiProperty({
    description: 'The roll still missing; null when there is a result or no encounter',
    type: EncounterNextStepDto,
    nullable: true,
  })
  next: EncounterNextStepDto | null;

  @ApiProperty({
    description: 'What the encounter gives; null while a roll is missing or when there is no encounter',
    type: EncounterResultDto,
    nullable: true,
  })
  result: EncounterResultDto | null;
}
