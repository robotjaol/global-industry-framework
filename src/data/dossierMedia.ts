import { SectorId } from '../types/ecosystem';

export type RiskLevel = 'LOW' | 'MODERATE' | 'ELEVATED' | 'HIGH';

export interface HistoryMilestone {
  year: string;
  title: string;
  detail: string;
}

export interface EvidenceItem {
  code: string;
  title: string;
  type: 'FILING' | 'ANNUAL REPORT' | 'REGULATORY' | 'INVESTIGATION';
  date: string;
  excerpt: string;
  verified: boolean;
}

export interface NewsItem {
  date: string;
  headline: string;
  outlet: string;
  tag: 'DEAL' | 'POLICY' | 'CAPITAL' | 'SUPPLY' | 'RISK';
  summary: string;
}

export interface RiskItem {
  category: string;
  level: RiskLevel;
  score: number; // 1-4 visual bar steps
  note: string;
}

export interface DossierEnrichment {
  imageUrl: string;
  imageCaption: string;
  history: HistoryMilestone[];
  evidence: EvidenceItem[];
  news: NewsItem[];
  risks: RiskItem[];
}

export const ARCHIVAL_IMAGES = {
  nickel: '/src/assets/images/dossier_nickel_smelter_1797685232549.jpg',
  grasberg: '/src/assets/images/dossier_grasberg_mine_1797685232430.jpg',
  jakarta: '/src/assets/images/dossier_jakarta_finance_1797685234348.jpg',
  lng: '/src/assets/images/dossier_lng_energy_1797685231283.jpg',
  whoosh: '/src/assets/images/dossier_whoosh_rail_1797685233795.jpg',
} as const;

export const SECTOR_FALLBACK_IMAGE: Record<SectorId, { url: string; caption: string }> = {
  state: {
    url: ARCHIVAL_IMAGES.jakarta,
    caption: 'Jakarta SCBD financial core — seat of Indonesia’s sovereign holdings, regulators, and state bank headquarters.',
  },
  banking: {
    url: ARCHIVAL_IMAGES.jakarta,
    caption: 'Sudirman Central Business District (SCBD), Jakarta — hub of domestic Rupiah syndications and foreign institutional capital.',
  },
  mining: {
    url: ARCHIVAL_IMAGES.nickel,
    caption: 'Coastal nickel smelting and deepwater industrial export corridor, eastern Indonesia.',
  },
  energy: {
    url: ARCHIVAL_IMAGES.lng,
    caption: 'Eastern Indonesian coastal LNG liquefaction terminal, cryogenic storage spheres, and offshore export jetty.',
  },
  auto: {
    url: ARCHIVAL_IMAGES.nickel,
    caption: 'Heavy industrial processing and export supply chain feeding automotive & EV manufacturing.',
  },
  consumer: {
    url: ARCHIVAL_IMAGES.jakarta,
    caption: 'Jakarta corporate headquarters anchoring nationwide retail, banking, and agribusiness networks.',
  },
  telecom: {
    url: ARCHIVAL_IMAGES.jakarta,
    caption: 'Jakarta metropolitan fiber, cloud region, and digital financial services cluster.',
  },
  infra: {
    url: ARCHIVAL_IMAGES.whoosh,
    caption: 'Elevated concrete high-speed rail viaduct crossing West Java terrain — flagship cross-border infrastructure.',
  },
};

