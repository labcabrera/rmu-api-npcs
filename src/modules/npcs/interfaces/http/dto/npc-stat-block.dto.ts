import { ApiProperty, ApiPropertyOptional, ApiSchema } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, IsBoolean, IsIn, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Max, Min, ValidateNested } from 'class-validator';
import type { NpcItem } from '../../../domain/aggregates/npc-props.js';
import type {
  NpcAttack,
  NpcCriticalCodes,
  NpcDetails,
  NpcEncounter,
  NpcMovement,
  NpcPoison,
  NpcResistances,
  NpcRunning,
  NpcShield,
  NpcSkill,
  NpcSource,
  NpcStats,
  NpcTalent,
} from '../../../domain/value-objects/npc-stat-block.vo.js';
import {
  BIOME_CODES,
  CREATURE_SIZES,
  CRITICAL_IMMUNITIES,
  MOVEMENT_MODES,
  PACES,
  SHIELD_TYPE_DB,
  SHIELD_TYPES,
  TIERS,
  type Biome,
  type CriticalImmunity,
  type MovementMode,
  type Pace,
  type ShieldType,
  type Tier,
} from '../../../domain/value-objects/npc-types.vo.js';

// The blocks of the Combat Stat Block (spec 054). The global ValidationPipe strips unknown fields, so every field is
// declared; optional ones default to null in toEntity.

@ApiSchema({ description: 'One mode of movement of a creature, with its rate and its fastest pace.' })
export class NpcMovementDto implements NpcMovement {
  @ApiProperty({ description: 'Mode of movement', enum: MOVEMENT_MODES, example: 'walk-quadruped' })
  @IsIn(MOVEMENT_MODES)
  mode: MovementMode;

  @ApiPropertyOptional({
    description: 'Tier of the movement talent, for the modes that have one (wings, swimming…)',
    enum: TIERS,
    nullable: true,
  })
  @IsOptional()
  @IsIn(TIERS)
  tier: Tier | null;

  @ApiProperty({ description: 'Base movement rate, in feet per round', example: 49 })
  @IsNumber()
  @Min(0)
  baseRate: number;

  @ApiProperty({ description: 'Fastest pace the creature reaches in this mode', enum: PACES, example: 'dash' })
  @IsIn(PACES)
  maxPace: Pace;

  @ApiPropertyOptional({ description: 'Note, as free text', type: String, nullable: true })
  @IsOptional()
  @IsString()
  note: string | null;

  static toEntity(dto: NpcMovementDto): NpcMovement {
    return { mode: dto.mode, tier: dto.tier ?? null, baseRate: dto.baseRate, maxPace: dto.maxPace, note: dto.note ?? null };
  }
}

@ApiSchema({ description: 'How criticals affect a creature: reduced severity and immunities.' })
export class NpcCriticalCodesDto implements NpcCriticalCodes {
  @ApiProperty({ description: 'Every critical is one severity lower' })
  @IsBoolean()
  reduceSeverity: boolean;

  @ApiProperty({ description: 'It cannot be staggered, knocked back or knocked down' })
  @IsBoolean()
  noKnockdown: boolean;

  @ApiProperty({ description: 'It is immune to stun' })
  @IsBoolean()
  stunImmune: boolean;

  @ApiProperty({ description: 'It is immune to bleeding' })
  @IsBoolean()
  bleedImmune: boolean;

  @ApiProperty({ description: 'Kinds of attack that do half damage and no critical to it', enum: CRITICAL_IMMUNITIES, isArray: true })
  @IsArray()
  @IsIn(CRITICAL_IMMUNITIES, { each: true })
  immunities: CriticalImmunity[];

  static toEntity(dto: NpcCriticalCodesDto): NpcCriticalCodes {
    return {
      reduceSeverity: dto.reduceSeverity,
      noKnockdown: dto.noKnockdown,
      stunImmune: dto.stunImmune,
      bleedImmune: dto.bleedImmune,
      immunities: [...dto.immunities],
    };
  }
}

@ApiSchema({ description: 'The Running skill of a creature.' })
export class NpcRunningDto implements NpcRunning {
  @ApiProperty({ description: 'Ranks in Running', example: 6 })
  @IsInt()
  @Min(0)
  ranks: number;

  @ApiProperty({ description: 'Total bonus of Running', example: 44 })
  @IsNumber()
  bonus: number;
}

