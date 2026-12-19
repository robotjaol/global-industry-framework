import {
  Entity,
  EntityType,
  OriginType,
  RelationType,
  Relationship,
  SectorId,
  VerificationStatus,
} from '../types/ecosystem';

/**
 * Compact tuple spec for verified real-world Indonesian PT entities and global counterparts.
 * Tuple fields:
 *  0: id (unique snake_case slug)
 *  1: legal name (e.g. "PT Elnusa Tbk")
 *  2: shortName (compact canvas/table label)
 *  3: type (EntityType)
 *  4: origin (OriginType)
 *  5: country
 *  6: hq city
 *  7: sector (SectorId)
 *  8: tier (0 | 1 | 2 | 3)
 *  9: valueUsdB (approx annual revenue, AUM, or project scale in USD billions)
 * 10: ticker (IDX/global ticker or '')
 * 11: roleTag (explicit ecosystem role e.g. 'Operating Subsidiary', 'Main EPC Contractor', 'Oilfield Services')
 * 12: primaryParentId (anchor entity ID for primary real-world link)
 * 13: primaryRelType (RelationType from parent -> entity OR supply/contract direction)
 * 14: primaryValUsdB (approx contract/stake/flow scale in USD billions)
 * 15: primaryLabel (concise edge label e.g. '51% stake' or 'EPC services')
 * 16: verification ('primary' | 'reported')
 * 17: sourceNote (traceable filing / registry / corporate disclosure reference)
 */
export type CompactEntityTuple = readonly [
  id: string,
  name: string,
  shortName: string,
  type: EntityType,
  origin: OriginType,
  country: string,
  hq: string,
  sector: SectorId,
  tier: 0 | 1 | 2 | 3,
  valueUsdB: number,
  ticker: string,
  roleTag: string,
  primaryParentId: string,
  primaryRelType: RelationType,
  primaryValUsdB: number,
  primaryLabel: string,
  verification: VerificationStatus,
  sourceNote: string,
];

/**
 * Cross-entity relationship tuple capturing 3rd-party suppliers, lenders, subcontractors,
 * JV partners, auditors, logistics, and inter-conglomerate transactions.
 */
export type CompactEdgeTuple = readonly [
  source: string,
  target: string,
  type: RelationType,
  valueUsdB: number,
  label: string,
  verification: VerificationStatus,
  citation: string,
];

function formatScaleLabel(valueUsdB: number, roleTag: string): string {
  const num =
    valueUsdB >= 100
      ? `$${valueUsdB.toFixed(0)}B`
      : valueUsdB >= 10
        ? `$${valueUsdB.toFixed(1)}B`
        : valueUsdB >= 1
          ? `$${valueUsdB.toFixed(2)}B`
          : `$${Math.round(valueUsdB * 1000)}M`;
  return `${num} ${roleTag.toLowerCase().includes('fund') || roleTag.toLowerCase().includes('bank') ? 'scale' : 'est.'}`;
}

export function buildExpandedEntities(tuples: readonly CompactEntityTuple[]): Entity[] {
  return tuples.map((t) => {
    const [
      id,
      name,
      shortName,
      type,
      origin,
      country,
      hq,
      sector,
      tier,
      valueUsdB,
      ticker,
      roleTag,
      _parent,
      _relType,
      _relVal,
      relLabel,
      verification,
      sourceNote,
    ] = t;

    const legalScope = origin === 'soe'
      ? 'state-owned / SOE-affiliated entity'
      : origin === 'foreign'
        ? `${country}-headquartered multinational / investor`
        : 'Indonesian corporate / legal entity';

    const tickerClause = ticker ? ` Listed under ticker ${ticker}.` : '';
    return {
      id,
      name,
      shortName,
      type,
      origin,
      country,
      hq,
      sector,
      ticker: ticker || undefined,
      valueUsdB,
      valueLabel: formatScaleLabel(valueUsdB, roleTag),
      scaleNote: `${roleTag} · ${hq}, ${country}`,
      summary: `${name} operates in Indonesia’s ${sector} ecosystem as a ${roleTag.toLowerCase()} (${legalScope}).${tickerClause} Primary tracked link: ${relLabel}.`,
      tier,
      roleTag,
      keyFacts: [
        `Role classification: ${roleTag} within Indonesia’s industrial value chain.`,
        `Traceability: ${verification === 'primary' ? 'Primary corporate filing / IDX disclosure / annual report' : 'Reported supply-chain, contractor, or industry attribution'}.`,
      ],
      sourceNote,
    };
  });
}

export function buildExpandedEdges(
  entityTuples: readonly CompactEntityTuple[],
  crossEdges: readonly CompactEdgeTuple[],
): Relationship[] {
  const nameById = new Map<string, string>();
  for (const t of entityTuples) {
    nameById.set(t[0], t[1]);
  }

  const primaryEdges: Relationship[] = entityTuples.map((t, idx) => {
    const [
      id,
      name,
      _short,
      _type,
      _origin,
      _country,
      _hq,
      _sector,
      _tier,
      _valueUsdB,
      _ticker,
      roleTag,
      parentId,
      relType,
      relValUsdB,
      relLabel,
      verification,
      sourceNote,
    ] = t;

    // Direction: supply/contract flows from contractor/supplier toward principal; ownership/subsidiary/capital flows from parent toward entity.
    const reverseFlow = relType === 'supply' || relType === 'contract';
    const source = reverseFlow ? id : parentId;
    const target = reverseFlow ? parentId : id;
    const stakeMatch = relLabel.match(/(\d+(?:\.\d+)?)%/);

    return {
      id: `exp_p_${idx}_${id}`,
      source,
      target,
      type: relType,
      valueUsdB: Math.max(0.02, relValUsdB),
      label: relLabel,
      stakePct: stakeMatch ? Number(stakeMatch[1]) : undefined,
      description: `${name} (${roleTag}) connected via ${relType} relationship (${relLabel}).`,
      timeframe: '2024–2026',
      verification,
      citation: sourceNote,
      countInHeadline: false,
    };
  });

  const secondaryEdges: Relationship[] = crossEdges.map((e, idx) => {
    const [source, target, type, valueUsdB, label, verification, citation] = e;
    const stakeMatch = label.match(/(\d+(?:\.\d+)?)%/);
    const srcName = nameById.get(source) ?? source;
    const tgtName = nameById.get(target) ?? target;
    return {
      id: `exp_x_${idx}_${source}_${target}`,
      source,
      target,
      type,
      valueUsdB: Math.max(0.02, valueUsdB),
      label,
      stakePct: stakeMatch ? Number(stakeMatch[1]) : undefined,
      description: `Cross-network ${type} link connecting ${srcName} and ${tgtName} (${label}).`,
      timeframe: '2024–2026',
      verification,
      citation,
      countInHeadline: false,
    };
  });

  return [...primaryEdges, ...secondaryEdges];
}