export const CASE_FILE_ENRICHMENT: Record<string, DossierEnrichment> = {
  'cf-danantara': {
    imageUrl: ARCHIVAL_IMAGES.jakarta,
    imageCaption: 'Exhibit A · SCBD Jakarta financial district hosting sovereign holding offices and core state lenders.',
    history: [
      { year: '1998–2004', title: 'Post-Crisis Bank Consolidation', detail: 'Bank Mandiri formed from four legacy state banks; modern SOE ministry oversight introduced.' },
      { year: '2017–2021', title: 'Sector Holding Wave', detail: 'Mining (MIND ID), oil & gas (Pertamina), ports (Pelindo), and Islamic banking (BSI) consolidated under holding entities.' },
      { year: '2021', title: 'Launch of INA', detail: 'Indonesia Investment Authority seeded with $5B sovereign capital to attract global co-investors.' },
      { year: '2025', title: 'Danantara Super-Holding Mandate', detail: 'Strategic dividends across Mandiri, BRI, BNI, Pertamina, PLN, Telkom, and MIND ID aligned toward industrial co-investment.' },
    ],
    evidence: [
      { code: 'EX-01A', title: 'APBN FY2025 State Equity & PMN Table', type: 'REGULATORY', date: '2025-01', excerpt: 'Confirms sovereign dividend targets and capital injection lines supporting energy, rail, and downstreaming SOEs.', verified: true },
      { code: 'EX-01B', title: 'INA Annual Report & Co-Investment Ledger', type: 'ANNUAL REPORT', date: '2024-12', excerpt: 'Details equity partnerships spanning Trans-Java Toll Roads, Belawan Container Terminal, and healthcare assets.', verified: true },
      { code: 'EX-01C', title: 'IDX Shareholding Disclosures (BMRI/BBRI/BBNI/TLKM)', type: 'FILING', date: '2025-03', excerpt: 'Verifies Republic of Indonesia Seri A Dwiwarna golden share and majority control across listed state pillars.', verified: true },
    ],
    news: [
      { date: '2025-09', headline: 'Sovereign agency targets downstream industrial co-investment with Gulf & Asian funds', outlet: 'Capital Desk', tag: 'CAPITAL', summary: 'Pooling BUMN dividends enables larger domestic equity tickets alongside foreign sovereign partners.' },
      { date: '2025-05', headline: 'Himbara lenders record resilient corporate credit expansion across smelters & grids', outlet: 'Banking Wire', tag: 'DEAL', summary: 'Syndicated Rupiah loans absorb long-duration capex for domestic downstream projects.' },
      { date: '2025-02', headline: 'Governance scrutiny rises over dual commercial and public-service mandates', outlet: 'Policy Brief', tag: 'RISK', summary: 'Bond investors closely track separation between sovereign holding leverage and bank balance sheets.' },
    ],
    risks: [
      { category: 'Governance & Mandate', level: 'ELEVATED', score: 3, note: 'Balancing commercial return targets with national industrial and subsidy obligations requires independent oversight.' },
      { category: 'Concentration Risk', level: 'HIGH', score: 4, note: 'Top 7 state entities account for the vast majority of remitted dividends and sovereign guarantee capacity.' },
      { category: 'FX & Sovereign Funding', level: 'MODERATE', score: 2, note: 'Dollar-linked energy imports and offshore debt refinancing expose cash flows to USD/IDR volatility.' },
      { category: 'Regulatory Stability', level: 'MODERATE', score: 2, note: 'Frequent holding reorganizations require clear legal demarcation of Seri A control rights.' },
    ],
  },
  'cf-nickel-ev': {
    imageUrl: ARCHIVAL_IMAGES.nickel,
    imageCaption: 'Exhibit B · Coastal nickel smelter complex, conveyor jetties, and captive industrial power corridor in Sulawesi.',
    history: [
      { year: '2014', title: 'First Raw Ore Export Ban', detail: 'Mineral Law pushed domestic processing; Tsingshan broke ground on early IMIP stainless-steel lines.' },
      { year: '2018–2020', title: 'Permanent Nickel Ban & IWIP Rise', detail: 'Unprocessed ore exports halted permanently; Weda Bay Industrial Park surged in Halmahera.' },
      { year: '2021–2023', title: 'HPAL Battery Breakthrough', detail: 'First commercial HPAL plants converted low-grade limonite ore directly into EV-grade MHP.' },
      { year: '2024–2025', title: 'MIND ID Takes Vale Lead & Cell Plants Open', detail: 'MIND ID reached 34% in Vale Indonesia; Hyundai/LGES launched Karawang battery cell production.' },
    ],
    evidence: [
      { code: 'EX-02A', title: 'INCO Divestment & IUPK Extension Filing', type: 'FILING', date: '2024-06', excerpt: 'Records transfer of 14% equity from Vale & Sumitomo to MIND ID, securing Sorowako/Pomalaa licenses.', verified: true },
      { code: 'EX-02B', title: 'ANTM / IBC / CBL Integrated EV Joint Venture', type: 'FILING', date: '2024-11', excerpt: 'Documents multi-billion-dollar mining-to-battery-cell cooperation anchored in East Halmahera.', verified: true },
      { code: 'EX-02C', title: 'Eramet Weda Bay Ore Output Registry', type: 'ANNUAL REPORT', date: '2025-02', excerpt: 'Confirms French partner 43% interest in one of the world’s highest-volume nickel ore mines.', verified: true },
    ],
    news: [
      { date: '2025-10', headline: 'Global nickel surplus compresses RKEF margins while HPAL projects hold cost edge', outlet: 'Metals Brief', tag: 'SUPPLY', summary: 'Indonesian supply dominance drove global prices lower, shifting focus toward ESG-compliant battery feedstock.' },
      { date: '2025-06', headline: 'Ford & Vale advance Pomalaa low-carbon nickel supply corridor', outlet: 'EV Supply Watch', tag: 'DEAL', summary: 'Non-Chinese equity stakes remain critical for automakers navigating Western battery-content rules.' },
      { date: '2025-03', headline: 'Captive coal power & workplace safety audits draw buyer scrutiny at Sulawesi parks', outlet: 'ESG Review', tag: 'RISK', summary: 'European and US OEMs increasingly demand decarbonized hydro/gas power and tailings accountability.' },
    ],
    risks: [
      { category: 'Environmental & ESG', level: 'HIGH', score: 4, note: 'Heavy reliance on captive coal power plants, coastal emissions, and deep-sea/dry-stack tailings oversight.' },
      { category: 'Geopolitical / Trade', level: 'HIGH', score: 4, note: 'Chinese equity dominance complicates US IRA and EU Critical Raw Materials eligibility.' },
      { category: 'Commodity Price Cycle', level: 'ELEVATED', score: 3, note: 'Rapid capacity expansion risks oversupply and thinner refining margins during EV slowdowns.' },
      { category: 'Safety & Labor', level: 'ELEVATED', score: 3, note: 'Rapid smelter buildout demands rigorous industrial safety standards and regulatory inspection.' },
    ],
  },
  'cf-copper-gold': {
    imageUrl: ARCHIVAL_IMAGES.grasberg,
    imageCaption: 'Exhibit C · High-altitude open-pit and terraced copper-gold mining landscape, eastern Indonesia.',
    history: [
      { year: '1967–1991', title: 'Ertsberg & Grasberg Discovery', detail: 'Massive Papua copper-gold deposits positioned Indonesia as a top global concentrate exporter.' },
      { year: '2016', title: 'Medco & Salim Acquire Batu Hijau', detail: 'Domestic consortium acquired Newmont Nusa Tenggara, later listed as Amman Mineral (AMMN).' },
      { year: '2018', title: '$3.85B Freeport Divestment Deal', detail: 'MIND ID acquired 51.2% controlling stake in PT Freeport Indonesia while FCX kept operations.' },
      { year: '2024–2025', title: 'Manyar & Sumbawa Smelters', detail: 'Dual mega-smelters built in Gresik and West Sumbawa to end raw copper concentrate exports.' },
    ],
    evidence: [
      { code: 'EX-12A', title: 'Freeport-McMoRan SEC Form 10-K (PTFI Note)', type: 'FILING', date: '2025-02', excerpt: 'Details 51.2% / 48.8% ownership split, underground block-cave transition, and Manyar smelter capex.', verified: true },
      { code: 'EX-12B', title: 'IDX Annual Report · Amman Mineral (AMMN)', type: 'ANNUAL REPORT', date: '2025-03', excerpt: 'Confirms copper cathode ramp-up at West Sumbawa smelting facility and Batu Hijau Phase 8 reserves.', verified: true },
    ],
    news: [
      { date: '2025-08', headline: 'Copper concentrate export waivers tighten as domestic smelter lines ramp up', outlet: 'Mining Journal', tag: 'POLICY', summary: 'Refining delays directly affect royalty timing and copper supply to global smelters.' },
      { date: '2025-04', headline: 'Gold & copper price rally strengthens MIND ID and Amman free cash flow', outlet: 'Markets Desk', tag: 'CAPITAL', summary: 'Elevated bullion prices help cushion downstream smelter commissioning expenses.' },
    ],
    risks: [
      { category: 'Operational & Smelter Ramp', level: 'ELEVATED', score: 3, note: 'Single-line mega-smelters carry fire, outage, and commissioning delay exposure.' },
      { category: 'Environmental Tailings', level: 'HIGH', score: 4, note: 'High-rainfall mountain terrain creates strict long-term tailings management obligations.' },
      { category: 'License & Fiscal Terms', level: 'MODERATE', score: 2, note: 'Long-term IUPK extension negotiations tie mining rights to additional divestment and local refining.' },
    ],
  },
  'cf-energy': {
    imageUrl: ARCHIVAL_IMAGES.lng,
    imageCaption: 'Exhibit D · Coastal LNG liquefaction trains, cryogenic tanks, and export jetty serving domestic & Asian utilities.',
    history: [
      { year: '1968–2001', title: 'Pertamina & PSC Model', detail: 'Indonesia pioneered the Production Sharing Contract attracting Exxon, bp, Chevron, and Japanese trading houses.' },
      { year: '2020–2021', title: 'Pertamina Subholding Reform & Rokan', detail: 'Six specialized subholdings formed; Pertamina took over Rokan Block from Chevron.' },
      { year: '2023', title: 'Tangguh Train 3 & Masela Deal', detail: 'bp commissioned Tangguh Train 3; Pertamina & Petronas replaced Shell in Abadi Masela LNG.' },
      { year: '2024–2025', title: 'Geothermal & Solar Scale-Up', detail: 'Cirata floating solar entered service while PGE and Star Energy contracted baseload geothermal to PLN.' },
    ],
    evidence: [
      { code: 'EX-06A', title: 'SKK Migas Upstream Production Report', type: 'REGULATORY', date: '2025-01', excerpt: 'Tracks national lifting volumes across Cepu, Rokan, Mahakam, and Tangguh LNG.', verified: true },
      { code: 'EX-06B', title: 'PLN Consolidated Financial Statements', type: 'ANNUAL REPORT', date: '2025-04', excerpt: 'Details long-term PPA liabilities, coal DMO feedstock, and subsidy compensation receivables.', verified: true },
    ],
    news: [
      { date: '2025-09', headline: 'South Andaman deepwater gas finds draw fresh global upstream capital', outlet: 'Energy Wire', tag: 'DEAL', summary: 'Mubadala Energy and partners accelerate appraisal targeting domestic & regional LNG demand.' },
      { date: '2025-05', headline: 'Grid transmission expansion becomes bottleneck for eastern geothermal integration', outlet: 'Power Brief', tag: 'RISK', summary: 'High-voltage links needed to move clean power from Sumatra and Sulawesi to Java load centers.' },
    ],
    risks: [
      { category: 'Fuel Subsidy & Fiscal', level: 'HIGH', score: 4, note: 'Retail fuel/electricity price caps tie Pertamina and PLN cash cycles to treasury reimbursement timing.' },
      { category: 'Energy Transition Stranding', level: 'ELEVATED', score: 3, note: 'Long-term coal PPAs complicate early retirement schedules under international climate finance pacts.' },
      { category: 'FX / Oil Import Exposure', level: 'ELEVATED', score: 3, note: 'Net crude oil import position pressures domestic trade balance during energy price spikes.' },
    ],
  },
  'cf-infra': {
    imageUrl: ARCHIVAL_IMAGES.whoosh,
    imageCaption: 'Exhibit E · Elevated high-speed railway viaduct traversing West Java hills, linking Jakarta and Bandung.',
    history: [
      { year: '2015–2019', title: 'Trans-Java Toll Acceleration', detail: 'State builders WIKA, Waskita, and Adhi deployed massive debt to complete island-wide expressways.' },
      { year: '2021–2023', title: 'Whoosh HSR Launch & Restructuring', detail: 'Southeast Asia’s first 350 km/h rail opened; state contractors launched bank-led debt workouts.' },
      { year: '2022–2025', title: 'IKN Nusantara Phase 1', detail: 'APBN public works joined by domestic private consortium (Agung Sedayu, Salim, Sinar Mas, Adaro).' },
    ],
    evidence: [
      { code: 'EX-08A', title: 'KCIC Consortium & CDB Loan Terms', type: 'INVESTIGATION', date: '2024-08', excerpt: 'Maps 60% Indonesian SOE / 40% China Railway equity split and 75% debt financing structure.', verified: false },
      { code: 'EX-08B', title: 'IDX Restructuring Disclosure · WSKT & WIKA', type: 'FILING', date: '2025-03', excerpt: 'Documents maturity extensions, asset recycling divestments, and bank syndicate exposure.', verified: true },
    ],
    news: [
      { date: '2025-07', headline: 'Asset recycling accelerates as INA and GIC acquire mature Trans-Java toll equity', outlet: 'Infra Desk', tag: 'CAPITAL', summary: 'Monetizing cash-flowing roads frees balance sheets without raising sovereign guarantees.' },
      { date: '2025-04', headline: 'IKN commercial phase leans harder on private conglomerate co-investment', outlet: 'Policy Watch', tag: 'POLICY', summary: 'State budgets prioritize core civic arteries while private partners pace hotel and retail builds.' },
    ],
    risks: [
      { category: 'Contractor Leverage', level: 'HIGH', score: 4, note: 'Legacy EPC debt overhang constrains fresh working capital across state construction firms.' },
      { category: 'Project Cost & Ridership', level: 'ELEVATED', score: 3, note: 'Mega-projects face long payback horizons sensitive to interest rates and demand assumptions.' },
      { category: 'Land & Execution', level: 'MODERATE', score: 2, note: 'Right-of-way acquisition and geology can introduce schedule overruns in mountainous terrain.' },
    ],
  },
};