/** `(N20+8/+60)`: a normal shield of DB 20, 8 ranks of Shield and a Shield bonus of +60 (ADR 0010). */
@ApiSchema({ description: 'The shield of a creature and its Shield skill.' })
export class NpcShieldDto {
  @ApiProperty({ description: 'Type of shield', enum: SHIELD_TYPES, example: 'normal' })
  @IsIn(SHIELD_TYPES)
  type: ShieldType;

  @ApiPropertyOptional({
    description: 'Defensive bonus the shield adds. Left out, it is the one of its type',
    type: Number,
    nullable: true,
    example: 20,
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  db?: number | null;

  @ApiPropertyOptional({ description: 'Ranks in the Shield skill', type: Number, nullable: true, example: 8 })
  @IsOptional()
  @IsInt()
  @Min(0)
  ranks?: number | null;

  @ApiPropertyOptional({ description: 'Total bonus of the Shield skill', type: Number, nullable: true, example: 60 })
  @IsOptional()
  @IsNumber()
  bonus?: number | null;

  static toEntity(dto: NpcShieldDto): NpcShield {
    return {
      type: dto.type,
      db: dto.db ?? SHIELD_TYPE_DB[dto.type],
      ranks: dto.ranks ?? null,
      bonus: dto.bonus ?? null,
    };
  }
}

@ApiSchema({ description: 'The poison an attack delivers.' })
export class NpcPoisonDto implements NpcPoison {
  @ApiPropertyOptional({ description: 'Type of poison, when the stat block gives it', type: String, nullable: true, example: 'nerve' })
  @IsOptional()
  @IsString()
  type: string | null;

  @ApiPropertyOptional({ description: 'Modifier to the resistance roll against it', type: Number, nullable: true, example: -20 })
  @IsOptional()
  @IsNumber()
  rrModifier: number | null;
}

@ApiSchema({ description: 'One attack of a stat block: its offensive bonus, size and attack table, and what else it brings.' })
export class NpcAttackDto implements NpcAttack {
  @ApiProperty({ description: 'Offensive bonus', example: 23 })
  @IsNumber()
  ob: number;

  @ApiProperty({ description: 'Size class of the attack, from 1 to 13 (medium is 5)', example: 6 })
  @IsInt()
  @Min(1)
  @Max(CREATURE_SIZES.length)
  size: number;

  @ApiPropertyOptional({
    description: 'Identifier of its attack table in the Attack Tables API; null for an attack without a table of its own',
    type: String,
    nullable: true,
    example: 'bite',
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  attackTable: string | null;

  @ApiPropertyOptional({ description: 'Identifier of its fumble table', type: String, nullable: true, example: 'animals' })
  @IsOptional()
  @IsString()
  fumbleTable: string | null;

  @ApiPropertyOptional({ description: 'Type of the additional critical it causes', type: String, nullable: true, example: 'cold' })
  @IsOptional()
  @IsString()
  additionalCritical: string | null;

  @ApiPropertyOptional({
    description: 'single: the attack sets up the next one for the following round; double: the next one comes in the same round',
    enum: ['single', 'double'],
    nullable: true,
  })
  @IsOptional()
  @IsIn(['single', 'double'])
  sequence: 'single' | 'double' | null;

  @ApiPropertyOptional({ description: 'Number of creatures a cooperative attack needs', type: Number, nullable: true })
  @IsOptional()
  @IsInt()
  @Min(1)
  cooperation: number | null;

  @ApiPropertyOptional({ description: 'Number of attacks of the kata', type: Number, nullable: true })
  @IsOptional()
  @IsInt()
  @Min(1)
  kata: number | null;

  @ApiPropertyOptional({
    description: 'Position in the list, from 0, of the attack this one is an alternative to',
    type: Number,
    nullable: true,
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  alternativeTo: number | null;

  @ApiPropertyOptional({ description: 'Poison the attack delivers', type: NpcPoisonDto, nullable: true })
  @IsOptional()
  @ValidateNested()
  @Type(() => NpcPoisonDto)
  poison: NpcPoisonDto | null;

  @ApiPropertyOptional({ description: 'Hand of the attack, when the stat block gives it', enum: ['left'], nullable: true })
  @IsOptional()
  @IsIn(['left'])
  hand: 'left' | null;

  @ApiPropertyOptional({
    description: 'The attack in the short notation of the stat block, shown as it is',
    type: String,
    nullable: true,
    example: '23B(6)bi',
  })
  @IsOptional()
  @IsString()
  notation: string | null;

  static toEntity(dto: NpcAttackDto): NpcAttack {
    return {
      ob: dto.ob,
      size: dto.size,
      attackTable: dto.attackTable ?? null,
      fumbleTable: dto.fumbleTable ?? null,
      additionalCritical: dto.additionalCritical ?? null,
      sequence: dto.sequence ?? null,
      cooperation: dto.cooperation ?? null,
      kata: dto.kata ?? null,
      alternativeTo: dto.alternativeTo ?? null,
      poison: dto.poison ? { type: dto.poison.type ?? null, rrModifier: dto.poison.rrModifier ?? null } : null,
      hand: dto.hand ?? null,
      notation: dto.notation ?? null,
    };
  }
}

@ApiSchema({ description: 'A skill of a creature, with its total bonus.' })
export class NpcSkillDto implements NpcSkill {
  @ApiProperty({ description: 'Identifier of the skill in the Core API', example: 'perception' })
  @IsString()
  @IsNotEmpty()
  skillId: string;

  @ApiPropertyOptional({ description: 'Specialization of the skill', type: String, nullable: true, example: 'intimidation' })
  @IsOptional()
  @IsString()
  specialization: string | null;

  @ApiPropertyOptional({ description: 'Ranks in the skill, when they are known', type: Number, nullable: true })
  @IsOptional()
  @IsInt()
  @Min(0)
  ranks: number | null;

  @ApiProperty({ description: 'Total bonus of the skill', example: 40 })
  @IsNumber()
  bonus: number;

  @ApiPropertyOptional({ description: 'Note, as free text', type: String, nullable: true, example: '+5 smell' })
  @IsOptional()
  @IsString()
  note: string | null;

  static toEntity(dto: NpcSkillDto): NpcSkill {
    return {
      skillId: dto.skillId,
      specialization: dto.specialization ?? null,
      ranks: dto.ranks ?? null,
      bonus: dto.bonus,
      note: dto.note ?? null,
    };
  }
}

@ApiSchema({ description: 'Bonuses of a creature to its resistance rolls.' })
export class NpcResistancesDto implements NpcResistances {
  @ApiProperty({ description: 'Against Channeling' }) @IsNumber() channeling: number;
  @ApiProperty({ description: 'Against Essence' }) @IsNumber() essence: number;
  @ApiProperty({ description: 'Against Mentalism' }) @IsNumber() mentalism: number;
  @ApiProperty({ description: 'Against physical effects' }) @IsNumber() physical: number;
  @ApiProperty({ description: 'Against fear' }) @IsNumber() fear: number;
}

@ApiSchema({ description: 'Stats of a creature.' })
export class NpcStatsDto implements NpcStats {
  @ApiProperty({ description: 'Agility' }) @IsNumber() ag: number;
  @ApiProperty({ description: 'Constitution' }) @IsNumber() co: number;
  @ApiProperty({ description: 'Empathy' }) @IsNumber() em: number;
  @ApiProperty({ description: 'Intuition' }) @IsNumber() in: number;
  @ApiProperty({ description: 'Memory' }) @IsNumber() me: number;
  @ApiProperty({ description: 'Presence' }) @IsNumber() pr: number;
  @ApiProperty({ description: 'Quickness' }) @IsNumber() qu: number;
  @ApiProperty({ description: 'Reasoning' }) @IsNumber() re: number;
  @ApiProperty({ description: 'Self Discipline' }) @IsNumber() sd: number;
  @ApiProperty({ description: 'Strength' }) @IsNumber() st: number;
}

@ApiSchema({ description: 'How a creature is met: the group it forms, their number and where it lives.' })
export class NpcEncounterDto implements NpcEncounter {
  @ApiProperty({ description: 'Name of the group the creature is met in', example: 'Pack' })
  @IsString()
  @IsNotEmpty()
  group: string;

  @ApiPropertyOptional({ description: 'Dice that give how many are met', type: String, nullable: true, example: '2d5' })
  @IsOptional()
  @IsString()
  dice: string | null;

  @ApiProperty({
    description: 'Codes of the biomes and locations it lives in; a w after a code is a body of water in that biome',
    enum: BIOME_CODES,
    isArray: true,
  })
  @IsArray()
  @IsIn(BIOME_CODES, { each: true })
  biomes: Biome[];

  @ApiPropertyOptional({ description: 'Frequency: modifier to the difficulty of meeting one', type: Number, nullable: true, example: -10 })
  @IsOptional()
  @IsNumber()
  frequency: number | null;

  static toEntity(dto: NpcEncounterDto): NpcEncounter {
    return { group: dto.group, dice: dto.dice ?? null, biomes: [...dto.biomes], frequency: dto.frequency ?? null };
  }
}

@ApiSchema({ description: 'Free-text details of a stat block.' })
export class NpcDetailsDto implements NpcDetails {
  @ApiPropertyOptional({ description: 'Variants of the creature', type: String, nullable: true }) @IsOptional() @IsString() variants:
    string | null;
  @ApiPropertyOptional({ description: 'Height or length', type: String, nullable: true }) @IsOptional() @IsString() height: string | null;
  @ApiPropertyOptional({ description: 'What its armor is', type: String, nullable: true }) @IsOptional() @IsString() armorDescription:
    string | null;
  @ApiPropertyOptional({ description: 'Treasure it keeps', type: String, nullable: true }) @IsOptional() @IsString() treasure:
    string | null;
  @ApiPropertyOptional({ description: 'Realm of magic it uses', type: String, nullable: true }) @IsOptional() @IsString() magicRealm:
    string | null;
  @ApiPropertyOptional({ description: 'Anything else', type: String, nullable: true }) @IsOptional() @IsString() misc: string | null;

  static toEntity(dto: NpcDetailsDto): NpcDetails {
    return {
      variants: dto.variants ?? null,
      height: dto.height ?? null,
      armorDescription: dto.armorDescription ?? null,
      treasure: dto.treasure ?? null,
      magicRealm: dto.magicRealm ?? null,
      misc: dto.misc ?? null,
    };
  }
}

@ApiSchema({ description: 'A talent or flaw of a creature.' })
export class NpcTalentDto implements NpcTalent {
  @ApiProperty({ description: 'Name of the talent or flaw', example: 'Natural Weapon' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiPropertyOptional({ description: 'Tier of the talent', type: String, nullable: true }) @IsOptional() @IsString() tier: string | null;
  @ApiPropertyOptional({ description: 'Parameters of the talent, as free text', type: String, nullable: true })
  @IsOptional()
  @IsString()
  params: string | null;
  @ApiPropertyOptional({ description: 'Development points of the talent', type: Number, nullable: true }) @IsOptional() @IsNumber() dp:
    number | null;

  @ApiPropertyOptional({
    description:
      'Identifier of the talent in the catalog of the Core API, for a sense talent. It is derived from the name when the NPC is saved: a value sent is ignored',
    type: String,
    nullable: true,
    readOnly: true,
    example: 'nightvision',
  })
  @IsOptional()
  @IsString()
  traitId?: string | null;

  static toEntity(dto: NpcTalentDto): NpcTalent {
    return { name: dto.name, tier: dto.tier ?? null, params: dto.params ?? null, dp: dto.dp ?? null };
  }
}

@ApiSchema({ description: 'An item an NPC carries.' })
export class NpcItemDto implements NpcItem {
  @ApiProperty({ description: 'Name of the item', example: 'Torch' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiPropertyOptional({ description: 'Identifier of its item type in the Items API', type: String, nullable: true })
  @IsOptional()
  @IsString()
  itemTypeId: string | null;

  @ApiProperty({ description: 'How many', example: 1 })
  @IsInt()
  @Min(1)
  amount: number;

  static toEntity(dto: NpcItemDto): NpcItem {
    return { name: dto.name, itemTypeId: dto.itemTypeId ?? null, amount: dto.amount };
  }
}

/** Read only: set by the import of the book data, not by the API. */
@ApiSchema({ description: 'The book entry an imported NPC comes from. It is set by the import, never through the API.' })
export class NpcSourceDto implements NpcSource {
  @ApiProperty({ description: 'Identifier of the book', example: 'creature-law-1' })
  book: string;

  @ApiProperty({ description: 'Key of the creature in the book data', example: 'black-bear' })
  key: string;

  @ApiPropertyOptional({ description: 'Page of the book', type: Number, nullable: true })
  page: number | null;
}
