import { useEffect, useState } from 'react';
import { ArrowUpRight, Info, KeyRound, RefreshCw, Server, ShieldCheck } from 'lucide-react';
import { api } from '../lib/api';
import type { IntegrationsResponse } from '../lib/types';
import { Badge, Button, Card, Notice, Spinner, StatusBadge } from '../components/ui';
import { when } from '../lib/format';

export default function AdminPage() {
  const [data, setData] = useState<IntegrationsResponse | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    api
      .integrations()
      .then((d) => {
        setData(d);
        setError('');
      })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'Could not load integration status.'))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const groups = [
    { mode: 'ecommerce' as const, title: 'E-commerce adapters' },
    { mode: 'quick' as const, title: 'Quick-commerce adapters' },
  ];

  return (
    <div className="container-page py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Admin · integrations</p>
          <h1 className="mt-1.5 text-[28px] leading-tight sm:text-[34px]">Retailer connection status</h1>
          <p className="mt-2 max-w-2xl text-[13.5px] leading-relaxed text-muted">
            Each retailer has its own adapter. A retailer is reported exactly as it is. Credentials are read from server
            environment variables and are never sent to the browser.
          </p>
        </div>
        <Button variant="outline" size="md" onClick={load} disabled={loading}>
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh status
        </Button>
      </div>

      {loading && !data && <Spinner label="Reading adapter configuration" />}
      {error && <div className="mt-5"><Notice tone="amber" title="Status unavailable">{error}</Notice></div>}

      {data && (
        <>
          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            <Card className="p-4">
              <p className="eyebrow">Data source</p>
              <p className="mt-2 text-[14px] font-medium">{data.demoMode ? 'Sample catalogue (demo)' : 'Live integrations only'}</p>
              <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
                {data.demoMode
                  ? 'DEMO_DATA is enabled. Every sample offer is labelled in the interface.'
                  : 'DEMO_DATA is disabled. Only connected retailer adapters can return products.'}
              </p>
            </Card>
            <Card className="p-4">
              <p className="eyebrow">Live price source</p>
              <p className="mt-2 text-[14px] font-medium">Open Prices (Open Food Facts)</p>
              <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
                {data.live.error
                  ? `Unavailable: ${data.live.error}`
                  : `${data.live.priceCount} real Indian price records from ${data.live.storeCount} stores. Fetched ${when(data.live.fetchedAt)}. Licence: ODbL.`}
              </p>
            </Card>
            <Card className="p-4">
              <p className="eyebrow">Connected adapters</p>
              <p className="mt-2 font-serif text-[24px] leading-none">
                {data.integrations.filter((i) => i.status === 'connected').length}
                <span className="text-[14px] text-muted"> / {data.integrations.length}</span>
              </p>
              <p className="mt-1 text-[11px] text-muted">Retailer partner APIs</p>
              <p className="mt-1 text-[11.5px] text-muted">Checked {when(data.generatedAt)}</p>
            </Card>
          </div>

          <div className="mt-4">
            <Notice tone="amber">
              Grocery prices are real records from Open Prices. No e-commerce retailer is connected yet: Amazon,
              Flipkart, Croma, Reliance Digital, Myntra and AJIO need approved partner access. PricePulse never presents
              a sample price, an invented endpoint or a fabricated response as a live retailer result.
            </Notice>
          </div>

          {groups.map((g) => (
            <section key={g.mode} className="mt-7">
              <h2 className="text-[19px]">{g.title}</h2>
              <div className="mt-3 space-y-3">
                {data.integrations.filter((i) => i.mode === g.mode).map((i) => (
                  <Card key={i.retailerId} className="overflow-hidden">
                    <div className="grid gap-4 p-4 sm:p-5 lg:grid-cols-[1.2fr_1.6fr]">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-[16px]">{i.retailerName}</h3>
                          <StatusBadge status={i.status} />
                        </div>
                        <p className="mt-1.5 text-[12px] text-muted">{i.integrationType}</p>
                        <p className="mt-3 text-[11.5px] leading-relaxed text-muted">{i.notes}</p>
                        <a href={i.docsUrl} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1 text-[11.5px] text-forest">
                          Provider information <ArrowUpRight size={11} />
                        </a>
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div className="rounded-lg border border-line bg-sand/50 p-3">
                          <p className="flex items-center gap-1.5 text-[10.5px] uppercase tracking-[0.1em] text-muted"><KeyRound size={10} /> Credentials</p>
                          <p className="mt-1 text-[12px]">{i.credentialsConfigured ? 'Configured on the server' : 'Not configured'}</p>
                          <p className="mt-1 break-words text-[10.5px] leading-relaxed text-muted">{i.envKeys.join(', ')}</p>
                        </div>
                        <div className="rounded-lg border border-line bg-sand/50 p-3">
                          <p className="flex items-center gap-1.5 text-[10.5px] uppercase tracking-[0.1em] text-muted"><Server size={10} /> API requests</p>
                          <p className="mt-1 text-[12px]">Last request: {when(i.lastRequestAt)}</p>
                          <p className="text-[12px]">Last success: {when(i.lastSuccessAt)}</p>
                          <p className="mt-1 break-words text-[10.5px] leading-relaxed text-[#8C3F2C]">{i.lastError ?? 'No errors recorded.'}</p>
                        </div>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </section>
          ))}

          <section className="mt-8 grid gap-4 lg:grid-cols-2">
            <Card className="p-5">
              <p className="flex items-center gap-2 text-[13px] font-medium"><ShieldCheck size={14} className="text-forest" /> Integration rules enforced in code</p>
              <ul className="mt-3 space-y-2 text-[12px] leading-relaxed text-muted">
                <li>No scraping. No anti-bot bypass. No guessed endpoints.</li>
                <li>Adapters stay inert until credentials exist, and are never marked connected without them.</li>
                <li>Failures in one retailer never remove results from another retailer.</li>
                <li>Missing delivery fees or estimates show as “Not provided”, never as an estimate.</li>
                <li>Secrets live in server environment variables only. The browser receives status, never keys.</li>
              </ul>
            </Card>
            <Card className="p-5">
              <p className="flex items-center gap-2 text-[13px] font-medium"><Info size={14} className="text-forest" /> Monetisation readiness</p>
              <ul className="mt-3 space-y-2 text-[12px] leading-relaxed text-muted">
                <li>Affiliate links are supported on every offer, ready for partner tags.</li>
                <li>Sponsored placements carry a required label field in the data model.</li>
                <li>A sponsored result can never replace the cheapest verified recommendation.</li>
                <li>Premium subscriptions and retailer analytics can read from the same comparison service.</li>
              </ul>
              <div className="mt-3 flex flex-wrap gap-2">
                <Badge tone="neutral">Affiliate</Badge>
                <Badge tone="neutral">Subscriptions</Badge>
                <Badge tone="neutral">Retailer partnerships</Badge>
                <Badge tone="neutral">Labelled sponsorships</Badge>
              </div>
            </Card>
          </section>
        </>
      )}
    </div>
  );
}