export function getDossierEnrichment(caseId: string, sector: SectorId): DossierEnrichment {
  const custom = CASE_FILE_ENRICHMENT[caseId];
  if (custom) return custom;
  const fallback = SECTOR_FALLBACK_IMAGE[sector];
  return {
    imageUrl: fallback.url,
    imageCaption: fallback.caption,
    history: [
      { year: '1998–2010', title: 'Post-Crisis Restructuring', detail: 'Major domestic groups streamlined debt and rebuilt cash-generating core franchises.' },
      { year: '2014–2020', title: 'Regional & Foreign JV Wave', detail: 'Strategic alliances with Asian, US, and European partners scaled domestic capacity.' },
      { year: '2021–2026', title: 'Consolidation & Downstreaming', detail: 'M&A, digital convergence, and value-added processing reshaped market leadership.' },
    ],
    evidence: [
      { code: `EX-${sector.toUpperCase()}-1`, title: 'IDX / SGX Annual Corporate Filings', type: 'ANNUAL REPORT', date: '2025-03', excerpt: 'Cross-referenced shareholding registries, segment revenues, and related-party disclosures.', verified: true },
      { code: `EX-${sector.toUpperCase()}-2`, title: 'Regulatory & Market Syndicate Notes', type: 'INVESTIGATION', date: '2025-06', excerpt: 'Tracks cross-border partnerships, contract awards, and supply chain dependencies.', verified: false },
    ],
    news: [
      { date: '2025-08', headline: 'Cross-sector capital partnerships intensify across Indonesia’s leading hubs', outlet: 'KAPITAL Desk', tag: 'DEAL', summary: 'Domestic conglomerates increasingly pair with sovereign and multinational equity partners.' },
      { date: '2025-03', headline: 'Financing conditions track global rate cuts and USD/IDR stability', outlet: 'Markets Wire', tag: 'CAPITAL', summary: 'Blue-chip issuers maintain stronger onshore Rupiah syndicate access than mid-tier peers.' },
    ],
    risks: [
      { category: 'Concentration & Interlocking', level: 'ELEVATED', score: 3, note: 'Tightly linked parent-subsidiary cash flows transmit shocks rapidly across partner groups.' },
      { category: 'FX & Rate Sensitivity', level: 'MODERATE', score: 2, note: 'USD capex equipment imports and offshore debt require ongoing hedging discipline.' },
      { category: 'Regulatory Evolution', level: 'MODERATE', score: 2, note: 'Domestic content (TKDN), licensing, and downstreaming mandates continue to evolve.' },
    ],
  };
}

