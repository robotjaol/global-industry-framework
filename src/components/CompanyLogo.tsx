import React from 'react';
import { ENTITY_META, Entity } from '../types/ecosystem';

interface CompanyLogoProps {
  entity: Entity;
  size?: 'sm' | 'md' | 'lg';
  tone?: 'dark' | 'paper';
}

const BRAND_STYLES: Record<string, { bg: string; fg: string; accent?: string; code: string }> = {
  pertamina: { bg: '#0c2340', fg: '#ffffff', accent: '#ed1c24', code: 'PTM' },
  pln: { bg: '#00689a', fg: '#ffdf00', accent: '#ed1c24', code: 'PLN' },
  mandiri: { bg: '#003d79', fg: '#ffffff', accent: '#ffb81c', code: 'BMRI' },
  bri: { bg: '#00529c', fg: '#ffffff', accent: '#f36f21', code: 'BBRI' },
  bni: { bg: '#005e6a', fg: '#ffffff', accent: '#f15a22', code: 'BBNI' },
  bca: { bg: '#004b93', fg: '#ffffff', accent: '#75b2dd', code: 'BBCA' },
  bsi: { bg: '#00a39d', fg: '#ffffff', accent: '#f8ad3c', code: 'BRIS' },
  mind_id: { bg: '#15284b', fg: '#ffffff', accent: '#c92337', code: 'MIND' },
  ptfi: { bg: '#004990', fg: '#ffffff', accent: '#f0ab00', code: 'PTFI' },
  fcx: { bg: '#00539b', fg: '#ffffff', accent: '#80bfff', code: 'FCX' },
  antam: { bg: '#1e3557', fg: '#e5c158', accent: '#e5c158', code: 'ANTM' },
  vale_id: { bg: '#007e7a', fg: '#ffffff', accent: '#ecb11f', code: 'INCO' },
  vale_sa: { bg: '#007e7a', fg: '#ecb11f', accent: '#ecb11f', code: 'VALE' },
  telkom: { bg: '#202020', fg: '#ffffff', accent: '#ee2e24', code: 'TLKM' },
  telkomsel: { bg: '#1c1c1c', fg: '#ffffff', accent: '#ff0025', code: 'TSEL' },
  indosat: { bg: '#ec008c', fg: '#ffffff', accent: '#ffdd00', code: 'ISAT' },
  xlsmart: { bg: '#002e9f', fg: '#ffffff', accent: '#00d2a0', code: 'EXCL' },
  astra: { bg: '#003e7e', fg: '#ffffff', accent: '#7cc4fa', code: 'ASII' },
  united_tractors: { bg: '#1d1d1b', fg: '#ffcc00', accent: '#ffcc00', code: 'UNTR' },
  pama: { bg: '#1d1d1b', fg: '#f4c300', accent: '#e5322d', code: 'PAMA' },
  indofood: { bg: '#004f9e', fg: '#ffffff', accent: '#ed1c24', code: 'INDF' },
  indomaret: { bg: '#0054a6', fg: '#ffdd00', accent: '#ed1c24', code: 'IDM' },
  goto: { bg: '#00880d', fg: '#ffffff', accent: '#00aa13', code: 'GOTO' },
  sea_shopee: { bg: '#ee4d2d', fg: '#ffffff', accent: '#ffffff', code: 'SE' },
  grab: { bg: '#00b14f', fg: '#ffffff', accent: '#ffffff', code: 'GRAB' },
  bytedance: { bg: '#141414', fg: '#ffffff', accent: '#25f4ee', code: 'TT' },
  toyota: { bg: '#1c1c1c', fg: '#ffffff', accent: '#eb0a1e', code: 'TM' },
  honda: { bg: '#1a1a1a', fg: '#ffffff', accent: '#cc0000', code: 'HMC' },
  komatsu: { bg: '#140a9a', fg: '#f9e547', accent: '#f9e547', code: 'KMT' },
  byd: { bg: '#1c1c1c', fg: '#ffffff', accent: '#e60012', code: 'BYD' },
  hyundai: { bg: '#002c5f', fg: '#ffffff', accent: '#00aad2', code: 'HYU' },
  ford: { bg: '#003478', fg: '#ffffff', accent: '#75b2dd', code: 'FORD' },
  catl: { bg: '#003a70', fg: '#ffffff', accent: '#00a0e9', code: 'CATL' },
  tsingshan: { bg: '#1a365d', fg: '#f6ad55', accent: '#e53e3e', code: 'TSN' },
  blackrock: { bg: '#0f0f0f', fg: '#ffffff', accent: '#e8ff00', code: 'BLK' },
  vanguard: { bg: '#8a1538', fg: '#ffffff', accent: '#ffffff', code: 'VGD' },
  temasek: { bg: '#003366', fg: '#ffffff', accent: '#e31837', code: 'TMK' },
  gic: { bg: '#162447', fg: '#e8ff00', accent: '#e8ff00', code: 'GIC' },
  mubadala: { bg: '#111827', fg: '#38bdf8', accent: '#10b981', code: 'MBD' },
  danantara: { bg: '#1a1212', fg: '#e8ff00', accent: '#c8102e', code: 'DNT' },
  ina: { bg: '#12263a', fg: '#ffffff', accent: '#e8ff00', code: 'INA' },
  goi: { bg: '#7a0c18', fg: '#ffffff', accent: '#ffffff', code: 'RI' },
  msoe: { bg: '#0f2942', fg: '#ffffff', accent: '#4f9dff', code: 'BUMN' },
  nvidia: { bg: '#111111', fg: '#76b900', accent: '#76b900', code: 'NVDA' },
  google_msft: { bg: '#1a1a1a', fg: '#ffffff', accent: '#4285f4', code: 'MSFT' },
  exxon: { bg: '#141414', fg: '#ffffff', accent: '#ff0000', code: 'XOM' },
  bp_ind: { bg: '#007a33', fg: '#ffd100', accent: '#ffd100', code: 'BP' },
  petronas: { bg: '#00a19c', fg: '#ffffff', accent: '#005f5c', code: 'PET' },
  singtel: { bg: '#e60012', fg: '#ffffff', accent: '#ffffff', code: 'STEL' },
  posco: { bg: '#005092', fg: '#ffffff', accent: '#009fe3', code: 'PKX' },
  crec: { bg: '#9b1c1c', fg: '#ffffff', accent: '#f59e0b', code: 'CREC' },
  kcic: { bg: '#1c1c1c', fg: '#ffffff', accent: '#e11d48', code: 'HSR' },
  imip: { bg: '#1f2933', fg: '#f97316', accent: '#f97316', code: 'IMIP' },
  iwip: { bg: '#1f2933', fg: '#38bdf8', accent: '#f97316', code: 'IWIP' },
  barito_renew: { bg: '#064e3b', fg: '#6ee7b7', accent: '#6ee7b7', code: 'BREN' },
  chandra_asri: { bg: '#003a70', fg: '#ffffff', accent: '#f97316', code: 'TPIA' },
  adaro: { bg: '#134e4a', fg: '#ffffff', accent: '#a3e635', code: 'ADRO' },
  amman: { bg: '#3b2416', fg: '#f59e0b', accent: '#f59e0b', code: 'AMMN' },
  merdeka: { bg: '#2c1810', fg: '#fbbf24', accent: '#fbbf24', code: 'MDKA' },
  harita: { bg: '#1e293b', fg: '#f97316', accent: '#e8ff00', code: 'NCKL' },
  jasa_marga: { bg: '#0c2340', fg: '#facc15', accent: '#facc15', code: 'JSMR' },
  wika: { bg: '#003d79', fg: '#ffffff', accent: '#ed1c24', code: 'WIKA' },
  waskita: { bg: '#1e3a8a', fg: '#ffffff', accent: '#dc2626', code: 'WSKT' },
  adhi: { bg: '#7f1d1d', fg: '#ffffff', accent: '#facc15', code: 'ADHI' },
  pelindo: { bg: '#003366', fg: '#38bdf8', accent: '#facc15', code: 'PLND' },
  wilmar: { bg: '#065f46', fg: '#ffffff', accent: '#a3e635', code: 'WIL' },
  gar: { bg: '#14532d', fg: '#fde047', accent: '#fde047', code: 'GAR' },
  app: { bg: '#1f2937', fg: '#e11d48', accent: '#e11d48', code: 'APP' },
  hartono: { bg: '#1e1b18', fg: '#e8ff00', accent: '#a7d8e0', code: 'DJR' },
  salim_family: { bg: '#1e1b18', fg: '#f1f1ed', accent: '#ff5c2b', code: 'SLM' },
  widjaja_sinarmas: { bg: '#450a0a', fg: '#ffffff', accent: '#ef4444', code: 'SMG' },
  prajogo: { bg: '#0c4a6e', fg: '#ffffff', accent: '#e8ff00', code: 'BRPT' },
  jardine: { bg: '#0d2b45', fg: '#ffffff', accent: '#fbbf24', code: 'JMH' },
  mitsui: { bg: '#1b365d', fg: '#ffffff', accent: '#38bdf8', code: 'MIT' },
  mitsubishi: { bg: '#111111', fg: '#ffffff', accent: '#e60012', code: 'MC' },
  siemens_energy: { bg: '#1e1233', fg: '#ffffff', accent: '#c084fc', code: 'ENR' },
};

