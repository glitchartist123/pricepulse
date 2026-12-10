import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowUpRight, ChevronDown, Heart, Info, Minus, Plus, Search as SearchIcon, ShoppingBag,
  SlidersHorizontal, X,
} from 'lucide-react';
import { api, type Meta } from '../lib/api';
import type { Mode, Offer, ProductResult, SearchResponse } from '../lib/types';
import { useApp } from '../lib/store';
import {
  AvailabilityBadge, Badge, Button, ButtonLink, Card, EmptyState, Notice,
  ProductTile, ProvenanceBadge, Spinner, inputClass,
} from '../components/ui';
import { eta, inr, parseBudget, when } from '../lib/format';
import MultiCompare from '../components/MultiCompare';

const SORTS = [
  { id: 'lowest', label: 'Lowest total price' },
  { id: 'discount', label: 'Highest discount' },
  { id: 'fastest', label: 'Fastest delivery' },
  { id: 'value', label: 'Best value' },
];

export default function SearchPage() {
  const [params, setParams] = useSearchParams();
  const { setMode, recentSearches, addSearch, recordComparison, demo, setDemo } = useApp();
  const queryParam = params.get('q') ?? '';
  // One real catalogue: live store prices from the quick-commerce shops.
  const modeParam: Mode = 'quick';

  const [draft, setDraft] = useState(queryParam);
  const [sort, setSort] = useState('lowest');
  const [data, setData] = useState<SearchResponse | null>(null);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);

  const [view, setView] = useState<'single' | 'list'>('single');
  const [brandScope, setBrandScope] = useState<'top3' | 'all'>('top3');
  const [brands, setBrands] = useState<string[]>([]);
  const [platforms, setPlatforms] = useState<string[]>([]);
  const [category, setCategory] = useState('all');
  const [inStockOnly, setInStockOnly] = useState(true);
  const [maxPrice, setMaxPrice] = useState<number | null>(null);

  const budget = parseBudget(queryParam);
  const reqId = useRef(0);

  useEffect(() => {
    if (!meta) api.meta().then(setMeta).catch(() => setMeta(null));
  }, [meta]);

  useEffect(() => {
    setMode(modeParam);
    setDraft(queryParam);
    const id = ++reqId.current;
    setLoading(true);
    setError('');
    api
      .search({ q: queryParam, mode: modeParam, sort, budget, demo })
      .then((r) => {
        if (id !== reqId.current) return;
        setData(r);
        if (queryParam.trim()) addSearch({ query: queryParam.trim(), mode: modeParam, at: new Date().toISOString(), resultCount: r.results.length });
      })
      .catch((e: unknown) => {
        if (id !== reqId.current) return;
        setError(e instanceof Error ? e.message : 'Search failed.');
        setData(null);
      })
      .finally(() => id === reqId.current && setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryParam, modeParam, sort, budget, demo]);

  useEffect(() => {
    setBrands([]);
    setPlatforms([]);
    setCategory('all');
    setMaxPrice(null);
  }, [modeParam, queryParam]);

  const submit = (q: string) => {
    const next = new URLSearchParams(params);
    if (q.trim()) next.set('q', q.trim());
    else next.delete('q');
    next.set('mode', modeParam);
    setParams(next, { replace: false });
  };

  const switchMode = () => {
    setMode('quick');
    const next = new URLSearchParams(params);
    next.set('mode', 'quick');
    setParams(next, { replace: false });
  };

  const topBrands = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of data?.results ?? []) counts.set(r.product.brand, (counts.get(r.product.brand) ?? 0) + 1);
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 3)
      .map(([b]) => b);
  }, [data]);

  // The comparison is limited to the three strongest brands unless the user picks brands by hand.
  const scopeBrands = brandScope === 'top3' && brands.length === 0 ? topBrands : [];

  const filtered = useMemo(() => {
    if (!data) return [];
    return data.results.filter((r) => {
      if (scopeBrands.length && !scopeBrands.includes(r.product.brand)) return false;
      if (brands.length && !brands.includes(r.product.brand)) return false;
      if (category !== 'all' && r.product.category !== category) return false;
      if (platforms.length && !r.offers.some((o) => platforms.includes(o.retailerId) && o.price !== null)) return false;
      if (inStockOnly && !r.offers.some((o) => o.price !== null && o.availability !== 'out_of_stock')) return false;
      if (maxPrice !== null && (r.lowestTotal === null || r.lowestTotal > maxPrice)) return false;
      return true;
    });
  }, [data, brands, scopeBrands, category, platforms, inStockOnly, maxPrice]);

  const brandOptions = useMemo(() => {
    const fromResults = [...new Set((data?.results ?? []).map((r) => r.product.brand))];
    const base = fromResults.length ? fromResults : (meta?.brands ?? []);
    return [...new Set([...brands, ...base.sort()])].slice(0, 18);
  }, [data, meta, brands]);

  const toggle = (list: string[], setList: (v: string[]) => void, value: string) =>
    setList(list.includes(value) ? list.filter((x) => x !== value) : [...list, value]);

  const activeFilterCount =
    brands.length + platforms.length + (category !== 'all' ? 1 : 0) + (maxPrice ? 1 : 0) + (inStockOnly ? 0 : 1) + (brandScope === 'all' ? 1 : 0);

  return (
    <div className="container-page py-8">
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="eyebrow">Universal product search</p>
            <h1 className="mt-1.5 text-[26px] leading-tight sm:text-[32px]">
              {queryParam ? <>Results for “{queryParam}”</> : 'Compare across every supported store'}
            </h1>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit(draft);
          }}
          className="surface flex flex-col gap-2 p-2.5 sm:flex-row sm:items-center"
        >
          <div className="flex flex-1 items-center gap-2.5 px-3">
            <SearchIcon size={17} className="text-muted" />
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Milk, bread, eggs, washing powder, oil…"
              aria-label="Search products"
              className="h-11 w-full bg-transparent text-sm outline-none placeholder:text-muted/80"
            />
            {draft && (
              <button type="button" onClick={() => setDraft('')} aria-label="Clear search" className="text-muted hover:text-ink">
                <X size={15} />
              </button>
            )}
          </div>
          <Button type="submit" size="md">
            Compare prices
          </Button>
        </form>

        <div className="flex flex-wrap items-center gap-1.5 rounded-full border border-line bg-card p-1 text-[12px] w-fit">
          <button
            onClick={() => setView('single')}
            className={`rounded-full px-3.5 py-1.5 transition-colors ${view === 'single' ? 'bg-forest text-sand' : 'text-muted hover:text-ink'}`}
            aria-pressed={view === 'single'}
          >
            One product
          </button>
          <button
            onClick={() => setView('list')}
            className={`rounded-full px-3.5 py-1.5 transition-colors ${view === 'list' ? 'bg-forest text-sand' : 'text-muted hover:text-ink'}`}
            aria-pressed={view === 'list'}
          >
            Several products · one best store
          </button>
        </div>

        {recentSearches.length > 0 && !queryParam && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11.5px] text-muted">Recent:</span>
            {recentSearches.slice(0, 6).map((s) => (
              <button
                key={`${s.query}-${s.at}`}
                onClick={() => {
                  switchMode();
                  submit(s.query);
                }}
                className="rounded-full border border-line bg-card px-3 py-1.5 text-[11.5px] text-muted hover:text-forest"
              >
                {s.query}
              </button>
            ))}
          </div>
        )}
      </div>

      {view === 'list' ? (
        <MultiCompare mode={modeParam} demo={demo} />
      ) : (
      <div className="mt-7 grid gap-6 lg:grid-cols-[240px_1fr]">
        {/* filters */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <button
            onClick={() => setFiltersOpen((v) => !v)}
            className="surface mb-3 flex w-full items-center justify-between px-4 py-3 text-[13px] lg:hidden"
            aria-expanded={filtersOpen}
          >
            <span className="flex items-center gap-2">
              <SlidersHorizontal size={14} /> Filters {activeFilterCount > 0 && <Badge tone="olive">{activeFilterCount}</Badge>}
            </span>
            <ChevronDown size={15} className={filtersOpen ? 'rotate-180 transition-transform' : 'transition-transform'} />
          </button>
          <div className={`${filtersOpen ? 'block' : 'hidden'} lg:block`}>
            <div className="surface divide-y divide-line">
              <FilterBlock title="Platform">
                {(meta?.retailers ?? [])
                  .filter((r) => r.mode === modeParam)
                  .map((r) => (
                    <label key={r.id} className="flex cursor-pointer items-center gap-2 py-1.5 text-[12.5px] text-muted hover:text-ink">
                      <input
                        type="checkbox"
                        checked={platforms.includes(r.id)}
                        onChange={() => toggle(platforms, setPlatforms, r.id)}
                        className="h-3.5 w-3.5 accent-[#494E37]"
                      />
                      {r.name}
                    </label>
                  ))}
              </FilterBlock>

              <FilterBlock title="Brand">
                <div className="mb-2 flex items-center gap-1 rounded-full border border-line bg-sand p-0.5 text-[11px]">
                  <button
                    onClick={() => setBrandScope('top3')}
                    className={`flex-1 rounded-full px-2 py-1 transition-colors ${brandScope === 'top3' ? 'bg-card text-forest' : 'text-muted'}`}
                    aria-pressed={brandScope === 'top3'}
                  >
                    Top 3
                  </button>
                  <button
                    onClick={() => setBrandScope('all')}
                    className={`flex-1 rounded-full px-2 py-1 transition-colors ${brandScope === 'all' ? 'bg-card text-forest' : 'text-muted'}`}
                    aria-pressed={brandScope === 'all'}
                  >
                    All brands
                  </button>
                </div>
                {(brandScope === 'top3' ? topBrands : brandOptions).map((b) => (
                  <label key={b} className="flex cursor-pointer items-center gap-2 py-1.5 text-[12.5px] text-muted hover:text-ink">
                    <input
                      type="checkbox"
                      checked={brands.includes(b)}
                      onChange={() => toggle(brands, setBrands, b)}
                      className="h-3.5 w-3.5 accent-[#494E37]"
                    />
                    {b}
                  </label>
                ))}
                {brandScope === 'top3' && (
                  <p className="mt-1.5 text-[10.5px] leading-snug text-muted">
                    Only the three brands with the most results are compared. Pick a brand to compare it alone.
                  </p>
                )}
              </FilterBlock>

              <FilterBlock title="Category">
                <select value={category} onChange={(e) => setCategory(e.target.value)} className={`${inputClass} h-9 text-[12.5px]`}>
                  <option value="all">All categories</option>
                  {(meta?.categories ?? []).map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </FilterBlock>

              <FilterBlock title="Data source">
                <label className="flex cursor-pointer items-start gap-2 text-[12.5px] text-muted">
                  <input
                    type="checkbox"
                    checked={demo}
                    onChange={(e) => setDemo(e.target.checked)}
                    className="mt-0.5 h-3.5 w-3.5 accent-[#494E37]"
                  />
                  <span>
                    Include demo catalogue
                    <span className="mt-0.5 block text-[10.5px] leading-snug">Sample prices, always labelled. Off by default.</span>
                  </span>
                </label>
              </FilterBlock>

              <FilterBlock title="Price range">
                <div className="space-y-2">
                  <input
                    type="number"
                    min={0}
                    placeholder="Max total (₹)"
                    value={maxPrice ?? ''}
                    onChange={(e) => setMaxPrice(e.target.value ? Number(e.target.value) : null)}
                    className={`${inputClass} h-9 text-[12.5px]`}
                  />
                  <label className="flex cursor-pointer items-center gap-2 text-[12.5px] text-muted">
                    <input
                      type="checkbox"
                      checked={inStockOnly}
                      onChange={(e) => setInStockOnly(e.target.checked)}
                      className="h-3.5 w-3.5 accent-[#494E37]"
                    />
                    In stock only
                  </label>
                </div>
              </FilterBlock>

              {activeFilterCount > 0 && (
                <div className="p-4">
                  <button
                    onClick={() => {
                      setBrands([]);
                      setPlatforms([]);
                      setCategory('all');
                      setMaxPrice(null);
                      setInStockOnly(true);
                      setBrandScope('top3');
                    }}
                    className="text-[12px] text-forest underline decoration-line underline-offset-4"
                  >
                    Reset all filters
                  </button>
                </div>
              )}
            </div>
          </div>
        </aside>

        {/* results */}
        <div>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-[12.5px] text-muted">
              {loading ? 'Searching…' : `${filtered.length} product${filtered.length === 1 ? '' : 's'} found`}
              {budget !== null && <span className="ml-2 text-[11px] text-forest">· budget {inr(budget)}</span>}
              {data?.incomplete && <span className="ml-2 text-[11px] text-[#8A6321]">· incomplete comparison</span>}
              {scopeBrands.length > 0 && (
                <span className="ml-2 text-[11px] text-muted">· top 3 brands: {scopeBrands.join(', ')}</span>
              )}
            </p>
            <label className="flex items-center gap-2 text-[12px] text-muted">
              Sort
              <select value={sort} onChange={(e) => setSort(e.target.value)} className={`${inputClass} h-9 w-auto pr-7 text-[12px]`}>
                {SORTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {data?.notices.map((n) => (
            <div key={n} className="mb-3">
              <Notice tone="amber">{n}</Notice>
            </div>
          ))}

          {loading && !data && <Spinner label="Retrieving products for this mode…" />}
          {error && (
            <Notice tone="amber" title="Search failed">
              {error} The other parts of the app keep working. Try again, or switch mode.
            </Notice>
          )}

          {!loading && data && filtered.length === 0 && (
            <EmptyState title="No products match yet">
              {queryParam
                ? 'Try a shorter term or a brand. Live prices come from Open Prices, a real record of prices seen in shops. Nothing is simulated.'
                : 'Enter a product, brand or budget to start a comparison.'}
            </EmptyState>
          )}

          <div className="space-y-4">
            {filtered.map((r) => (
              <ResultCard key={r.product.id} result={r} onCompare={recordComparison} />
            ))}
          </div>

          {data && data.results.length > 0 && (
            <div className="surface mt-6 p-4">
              <p className="mb-3 flex items-center gap-2 text-[12px] font-medium">
                <Info size={13} className="text-forest" /> Source status for this search
              </p>
              <div className="flex flex-wrap gap-2">
                {data.providers.map((p) => (
                  <Badge
                    key={String(p.retailerId)}
                    tone={p.retailerId === 'sample' ? 'amber' : p.status === 'connected' ? 'olive' : 'neutral'}
                    title={p.error ?? ''}
                  >
                    {p.retailerName}: {p.retailerId === 'sample' ? `sample · ${p.offers} offers` : p.status.replace(/_/g, ' ')}
                  </Badge>
                ))}
              </div>
              <Link to="/admin" className="mt-3 inline-flex items-center gap-1 text-[12px] text-forest">
                Integration dashboard <ArrowUpRight size={12} />
              </Link>
            </div>
          )}
        </div>
      </div>
      )}
    </div>
  );
}

function FilterBlock({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="p-4">
      <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.12em] text-muted">{title}</p>
      {children}
    </div>
  );
}