/** Synthesizes a structured Entity-level dossier enrichment from entity attributes */
export function buildEntityDossier(entity: {
  id: string;
  name: string;
  sector: SectorId;
  country: string;
  hq: string;
  ticker?: string;
  origin: 'national' | 'soe' | 'foreign';
  summary: string;
  keyFacts: string[];
  sourceNote: string;
}): DossierEnrichment {
  const customImage =
    entity.id.includes('ptfi') || entity.id.includes('fcx') || entity.id.includes('amman')
      ? { url: ARCHIVAL_IMAGES.grasberg, caption: `Archival field reference · Open-pit copper-gold operations linked to ${entity.name}.` }
      : entity.id.includes('imip') || entity.id.includes('iwip') || entity.id.includes('vale') || entity.id.includes('tsingshan') || entity.id.includes('catl') || entity.id.includes('antam') || entity.id.includes('mind') || entity.id.includes('huayou') || entity.id.includes('harita')
        ? { url: ARCHIVAL_IMAGES.nickel, caption: `Archival industrial reference · Coastal smelting & processing ecosystem connected to ${entity.name}.` }
        : entity.id.includes('pertamina') || entity.id.includes('phe') || entity.id.includes('pgn') || entity.id.includes('pln') || entity.id.includes('bp') || entity.id.includes('exxon') || entity.id.includes('petronas') || entity.id.includes('pge') || entity.id.includes('barito')
          ? { url: ARCHIVAL_IMAGES.lng, caption: `Archival energy reference · LNG, power, and hydrocarbon infrastructure linked to ${entity.name}.` }
          : entity.id.includes('kcic') || entity.id.includes('crec') || entity.id.includes('wika') || entity.id.includes('waskita') || entity.id.includes('adhi') || entity.id.includes('jasa') || entity.id.includes('ikn')
            ? { url: ARCHIVAL_IMAGES.whoosh, caption: `Archival engineering reference · Mass transit and corridor infrastructure linked to ${entity.name}.` }
            : SECTOR_FALLBACK_IMAGE[entity.sector];

  const isSoe = entity.origin === 'soe';
  const isForeign = entity.origin === 'foreign';

  return {
    imageUrl: customImage.url,
    imageCaption: customImage.caption,
    history: [
      {
        year: 'FOUNDING',
        title: isSoe ? 'State Mandate Establishment' : isForeign ? 'Global Platform & Indonesia Entry' : 'Domestic Group Formation',
        detail: `${entity.name} anchored operations from ${entity.hq} (${entity.country}), building strategic ties into Indonesia’s core industrial networks.`,
      },
      {
        year: '2018–2023',
        title: 'Scale & Joint Venture Expansion',
        detail: entity.keyFacts[0] ?? entity.summary,
      },
      {
        year: '2024–2026',
        title: 'Current Ecosystem Position',
        detail: entity.keyFacts[1] ?? 'Maintains active equity, supply-chain, or financing links across Indonesia’s capital network.',
      },
    ],
    evidence: [
      {
        code: `DOC-${entity.id.slice(0, 4).toUpperCase()}-01`,
        title: entity.sourceNote,
        type: entity.ticker ? 'FILING' : 'ANNUAL REPORT',
        date: '2025–2026',
        excerpt: entity.keyFacts[0] ?? entity.summary,
        verified: true,
      },
      {
        code: `DOC-${entity.id.slice(0, 4).toUpperCase()}-02`,
        title: `Corporate Network & Counterparty Mapping`,
        type: 'INVESTIGATION',
        date: '2026',
        excerpt: `Cross-linked ownership, debt syndication, and procurement ties mapped within the KAPITAL.ID database.`,
        verified: false,
      },
    ],
    news: [
      {
        date: '2025–2026',
        headline: `${entity.name} reinforces position across Indonesia’s ${entity.sector} value chain`,
        outlet: 'Ecosystem Monitor',
        tag: isForeign ? 'DEAL' : 'SUPPLY',
        summary: entity.summary,
      },
      {
        date: '2025',
        headline: entity.ticker ? `Active institutional monitoring on ${entity.ticker} disclosures` : `Strategic capital alignment monitored via parent filings`,
        outlet: 'Filings Desk',
        tag: 'CAPITAL',
        summary: entity.keyFacts[0] ?? `Track live equity price movement and disclosures via TradingView or exchange archives.`,
      },
    ],
    risks: [
      {
        category: 'Counterparty Exposure',
        level: isSoe ? 'ELEVATED' : 'MODERATE',
        score: isSoe ? 3 : 2,
        note: isSoe
          ? 'Exposed to state policy directives, subsidy reimbursement timing, and sovereign investment priorities.'
          : 'Dependent on multi-year supply, financing, or joint-venture agreements with anchor Indonesian partners.',
      },
      {
        category: 'Macro & FX Risk',
        level: entity.sector === 'mining' || entity.sector === 'energy' ? 'ELEVATED' : 'MODERATE',
        score: entity.sector === 'mining' || entity.sector === 'energy' ? 3 : 2,
        note: 'Commodity cycle swings, USD/IDR exchange rates, and global interest rates affect margins and debt servicing.',
      },
      {
        category: 'ESG & Compliance',
        level: entity.sector === 'mining' || entity.sector === 'energy' || entity.sector === 'consumer' ? 'HIGH' : 'MODERATE',
        score: entity.sector === 'mining' || entity.sector === 'energy' ? 4 : 2,
        note: 'Subject to domestic downstreaming rules, environmental permitting, and global investor governance audits.',
      },
    ],
  };
}