function makeFallbackCode(entity: Entity): string {
  if (entity.ticker) {
    return entity.ticker.split('.')[0].slice(0, 4).toUpperCase();
  }
  const words = (entity.shortName ?? entity.name)
    .replace(/^PT\s+/i, '')
    .replace(/[^A-Za-z0-9\s]/g, '')
    .trim()
    .split(/\s+/);
  if (words.length >= 2) {
    return (words[0][0] + words[1][0] + (words[2]?.[0] ?? '')).toUpperCase();
  }
  return (words[0] ?? 'ID').slice(0, 3).toUpperCase();
}

export const CompanyLogo: React.FC<CompanyLogoProps> = ({
  entity,
  size = 'md',
  tone = 'dark',
}) => {
  const brand = BRAND_STYLES[entity.id];
  const meta = ENTITY_META[entity.type];
  const code = brand?.code ?? makeFallbackCode(entity);
  const bg = brand?.bg ?? (tone === 'paper' ? '#141412' : '#181816');
  const fg = brand?.fg ?? (tone === 'paper' ? '#ecebe4' : meta.color);
  const accent = brand?.accent ?? meta.color;

  const dims =
    size === 'lg'
      ? 'w-14 h-14 text-[13px]'
      : size === 'sm'
        ? 'w-8 h-8 text-[9px]'
        : 'w-11 h-11 text-[10.5px]';

  return (
    <div
      aria-label={`${entity.name} monogram emblem`}
      className={`${dims} relative shrink-0 flex items-center justify-center font-mono-tabular font-semibold tracking-[0.06em] select-none overflow-hidden ${
        tone === 'paper' ? 'border border-[#141412]/30' : 'border border-[#343434]'
      }`}
      style={{ backgroundColor: bg, color: fg }}
    >
      {/* Crisp architectural corner mark */}
      <svg
        viewBox="0 0 40 40"
        className="absolute inset-0 w-full h-full pointer-events-none"
        aria-hidden="true"
      >
        <rect x="0" y="0" width="40" height="3" fill={accent} />
        <path d="M31 40 L40 31 L40 40 Z" fill={accent} opacity="0.35" />
      </svg>
      <span className="relative z-10 leading-none">{code}</span>
    </div>
  );
};
