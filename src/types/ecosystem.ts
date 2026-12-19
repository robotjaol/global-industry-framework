export type EntityType =
  | 'company'     // National conglomerates & listed corporations
  | 'soe'         // State-Owned Enterprises (BUMN)
  | 'foreign'     // Foreign / international multinationals
  | 'fund'        // Sovereign funds, banks & asset managers
  | 'contractor'  // EPC contractors, smelters & suppliers
  | 'project'     // Flagship JVs, industrial parks & mega-projects
  | 'family'      // Controlling families & founders
  | 'gov';        // Ministries, regulators & state bodies

export type RelationType =
  | 'ownership'   // Equity stake / shareholder
  | 'subsidiary'  // Parent-subsidiary control
  | 'supply'      // Supply chain / offtake / procurement
  | 'contract'    // EPC / infrastructure / service contract
  | 'capital'     // Financing / loan / dividend / FDI flow
  | 'partner'     // Strategic joint venture / consortium
  | 'control';    // Family, board, or regulatory oversight

export type SectorId =
  | 'banking'
  | 'mining'
  | 'energy'
  | 'auto'
  | 'consumer'
  | 'telecom'
  | 'infra'
  | 'state';

export type OriginType = 'national' | 'soe' | 'foreign';

export type VerificationStatus = 'primary' | 'reported';

export type LayoutMode = 'network' | 'orbit' | 'clusters' | 'flow' | 'holdings';

export type ViewMode = 'map' | 'index' | 'sectors' | 'about';

export type LabelMode = 'off' | 'key' | 'all';

export interface Entity {
  id: string;
  name: string;
  shortName?: string;
  type: EntityType;
  origin: OriginType;
  country: string;
  hq: string;
  sector: SectorId;
  ticker?: string;
  /** Approximate annual revenue, AUM, or project capex in USD billions */
  valueUsdB: number;
  valueLabel: string;
  /** Optional market cap or asset base note */
  scaleNote: string;
  summary: string;
  /** Hierarchy tier for Holdings / Flow views (0=Capital/State/Foreign, 1=Holdings/Conglomerates, 2=Operating Subs, 3=Projects/Contractors/Suppliers) */
  tier: 0 | 1 | 2 | 3;
  roleTag?: string;
  keyFacts: string[];
  sourceNote: string;
}

export interface Relationship {
  id: string;
  source: string;
  target: string;
  type: RelationType;
  /** Tracked flow, contract, or implied stake value in USD billions */
  valueUsdB: number;
  /** Short edge display label, e.g. "51.2% · $10.4B" or "$4.8B EPC" */
  label: string;
  /** Stake percentage if equity/ownership */
  stakePct?: number;
  /** Human-readable relationship summary */
  description: string;
  timeframe: string;
  verification: VerificationStatus;
  citation: string;
  /** Whether to include in headline non-double-counted capital flow tracker */
  countInHeadline?: boolean;
  headlineCategory?:
    | 'state_sovereign'
    | 'mining_downstream'
    | 'energy_transition'
    | 'banking_credit'
    | 'infra_epc'
    | 'fdi_tech_telecom'
    | 'conglomerate_supply';
}

export interface CaseFile {
  id: string;
  index: string;
  title: string;
  shortTitle: string;
  subtitle: string;
  sectorFocus: SectorId;
  entityIds: string[];
  headlineFigure: string;
  headlineCaption: string;
  lead: string;
  sections: {
    heading: string;
    body: string;
  }[];
  keyFlows: {
    from: string;
    to: string;
    amount: string;
    note: string;
  }[];
  sources: string[];
  updated: string;
}

export const ENTITY_META: Record<
  EntityType,
  { label: string; plural: string; color: string; shortDesc: string }
