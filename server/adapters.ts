import type { IntegrationInfo, IntegrationStatus, Mode } from '../src/lib/types';
import { demoEnabled, getEnv } from './config.js';

interface Definition {
  retailerId: string;
  retailerName: string;
  mode: Mode;
  integrationType: string;
  envKeys: string[];
  approvalRequired: boolean;
  notes: string;
  docsUrl: string;
}

const DEFS: Definition[] = [
  {
    retailerId: 'amazon', retailerName: 'Amazon India', mode: 'ecommerce',
    integrationType: 'Creators API (affiliate programme)',
    envKeys: ['AMAZON_CREATORS_ACCESS_KEY', 'AMAZON_CREATORS_SECRET_KEY', 'AMAZON_CREATORS_PARTNER_TAG'],
    approvalRequired: true,
    notes: 'Requires an approved Amazon Associates account with Creators API access. Request mapping is written only against the approved documentation for your account.',
    docsUrl: 'https://webservices.amazon.in/paapi5/documentation/',
  },
  {
    retailerId: 'flipkart', retailerName: 'Flipkart', mode: 'ecommerce',
    integrationType: 'Affiliate API',
    envKeys: ['FLIPKART_AFFILIATE_ID', 'FLIPKART_AFFILIATE_TOKEN'],
    approvalRequired: true,
    notes: 'Access is granted per affiliate account and can change. The adapter stays idle until credentials exist.',
    docsUrl: 'https://affiliate.flipkart.com/',
  },
  {
    retailerId: 'croma', retailerName: 'Croma', mode: 'ecommerce',
    integrationType: 'Authorised product feed',
    envKeys: ['CROMA_API_KEY', 'CROMA_API_BASE'],
    approvalRequired: false,
    notes: 'No public consumer price API is documented. A feed or partner agreement is required before any request is made.',
    docsUrl: 'https://www.croma.com/',
  },
  {
    retailerId: 'reliance', retailerName: 'Reliance Digital', mode: 'ecommerce',
    integrationType: 'Authorised partner data access',
    envKeys: ['RELIANCE_DIGITAL_API_KEY', 'RELIANCE_DIGITAL_API_BASE'],
    approvalRequired: false,
    notes: 'Commercial agreement required. No endpoint is called or invented without it.',
    docsUrl: 'https://www.reliancedigital.in/',
  },
  {
    retailerId: 'myntra', retailerName: 'Myntra', mode: 'ecommerce',
    integrationType: 'Authorised partner feed',
    envKeys: ['MYNTRA_PARTNER_ID', 'MYNTRA_API_KEY'],
    approvalRequired: true,
    notes: 'Partner feed access only. Price use is limited by the agreement terms.',
    docsUrl: 'https://www.myntra.com/',
  },
  {
    retailerId: 'ajio', retailerName: 'AJIO', mode: 'ecommerce',
    integrationType: 'Authorised partner feed',
    envKeys: ['AJIO_PARTNER_ID', 'AJIO_API_KEY'],
    approvalRequired: true,
    notes: 'Partner feed access only. Price use is limited by the agreement terms.',
    docsUrl: 'https://www.ajio.com/',
  },
  {
    retailerId: 'blinkit', retailerName: 'Blinkit', mode: 'quick',
    integrationType: 'Partner API (no public consumer API)',
    envKeys: ['BLINKIT_PARTNER_KEY', 'BLINKIT_API_BASE'],
    approvalRequired: true,
    notes: 'Blinkit does not publish a consumer price API. Only a signed partner agreement can provide live data. Observed Blinkit prices can still appear from the Open Prices dataset.',
    docsUrl: 'https://blinkit.com/',
  },
  {
    retailerId: 'zepto', retailerName: 'Zepto', mode: 'quick',
    integrationType: 'Partner API (no public consumer API)',
    envKeys: ['ZEPTO_PARTNER_KEY', 'ZEPTO_API_BASE'],
    approvalRequired: true,
    notes: 'Zepto does not publish a consumer price API. Only a signed partner agreement can provide live data.',
    docsUrl: 'https://www.zeptonow.com/',
  },
  {
    retailerId: 'instamart', retailerName: 'Swiggy Instamart', mode: 'quick',
    integrationType: 'Swiggy partner programme',
    envKeys: ['INSTAMART_PARTNER_KEY', 'INSTAMART_API_BASE'],
    approvalRequired: true,
    notes: 'Instamart data is available only through the Swiggy partner programme.',
    docsUrl: 'https://www.swiggy.com/instamart',
  },
  {
    retailerId: 'bigbasket', retailerName: 'BigBasket', mode: 'quick',
    integrationType: 'Partner API',
    envKeys: ['BIGBASKET_PARTNER_KEY', 'BIGBASKET_API_BASE'],
    approvalRequired: true,
    notes: 'Partner agreement required. No public price API exists.',
    docsUrl: 'https://www.bigbasket.com/',
  },
];

interface RuntimeState {
  lastRequestAt: string | null;
  lastSuccessAt: string | null;
  lastError: string | null;
}

const state = new Map<string, RuntimeState>(
  DEFS.map((d) => [d.retailerId, { lastRequestAt: null, lastSuccessAt: null, lastError: null }]),
);

export const credentialsConfigured = (d: Definition): boolean =>
  d.envKeys.length > 0 && d.envKeys.every((k) => getEnv(k).length > 0);

export const statusOf = (d: Definition): IntegrationStatus => {
  const configured = credentialsConfigured(d);
  const s = state.get(d.retailerId)!;
  if (configured) return s.lastError ? 'error' : 'connected';
  return d.approvalRequired ? 'awaiting_approval' : 'awaiting_credentials';
};

export const recordRequest = (id: string, ok: boolean, error?: string) => {
  const s = state.get(id);
  if (!s) return;
  const now = new Date().toISOString();
  s.lastRequestAt = now;
  if (ok) {
    s.lastSuccessAt = now;
    s.lastError = null;
  } else {
    s.lastError = error ?? 'Request failed.';
  }
};

export class IntegrationError extends Error {
  constructor(message: string, readonly retailerId: string) {
    super(message);
  }
}

export const listIntegrations = (): IntegrationInfo[] =>
  DEFS.map((d) => {
    const s = state.get(d.retailerId)!;
    return {
      retailerId: d.retailerId,
      retailerName: d.retailerName,
      mode: d.mode,
      integrationType: d.integrationType,
      status: statusOf(d),
      credentialsConfigured: credentialsConfigured(d),
      envKeys: d.envKeys,
      lastRequestAt: s.lastRequestAt,
      lastSuccessAt: s.lastSuccessAt,
      lastError: s.lastError,
      notes: d.notes,
      docsUrl: d.docsUrl,
    };
  });

export const demoMode = demoEnabled;
