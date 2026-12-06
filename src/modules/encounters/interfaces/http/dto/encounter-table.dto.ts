import { ApiProperty, type ApiPropertyOptions, ApiPropertyOptional, ApiSchema } from '@nestjs/swagger';
import {
  ENCOUNTER_CONDITIONS,
  ENCOUNTER_ENTRY_TYPES,
  ENCOUNTER_ROLL_TYPES,
  ENCOUNTER_TABLE_KINDS,
  MODIFIER_SIDES,
  type EncounterCodes,
  type EncounterCondition,
  type EncounterEntryType,
  type EncounterRollType,
  type EncounterTableKind,
  type ModifierSide,
} from '../../../domain/value-objects/encounter-table.vo.js';

// Read models of the imported tables (spec 061). The handlers return the domain objects as they are: these classes
// only document them.

@ApiSchema({
  description:
    'What a row of an encounter table gives: a creature, a race, an event, a text, a special situation or another table to roll on.',
})
export class EncounterEntryDto {
  @ApiProperty({
    description: 'Kind of result: redirect sends to another table; special is the special situation of an unmodified 66',
    enum: ENCOUNTER_ENTRY_TYPES,
    example: 'npc',
  })
  type: EncounterEntryType;

  @ApiPropertyOptional({
    description: 'For npc: identifiers of the NPC, or of the variants of a family, the first being the default',
    type: [String],
  })
  npcIds?: string[];

  @ApiPropertyOptional({ description: 'For npc, race, event and text: the name to show' })
  label?: string;

  @ApiPropertyOptional({
    description: 'For redirect: the table to roll on next; null is the biome table of the region',
    type: String,
    nullable: true,
  })
  tableId?: string | null;

  @ApiPropertyOptional({ description: 'For redirect: bonus to the next roll', example: 100 })
  bonus?: number;

  @ApiPropertyOptional({ description: 'For race: identifier of the race in the Core API', type: String, nullable: true })
  raceId?: string | null;

  @ApiPropertyOptional({ description: 'For event: key of its text', example: 'blizzard' })
  key?: string;
}

@ApiSchema({ description: 'A row of an encounter table: the range of the roll and what it gives.' })
export class EncounterRowDto {
  @ApiProperty({ description: 'Lowest roll of the row; null on the row of the unmodified 66', type: Number, nullable: true })
  min: number | null;

  @ApiProperty({ description: 'Highest roll of the row; null on the row of the unmodified 66', type: Number, nullable: true })
  max: number | null;

  @ApiProperty({ description: 'The row of an unmodified roll of 66' })
  um66: boolean;

  @ApiProperty({ description: 'What the row needs around: water or land', enum: ENCOUNTER_CONDITIONS, nullable: true })
  condition: EncounterCondition | null;

  @ApiProperty({ description: 'What the row gives', type: EncounterEntryDto })
  entry: EncounterEntryDto;
}

@ApiSchema({ description: 'The range of the d100 that picks a subtable.' })
export class EncounterSubtableRangeDto {
  @ApiProperty({ description: 'Lowest d100 that picks the subtable', example: 1 })
  min: number;

  @ApiProperty({ description: 'Highest d100 that picks the subtable', example: 100 })
  max: number;
}

@ApiSchema({ description: 'A subtable of an encounter table, with its rows.' })
export class EncounterSubtableDto extends EncounterSubtableRangeDto {
  @ApiProperty({ description: 'Rows of the subtable', type: [EncounterRowDto] })
  rows: EncounterRowDto[];
}

@ApiSchema({ description: 'The book page an encounter table comes from.' })
class EncounterTableSourceDto {
  @ApiProperty({ description: 'Identifier of the book', example: 'creature-law-1' })
  book: string;

  @ApiProperty({ description: 'Page of the book', type: Number, nullable: true })
  page: number | null;
}

class EncounterTableBaseDto {
  @ApiProperty({ description: 'Identifier of the table', example: 'prairie' })
  id: string;

  @ApiProperty({ description: 'Code of its biome or location; null for the universal tables', type: String, nullable: true, example: 'P' })
  biome: string | null;

