import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowUpRight, Heart, Minus, Plus, Trash2 } from 'lucide-react';
import { api } from '../lib/api';
import type { HistorySeries, ProductResult } from '../lib/types';
import { useApp } from '../lib/store';
import {
  AvailabilityBadge, Badge, Button, ButtonLink, Card, Notice, PriceChart,
  ProductTile, ProvenanceBadge, Spinner,
} from '../components/ui';
import { eta, inr, when } from '../lib/format';

export default function ProductPage() {
  const { id = '' } = useParams();
  const [result, setResult] = useState<ProductResult | null>(null);
  const [history, setHistory] = useState<HistorySeries | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { addItem, setQty, removeItem, basket, favourites, toggleFavourite, watched, toggleWatch, demo } = useApp();

  useEffect(() => {
    setLoading(true);
    setError('');
    api
      .product(id, demo)
      .then((r) => {
        setResult(r.result);
        setHistory(r.history);
      })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'Could not load this product.'))
      .finally(() => setLoading(false));
  }, [id, demo]);

  if (loading) return <div className="container-page py-16"><Spinner label="Loading product data" /></div>;
  if (error || !result) {
    return (
      <div className="container-page py-16">
        <Notice tone="amber" title="Product not available">
          {error || 'This product is not in the current data source.'} PricePulse does not create a placeholder product
          to fill the gap.
        </Notice>
        <div className="mt-4">
          <ButtonLink to="/search" variant="outline" size="sm">Back to search</ButtonLink>
        </div>
      </div>
    );
  }

  const offers = [...result.offers].sort((a, b) => (a.total ?? 1e9) - (b.total ?? 1e9));
  const priced = offers.filter((o) => o.price !== null && o.availability !== 'out_of_stock');
  const allSample = result.offers.every((o) => o.provenance === 'sample' || o.provenance === 'unavailable');
  const observed = result.offers.some((o) => o.provenance === 'observed');
  const prices = history?.points.map((p) => p.price) ?? [];
  const low = prices.length ? Math.min(...prices) : null;
  const high = prices.length ? Math.max(...prices) : null;
  const current = result.lowestTotal;
  const inBasket = basket.find((b) => b.productId === result.product.id);
  const isWatched = watched.some((w) => w.productId === result.product.id);

  return (
    <div className="container-page py-8">
      <div className="mb-5 flex items-center gap-2 text-[11.5px] text-muted">
        <Link to="/" className="hover:text-ink">Home</Link>
        <span>/</span>
        <Link to={`/search?mode=${result.product.mode}&q=${encodeURIComponent(result.product.brand)}`} className="hover:text-ink">
          {result.product.brand}
        </Link>
        <span>/</span>
        <span className="text-ink">{result.product.name}</span>
      </div>

      <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr]">
        <div>
          <ProductTile brand={result.product.brand} name={result.product.name} imageUrl={result.product.imageUrl} className="h-[280px] w-full" big />
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="surface p-4">
              <p className="eyebrow">Lowest total</p>
              <p className="mt-1 font-serif text-[24px] leading-none text-forest">{inr(result.lowestTotal)}</p>
            </div>
            <div className="surface p-4">
              <p className="eyebrow">Stores compared</p>
              <p className="mt-1 font-serif text-[24px] leading-none">{priced.length}</p>
            </div>
          </div>
        </div>

        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="sand">{result.product.mode === 'quick' ? 'Quick commerce' : 'E-commerce'}</Badge>
            <Badge tone="neutral">{result.product.category}</Badge>
          </div>
          <h1 className="mt-3 text-[28px] leading-tight sm:text-[34px]">{result.product.name}</h1>
          <p className="mt-1.5 text-[13px] text-muted">Variant: {result.product.variant}</p>

          <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 border-y border-line py-4 text-[12.5px] sm:grid-cols-3">
            {Object.entries(result.product.attributes).map(([k, v]) => (
              <div key={k}>
                <dt className="text-[11px] uppercase tracking-[0.1em] text-muted">{k}</dt>
                <dd className="mt-0.5 text-ink">{v}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            {inBasket ? (
              <div className="flex items-center gap-1 rounded-full border border-line bg-sand p-1">
                <button onClick={() => setQty(result.product.id, inBasket.qty - 1)} aria-label="Decrease quantity" className="grid h-8 w-8 place-items-center rounded-full bg-card">
                  <Minus size={13} />
                </button>
                <span className="min-w-7 text-center text-[13px]">{inBasket.qty}</span>
                <button onClick={() => setQty(result.product.id, inBasket.qty + 1)} aria-label="Increase quantity" className="grid h-8 w-8 place-items-center rounded-full bg-card">
                  <Plus size={13} />
                </button>
                <button onClick={() => removeItem(result.product.id)} aria-label="Remove" className="ml-1 grid h-8 w-8 place-items-center rounded-full text-muted hover:text-[#8C3F2C]">
                  <Trash2 size={13} />
                </button>
              </div>
            ) : (
              <Button onClick={() => addItem(result.product.id)} size="md">
                <Plus size={14} /> Add to basket
              </Button>
            )}
            <ButtonLink to="/basket" variant="outline" size="md">Open Smart Basket</ButtonLink>
            <button
              onClick={() => toggleFavourite(result.product.id)}
              aria-label="Save to favourites"
              className={`grid h-11 w-11 place-items-center rounded-full border transition-colors ${
                favourites.includes(result.product.id) ? 'border-olive bg-[#EFF1E7] text-forest' : 'border-line bg-card text-muted'
              }`}
            >
              <Heart size={15} fill={favourites.includes(result.product.id) ? '#494E37' : 'none'} />
            </button>
          </div>

          <div className="mt-5">
            <Notice>
              Every offer below shows its store, variant, date and direct product link.{' '}
              {observed
                ? 'These are real price records from Open Prices (Open Food Facts), observed at the named store on the date shown. Delivery and platform fees are not part of the record.'
                : allSample
                  ? 'Prices come from the labelled PricePulse demo catalogue, not from real stores.'
                  : 'Prices come from connected retailer sources.'}
            </Notice>
          </div>
        </div>
      </div>

      {/* offers */}
      <section className="mt-10">
        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Offer comparison</p>
            <h2 className="mt-1 text-[22px]">Every retrieved offer for this variant</h2>
          </div>
          <button
            onClick={() =>
              toggleWatch({
                productId: result.product.id,
                name: result.product.name,
                variant: result.product.variant,
                lastPrice: result.lowestTotal,
                retailer: result.best?.retailerName ?? '—',
              })
            }
            className="text-[12px] text-forest underline decoration-line underline-offset-4"
          >
            {isWatched ? 'Stop watching price' : 'Watch this price'}
          </button>
        </div>

        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left">
              <thead className="bg-sand/60">
                <tr className="text-[10.5px] uppercase tracking-[0.1em] text-muted">
                  <th className="px-4 py-3 font-medium">Retailer</th>
                  <th className="px-4 py-3 font-medium">Price</th>
                  <th className="px-4 py-3 font-medium">MRP / discount</th>
                  <th className="px-4 py-3 font-medium">Delivery</th>
                  <th className="px-4 py-3 font-medium">Platform fee</th>
                  <th className="px-4 py-3 font-medium">Total</th>
                  <th className="px-4 py-3 font-medium">Availability</th>
                  <th className="px-4 py-3 font-medium">Delivery time</th>
                  <th className="px-4 py-3 font-medium">Updated</th>
                  <th className="px-4 py-3 font-medium">Source</th>
                </tr>
              </thead>
              <tbody>
                {offers.map((o) => (
                  <tr key={o.id} className="border-t border-line text-[12.5px]">
                    <td className="px-4 py-3 font-medium">{o.retailerName}</td>
                    <td className="px-4 py-3">{o.price === null ? <span className="text-muted">Not provided</span> : inr(o.price)}</td>
                    <td className="px-4 py-3 text-muted">
                      {o.mrp === null ? 'Not provided' : `${inr(o.mrp)}${o.discountPct ? ` · ${o.discountPct}%` : ''}`}
                    </td>
                    <td className="px-4 py-3">{o.deliveryFee === null ? <span className="text-muted">Not provided</span> : inr(o.deliveryFee)}</td>
                    <td className="px-4 py-3">{o.platformFee === null ? <span className="text-muted">Not provided</span> : inr(o.platformFee)}</td>
                    <td className="px-4 py-3 font-medium text-forest">{inr(o.total)}</td>
                    <td className="px-4 py-3"><AvailabilityBadge value={o.availability} /></td>
                    <td className="px-4 py-3 text-muted">{eta(o.etaMinutes)}</td>
                    <td className="px-4 py-3 text-muted">{o.observedOn ?? when(o.retrievedAt)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <ProvenanceBadge provenance={o.provenance} at={o.retrievedAt} />
                        {o.url && (
                          <a href={o.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 text-forest hover:underline">
                            Open <ArrowUpRight size={11} />
                          </a>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </section>

      {/* history */}
      <section className="mt-10 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Card className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="eyebrow">Price history</p>
              <h2 className="mt-1 text-[20px]">Recorded price movement</h2>
            </div>
            <ProvenanceBadge provenance={history?.source === 'sample' ? 'sample' : 'live'} />
          </div>
          <div className="mt-4">
            <PriceChart points={history?.points ?? []} label={`Price history for ${result.product.name}`} />
          </div>
          <p className="mt-3 text-[11.5px] leading-relaxed text-muted">{history?.note}</p>
        </Card>
        <Card className="p-5">
          <p className="eyebrow">Reading the chart</p>
          <ul className="mt-3 space-y-3 text-[12.5px]">
            <li className="flex items-center justify-between border-b border-line pb-2.5">
              <span className="text-muted">Lowest recorded</span>
              <span className="font-medium text-forest">{inr(low)}</span>
            </li>
            <li className="flex items-center justify-between border-b border-line pb-2.5">
              <span className="text-muted">Highest recorded</span>
              <span className="font-medium">{inr(high)}</span>
            </li>
            <li className="flex items-center justify-between border-b border-line pb-2.5">
              <span className="text-muted">Current best total</span>
              <span className="font-medium">{inr(current)}</span>
            </li>
            <li className="flex items-center justify-between">
              <span className="text-muted">Current vs range</span>
              <span className="font-medium">
                {current !== null && low !== null && high !== null && high > low
                  ? `${Math.round(((current - low) / (high - low)) * 100)}% above the low`
                  : 'Not available'}
              </span>
            </li>
          </ul>
          <p className="mt-4 text-[11.5px] leading-relaxed text-muted">
            Date range: {history?.points.length ? `${history.points[0].t.slice(0, 10)} to ${history.points[history.points.length - 1].t.slice(0, 10)}` : 'no data'}.
            Source: {history?.source === 'sample' ? 'PricePulse sample catalogue (demo).' : 'Retrieved retailer prices stored by PricePulse.'}
          </p>
        </Card>
      </section>
    </div>
  );
}