function ResultCard({ result, onCompare }: { result: ProductResult; onCompare: () => void }) {
  const [open, setOpen] = useState(false);
  const { addItem, toggleFavourite, favourites, basket, setQty, recordSaving } = useApp();
  const inBasket = basket.find((b) => b.productId === result.product.id);
  const sortedOffers = [...result.offers].sort((a, b) => {
    const av = a.price === null || a.availability === 'out_of_stock' ? 1 : 0;
    const bv = b.price === null || b.availability === 'out_of_stock' ? 1 : 0;
    if (av !== bv) return av - bv;
    return (a.total ?? 1e9) - (b.total ?? 1e9);
  });
  const best = sortedOffers[0];
  const spread = result.lowestTotal !== null && result.highestTotal !== null ? result.highestTotal - result.lowestTotal : 0;

  return (
    <Card className="card-hover overflow-hidden">
      <div className="flex gap-3 p-4 sm:grid sm:grid-cols-[104px_1fr] sm:gap-4 sm:p-5">
        <Link to={`/product/${result.product.id}`} className="shrink-0">
          <ProductTile
            brand={result.product.brand}
            name={result.product.name}
            imageUrl={result.product.imageUrl}
            className="h-16 w-16 sm:h-[104px] sm:w-[104px]"
          />
        </Link>
        <div className="min-w-0">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] uppercase tracking-[0.12em] text-muted">{result.product.brand}</span>
                <span className="text-[11px] text-line">/</span>
                <span className="text-[11px] text-muted">{result.product.category}</span>
              </div>
              <Link to={`/product/${result.product.id}`} className="mt-1 block">
                <h3 className="text-[17px] leading-snug hover:text-forest sm:text-[19px]">{result.product.name}</h3>
              </Link>
              <p className="mt-0.5 text-[12px] text-muted">Variant: {result.product.variant}</p>
            </div>
            <div className="text-right">
              <p className="eyebrow">Best total</p>
              <p className="mt-0.5 font-serif text-[24px] leading-none text-forest">{inr(result.lowestTotal)}</p>
              {spread > 0 && <p className="mt-1 text-[11px] text-muted">Save up to {inr(spread)}</p>}
            </div>
          </div>

          {best && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Badge tone="sand">{best.retailerName}</Badge>
              <ProvenanceBadge provenance={best.provenance} at={best.retrievedAt} />
              <AvailabilityBadge value={best.availability} />
              {best.discountPct !== null && best.discountPct > 0 && <Badge tone="olive">{best.discountPct}% off MRP</Badge>}
              <span className="text-[11.5px] text-muted">Updated {when(best.retrievedAt)}</span>
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-2">
            {inBasket ? (
              <div className="flex items-center gap-1 rounded-full border border-line bg-sand p-1">
                <button onClick={() => setQty(result.product.id, inBasket.qty - 1)} aria-label="Decrease quantity" className="grid h-7 w-7 place-items-center rounded-full bg-card">
                  <Minus size={12} />
                </button>
                <span className="min-w-6 text-center text-[12.5px]">{inBasket.qty}</span>
                <button onClick={() => setQty(result.product.id, inBasket.qty + 1)} aria-label="Increase quantity" className="grid h-7 w-7 place-items-center rounded-full bg-card">
                  <Plus size={12} />
                </button>
              </div>
            ) : (
              <Button size="sm" variant="outline" onClick={() => addItem(result.product.id)}>
                <Plus size={13} /> Add to basket
              </Button>
            )}
            <Button size="sm" variant="ghost" onClick={() => setOpen((v) => !v)}>
              {open ? 'Hide offers' : `Compare ${result.offers.length} offers`}
              <ChevronDown size={13} className={open ? 'rotate-180 transition-transform' : 'transition-transform'} />
            </Button>
            <Link
              to="/basket"
              className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-2 text-[12px] text-muted hover:text-forest"
              onClick={() => {
                if (!inBasket) addItem(result.product.id);
                if (result.lowestTotal !== null && result.highestTotal !== null) {
                  const saved = result.highestTotal - result.lowestTotal;
                  if (saved > 0) recordSaving({ label: result.product.name, saved, detail: `Best total ${inr(result.lowestTotal)} instead of ${inr(result.highestTotal)}` });
                }
                onCompare();
              }}
            >
              <ShoppingBag size={13} /> Basket it
            </Link>
            <button
              onClick={() => toggleFavourite(result.product.id)}
              aria-label={favourites.includes(result.product.id) ? 'Remove from favourites' : 'Save to favourites'}
              className={`ml-auto grid h-9 w-9 place-items-center rounded-full border transition-colors ${
                favourites.includes(result.product.id) ? 'border-olive bg-[#EFF1E7] text-forest' : 'border-line bg-card text-muted hover:text-ink'
              }`}
            >
              <Heart size={14} fill={favourites.includes(result.product.id) ? '#494E37' : 'none'} />
            </button>
          </div>
        </div>
      </div>

      {open && (
        <div className="border-t border-line bg-sand/40 px-4 py-4 sm:px-5">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] border-collapse text-left">
              <thead>
                <tr className="text-[10.5px] uppercase tracking-[0.1em] text-muted">
                  <th className="pb-2 pr-3 font-medium">Retailer</th>
                  <th className="pb-2 pr-3 font-medium">Price</th>
                  <th className="pb-2 pr-3 font-medium">Delivery</th>
                  <th className="pb-2 pr-3 font-medium">Platform</th>
                  <th className="pb-2 pr-3 font-medium">Total</th>
                  <th className="pb-2 pr-3 font-medium">Delivery time</th>
                  <th className="pb-2 pr-3 font-medium">Status</th>
                  <th className="pb-2 font-medium">Source</th>
                </tr>
              </thead>
              <tbody>
                {sortedOffers.map((o: Offer) => (
                  <tr key={o.id} className="border-t border-line/70 text-[12.5px]">
                    <td className="py-2.5 pr-3 font-medium">{o.retailerName}</td>
                    <td className="py-2.5 pr-3">{o.price === null ? <span className="text-muted">Not provided</span> : inr(o.price)}</td>
                    <td className="py-2.5 pr-3">{o.deliveryFee === null ? <span className="text-muted">Not provided</span> : inr(o.deliveryFee)}</td>
                    <td className="py-2.5 pr-3">{o.platformFee === null ? <span className="text-muted">Not provided</span> : inr(o.platformFee)}</td>
                    <td className="py-2.5 pr-3 font-medium text-forest">{inr(o.total)}</td>
                    <td className="py-2.5 pr-3 text-muted">{eta(o.etaMinutes)}</td>
                    <td className="py-2.5 pr-3"><AvailabilityBadge value={o.availability} /></td>
                    <td className="py-2.5">
                      {o.url ? (
                        <a href={o.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-forest hover:underline">
                          Open <ArrowUpRight size={12} />
                        </a>
                      ) : (
                        <span className="text-muted">No link</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-muted">
            Totals include the retrieved price, delivery fee and platform fee. “Not provided” means the source did not
            return that value. PricePulse never estimates a missing fee, delivery time or discount.
          </p>
        </div>
      )}
    </Card>
  );
}