  @ApiProperty({ description: 'Kind of table: of a biome, of a location, or universal', enum: ENCOUNTER_TABLE_KINDS })
  kind: EncounterTableKind;

  @ApiProperty({
    description: 'open: an open-ended d100 against rows from 1 to 300; straight: a d100 against rows from 1 to 100, never modified',
    enum: ENCOUNTER_ROLL_TYPES,
  })
  roll: EncounterRollType;
}

@ApiSchema({ description: 'An encounter table without its rows.' })
export class EncounterTableSummaryDto extends EncounterTableBaseDto {
  @ApiProperty({
    description: 'Ranges of the d100 that picks each subtable; a single one from 1 to 100 when the table is not split',
    type: [EncounterSubtableRangeDto],
  })
  subtables: EncounterSubtableRangeDto[];
}

@ApiSchema({ description: 'An encounter table with the rows of its subtables.' })
export class EncounterTableDto extends EncounterTableBaseDto {
  @ApiProperty({
    description: 'Subtables, picked by a d100; a single one from 1 to 100 when the table is not split',
    type: [EncounterSubtableDto],
  })
  subtables: EncounterSubtableDto[];

  @ApiProperty({ description: 'Book page the table comes from', type: EncounterTableSourceDto, nullable: true })
  source: EncounterTableSourceDto | null;
}

@ApiSchema({ description: 'A modifier of the encounter check.' })
export class EncounterModifierDto {
  @ApiProperty({ description: 'Key of the modifier', example: 'party-5-10' })
  key: string;

  @ApiProperty({ description: 'Roll it applies to', enum: MODIFIER_SIDES })
  side: ModifierSide;

  @ApiProperty({
    description: 'Group of the modifier: only one of a group can be chosen. Null when it has none',
    type: String,
    nullable: true,
    example: 'party-size',
  })
  group: string | null;

  @ApiProperty({ description: 'Value added to the roll; null when the game master enters it', type: Number, nullable: true, example: -20 })
  value: number | null;
}

/** The codes of a differential for one population. */
const codes = (population: string): ApiPropertyOptions => ({
  type: [String],
  nullable: true,
  description: `Result with a ${population} population: the code of the encounter with the inhabitants and the one with creatures, null for none`,
  example: ['b', 's'],
});

@ApiSchema({ description: 'The result of an encounter check for a range of its differential, by population.' })
export class EncounterDifferentialDto {
  @ApiProperty({ description: 'Lowest differential of the row', example: 91 })
  min: number;

  @ApiProperty({ description: 'Highest differential of the row; null on the last one', type: Number, nullable: true, example: 100 })
  max: number | null;

  @ApiProperty(codes('dense'))
  dense: EncounterCodes;

  @ApiProperty(codes('moderate'))
  moderate: EncounterCodes;

  @ApiProperty(codes('light'))
  light: EncounterCodes;

  @ApiProperty(codes('uninhabited'))
  uninhabited: EncounterCodes;

  @ApiProperty(codes('waste'))
  waste: EncounterCodes;
}

@ApiSchema({ description: 'A special situation and the tables it applies to.' })
export class EncounterSpecialDto {
  @ApiProperty({ description: 'Key of the special situation', example: 'wild' })
  key: string;

  @ApiProperty({ description: 'Tables it applies to', type: [String], example: ['prairie', 'savanna'] })
  tableIds: string[];
}

@ApiSchema({ description: 'What the encounter check is resolved with.' })
export class EncounterSettingsDto {
  @ApiProperty({ description: 'Identifier of the settings', example: 'creature-law-1' })
  id: string;

  @ApiProperty({ description: 'Modifiers of the avoidance and activity rolls', type: [EncounterModifierDto] })
  modifiers: EncounterModifierDto[];

  @ApiProperty({ description: 'Results of the check by differential and population', type: [EncounterDifferentialDto] })
  differentials: EncounterDifferentialDto[];

  @ApiProperty({ description: 'Special situations of an unmodified 66, by table', type: [EncounterSpecialDto] })
  specials: EncounterSpecialDto[];
}
