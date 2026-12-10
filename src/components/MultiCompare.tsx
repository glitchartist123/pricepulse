import { useState } from 'react';
import { ArrowUpRight, Info, ShoppingBag, Store } from 'lucide-react';
import { api } from '../lib/api';
import type { BasketLine, Mode, OptimiseResponse, Product, ProductResult } from '../lib/types';
import { Badge, Button, Card, Notice, ProductTile, Spinner } from './ui';
import { inr } from '../lib/format';
import { useApp } from '../lib/store';

interface Match {
  term: string;
  product: Product | null;
  price: number | null;
  /** Store that has the lowest price for this product on its own. */
  store: string | null;
}

const EXAMPLE = 'milk\nbread\neggs';

const words = (s: string) => s.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);

/** Prefer a result whose name holds every word of the search line, so "amul milk" does not pick "buttermilk". */
const pickResult = (results: ProductResult[], term: string) => {
  const want = words(term);
  const exact = results.find((r) => want.every((w) => words(r.product.name).includes(w)));
  return exact ?? results[0] ?? null;
};

export default function MultiCompare({ mode, demo }: { mode: Mode; demo: boolean }) {
  const { addItem } = useApp();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [matches, setMatches] = useState<Match[] | null>(null);
  const [opt, setOpt] = useState<OptimiseResponse | null>(null);

  const terms = text
    .split(/[\n,;]+/)
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 8);

  const run = async () => {
    if (!terms.length) return;
    setBusy(true);
    setError('');
    setMatches(null);
    setOpt(null);
    try {
      const found: Match[] = [];
      for (const term of terms) {
        const r = await api.search({ q: term, mode, sort: 'lowest', demo });
        const best = pickResult(r.results, term);
        // Offers arrive cheapest first. Name the store with the lowest price, even if the
        // store that serves the whole list is a different one.
        const cheapest = best?.offers.find((o) => o.price !== null && o.availability !== 'out_of_stock') ?? null;
        found.push({
          term,
          product: best?.product ?? null,
          price: cheapest?.total ?? cheapest?.price ?? null,
          store: cheapest?.retailerName ?? null,
        });
      }
      setMatches(found);
      const matched = found.filter((f) => f.product);
      if (!matched.length) {
        setError('No product matched. Try a shorter word, or the brand and the pack size.');
        return;
      }
      const o = await api.optimise({
        items: matched.map((m) => ({ productId: m.product!.id, qty: 1 })),
        mode,
        priority: 'cheapest',
        budget: null,
        demo,
      });
      setOpt(o);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The comparison failed. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const plan = opt?.oneStore ?? null;

  // When no store has every item, show the store that covers the most of the list.
  const coverage = (() => {
    type Row = { id: string; name: string; lines: BasketLine[]; subtotal: number };
    if (!opt) return [] as Row[];
    const rows = new Map<string, Row>();
    for (const line of opt.lines) {
      const seen = new Set<string>();
      for (const o of line.offers) {
        if (o.price === null || o.availability === 'out_of_stock' || seen.has(o.retailerId)) continue;
        seen.add(o.retailerId);
        const row = rows.get(o.retailerId) ?? { id: o.retailerId, name: o.retailerName, lines: [], subtotal: 0 };
        row.lines = [...row.lines, line];
        row.subtotal += o.price * line.qty;
        rows.set(o.retailerId, row);
      }
    }
    return [...rows.values()].sort((a, b) => b.lines.length - a.lines.length || a.subtotal - b.subtotal);
  })();
  const partial = coverage[0] ?? null;

  // A cheaper store for one line, when the store that serves the whole list charges more.
  const cheaperStore = (productId: string) => {
    const line = opt?.lines.find((l) => l.productId === productId);
    const cheap = line?.offers.find((o) => o.price !== null && o.availability !== 'out_of_stock') ?? null;
    return cheap && cheap.retailerId !== plan?.retailerId ? cheap : null;
  };

  return (
    <div className="mt-7 grid gap-6 lg:grid-cols-[1fr_1.15fr] lg:items-start">
      <Card className="p-4 sm:p-5">
        <p className="text-[13px] font-medium">Your shopping list</p>
        <p className="mt-1 text-[12px] leading-relaxed text-muted">
          Put each product on its own line, up to 8. PricePulse finds the best match for each line, then works out
          which one store can sell you everything in a single order.
        </p>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={6}
          placeholder={EXAMPLE}
          aria-label="Products to compare together"
          className="mt-3 w-full resize-y rounded-xl border border-line bg-card p-3 text-[13px] leading-relaxed outline-none placeholder:text-muted/70 focus:border-olive"
        />
        <div className="mt-1 flex items-center justify-between text-[11.5px] text-muted">
          <span>{terms.length} of 8 products</span>
          {text && (
            <button onClick={() => setText('')} className="underline decoration-line underline-offset-4 hover:text-ink">
              Clear
            </button>
          )}
        </div>
        <Button className="mt-3 w-full" size="lg" onClick={() => void run()} disabled={busy || !terms.length}>
          {busy ? 'Comparing stores…' : 'Find one best store'}
        </Button>
        <p className="mt-2 flex items-start gap-1.5 text-[11px] leading-relaxed text-muted">
          <Info size={12} className="mt-0.5 shrink-0" />
          A store is suggested only if every matched product is in stock there. Delivery and platform fees stay out of
          the total when the source does not publish them.
        </p>
      </Card>

      <div className="space-y-4">
        {busy && <Spinner label="Matching your list and pricing each store…" />}
        {error && <Notice tone="amber" title="Could not compare this list">{error}</Notice>}

        {!matches && !busy && !error && (
          <Card className="p-6 text-center">
            <p className="font-serif text-[18px]">One list, one order.</p>
            <p className="mt-2 text-[12.5px] leading-relaxed text-muted">
              Enter two or more products. You will see the matched product, its price at the best store, and the total
              for the whole list.
            </p>
          </Card>
        )}

        {matches && (
          <Card className="p-4 sm:p-5">
            <p className="eyebrow">What PricePulse matched</p>
            <ul className="mt-2 divide-y divide-line">
              {matches.map((m) => (
                <li key={m.term} className="flex items-center gap-3 py-2">
                  <ProductTile
                    brand={m.product?.brand ?? 'PP'}
                    name={m.product?.name ?? m.term}
                    imageUrl={m.product?.imageUrl}
                    className="h-10 w-10 shrink-0"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12.5px]">{m.product?.name ?? `No match for “${m.term}”`}</span>
                    <span className="block truncate text-[11px] text-muted">
                      {m.product
                        ? `${m.product.variant} · ${m.product.brand}${m.store ? ` · lowest at ${m.store}` : ''}`
                        : m.term}
                    </span>
                  </span>
                  <span className={`shrink-0 text-[12px] ${m.product ? 'text-forest' : 'text-muted'}`}>
                    {m.product ? inr(m.price) : '—'}
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        )}

        {opt && (
          <>
            {opt.notices.map((n) => (
              <Notice key={n} tone="amber">{n}</Notice>
            ))}

            {plan ? (
              <Card className="overflow-hidden border-[#CBD1B8]">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-[#F0F2E8] px-5 py-4">
                  <div>
                    <p className="eyebrow">Best single store for your whole list</p>
                    <p className="mt-0.5 flex items-center gap-2 font-serif text-[20px] leading-tight">
                      <ShoppingBag size={16} className="text-forest" /> {plan.retailerName}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="eyebrow">Total</p>
                    <p className="font-serif text-[26px] leading-none text-forest">{inr(plan.total)}</p>
                    <p className="mt-1 text-[11px] text-muted">
                      {plan.feesKnown ? 'Delivery and fees included' : 'Item prices only'}
                    </p>
                  </div>
                </div>
                <div className="px-5 py-4">
                  <p className="text-[12.5px] leading-relaxed">{opt.recommended.reason}</p>
                  <ul className="mt-3 divide-y divide-line">
                    {plan.lines.map((l) => {
                      const cheaper = cheaperStore(l.productId);
                      return (
                        <li key={l.productId} className="flex items-center justify-between gap-3 py-2.5">
                          <span className="min-w-0">
                            <span className="block truncate text-[12.5px]">{l.name}</span>
                            <span className="block truncate text-[11px] text-muted">
                              {l.variant} · qty {l.qty}
                              {cheaper && ` · lowest ${inr(cheaper.total ?? cheaper.price)} at ${cheaper.retailerName}`}
                            </span>
                          </span>
                          <span className="flex shrink-0 items-center gap-3">
                            <Badge tone="sand">{inr(l.lineTotal)}</Badge>
                            {l.url && (
                              <a
                                href={l.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[11.5px] text-forest hover:underline"
                              >
                                Open <ArrowUpRight size={11} />
                              </a>
                            )}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                  <div className="mt-3 rounded-xl border border-line bg-sand p-3 text-[12px]">
                    <div className="flex justify-between py-0.5"><span className="text-muted">Items</span><span>{inr(plan.subtotal)}</span></div>
                    <div className="flex justify-between py-0.5"><span className="text-muted">Delivery</span><span>{plan.feesKnown ? inr(plan.deliveryFee) : 'Not published'}</span></div>
                    <div className="flex justify-between py-0.5"><span className="text-muted">Platform fee</span><span>{plan.feesKnown ? inr(plan.platformFee) : 'Not published'}</span></div>
                    <div className="mt-1 flex justify-between border-t border-line pt-1.5 font-medium"><span>Total</span><span className="text-forest">{inr(plan.total)}</span></div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => plan.lines.forEach((l) => addItem(l.productId, l.qty))}
                    >
                      Send this list to Smart Basket
                    </Button>
                  </div>
                </div>
              </Card>
            ) : (
              <>
                <Notice tone="amber" title="No single store has the whole list">
                  No store in the current data can sell every matched product in one order. Below is the store that
                  covers the most of your list.
                </Notice>
                {partial && (
                  <Card className="overflow-hidden">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-sand px-5 py-4">
                      <div>
                        <p className="eyebrow">Best single store for most of your list</p>
                        <p className="mt-0.5 flex items-center gap-2 font-serif text-[19px] leading-tight">
                          <Store size={16} className="text-forest" /> {partial.name}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="eyebrow">Items</p>
                        <p className="font-serif text-[20px] leading-none text-forest">
                          {partial.lines.length} of {opt.lines.length}
                        </p>
                      </div>
                    </div>
                    <div className="px-5 py-4">
                      <ul className="divide-y divide-line">
                        {partial.lines.map((l) => (
                          <li key={l.productId} className="flex items-center justify-between gap-3 py-2.5 text-[12.5px]">
                            <span className="min-w-0 truncate">{l.product.name}</span>
                            <span className="shrink-0 text-forest">{inr(l.offers.find((o) => o.retailerId === partial.id)?.price ?? null)}</span>
                          </li>
                        ))}
                      </ul>
                      {opt.lines.length > partial.lines.length && (
                        <p className="mt-3 text-[11.5px] leading-relaxed text-muted">
                          Not sold here: {opt.lines.filter((l) => !partial.lines.includes(l)).map((l) => l.product.name).join(', ')}.
                        </p>
                      )}
                      <p className="mt-2 text-[11px] leading-relaxed text-muted">
                        The other stores in this search are listed below in the Smart Basket, which compares a split
                        order and adds each store's fees.
                      </p>
                    </div>
                  </Card>
                )}
              </>
            )}

            {opt.oneStoreOptions.length > 1 && (
              <Card className="p-4 sm:p-5">
                <p className="eyebrow">Every store that can take the whole list</p>
                <div className="mt-2 divide-y divide-line">
                  {opt.oneStoreOptions.map((p) => (
                    <div key={p.retailerId} className="flex items-center justify-between gap-3 py-2.5 text-[12.5px]">
                      <span>{p.retailerName}</span>
                      <span className={p.retailerId === plan?.retailerId ? 'font-semibold text-forest' : ''}>{inr(p.total)}</span>
                    </div>
                  ))}
                </div>
              </Card>
            )}
          </>
        )}
      </div>
    </div>
  );
}