> = {
  company: {
    label: 'National Corporation',
    plural: 'National corporations',
    color: '#e8ff00',
    shortDesc: 'Indonesian conglomerates & IDX-listed champions',
  },
  soe: {
    label: 'State Enterprise (BUMN)',
    plural: 'State enterprises',
    color: '#4f9dff',
    shortDesc: 'Majority state-owned strategic corporations',
  },
  foreign: {
    label: 'Global Multinational',
    plural: 'Global multinationals',
    color: '#b48cff',
    shortDesc: 'International investors, partners & OEMs',
  },
  fund: {
    label: 'Bank & Capital Fund',
    plural: 'Banks & funds',
    color: '#ff5c2b',
    shortDesc: 'Sovereign wealth funds, banks & asset managers',
  },
  contractor: {
    label: 'Contractor & Supplier',
    plural: 'Contractors & suppliers',
    color: '#e5322d',
    shortDesc: 'EPC builders, smelters, mining & fleet contractors',
  },
  project: {
    label: 'Project & Joint Venture',
    plural: 'Projects & JVs',
    color: '#e2e2da',
    shortDesc: 'Industrial parks, smelters, rail & flagship assets',
  },
  family: {
    label: 'Controlling Family',
    plural: 'Controlling families',
    color: '#a7d8e0',
    shortDesc: 'Founding dynasties & controlling shareholders',
  },
  gov: {
    label: 'State & Regulator',
    plural: 'State & regulators',
    color: '#6fd38a',
    shortDesc: 'Ministries, central bank, exchange & regulators',
  },
};

export const RELATION_META: Record<
  RelationType,
  { label: string; color: string; verb: string }
> = {
  ownership: { label: 'Ownership / Equity', color: '#ff5c2b', verb: 'owns stake in' },
  subsidiary: { label: 'Subsidiary', color: '#4f9dff', verb: 'controls subsidiary' },
  supply: { label: 'Supply Chain', color: '#e5322d', verb: 'supplies / offtakes with' },
  contract: { label: 'EPC & Contract', color: '#e8ff00', verb: 'contracts / builds for' },
  capital: { label: 'Capital Flow', color: '#ffc93c', verb: 'finances / channels capital to' },
  partner: { label: 'JV / Partnership', color: '#6fd38a', verb: 'partners with' },
  control: { label: 'Governance / Control', color: '#a7d8e0', verb: 'oversees / controls' },
};

export const SECTOR_META: Record<
  SectorId,
  { label: string; short: string; color: string; description: string }
> = {
  state: {
    label: 'Sovereign & Governance',
    short: 'Sovereign',
    color: '#6fd38a',
    description: 'State ministries, sovereign holdings, and market regulators steering capital.',
  },
  banking: {
    label: 'Banking & Global Capital',
    short: 'Finance',
    color: '#ff5c2b',
    description: 'Himbara state banks, private banks, sovereign funds, and global asset managers.',
  },
  mining: {
    label: 'Mining, Metals & EV Chain',
    short: 'Mining & EV',
    color: '#e5322d',
    description: 'Nickel downstreaming, copper-gold smelting, coal, and battery supply chains.',
  },
  energy: {
    label: 'Energy, Oil & Renewables',
    short: 'Energy',
    color: '#4f9dff',
    description: 'Oil & gas production, grid transmission, geothermal, and petrochemicals.',
  },
  auto: {
    label: 'Automotive & Heavy Industry',
    short: 'Automotive',
    color: '#e8ff00',
    description: 'Manufacturing, heavy mining equipment, fleet contracting, and assembly JVs.',
  },
  consumer: {
    label: 'Conglomerates, Agro & Retail',
    short: 'Consumer & Agro',
    color: '#ffc93c',
    description: 'Packaged food, palm oil estates, retail distribution, and diversified holdings.',
  },
  telecom: {
    label: 'Telecom & Digital Economy',
    short: 'Digital',
    color: '#b48cff',
    description: 'Mobile networks, tower infrastructure, data centers, cloud, and super-apps.',
  },
  infra: {
    label: 'Infrastructure & Logistics',
    short: 'Infrastructure',
    color: '#e2e2da',
    description: 'Toll roads, high-speed rail, ports, airports, steel, and state EPC builders.',
  },
};
