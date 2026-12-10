import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, ArrowUpRight, Bike, Check, Clock3, Info, Minus, Plus, Search as SearchIcon,
  SplitSquareHorizontal, Store, Trash2, Wallet,
} from 'lucide-react';
import { api } from '../lib/api';
import type { Mode, OptimiseResponse, Priority, ProductResult, StorePlan, SplitPlan } from '../lib/types';
import { useApp } from '../lib/store';
import {
  Badge, Button, ButtonLink, Card, EmptyState, Notice, ProductTile,
  ProvenanceBadge, Spinner, inputClass,
} from '../components/ui';
import { eta, inr } from '../lib/format';

const PRIORITIES: { id: Priority; label: string; hint: string }[] = [
  { id: 'balanced', label: 'Balanced', hint: 'Price, speed and order count together' },
  { id: 'cheapest', label: 'Cheapest', hint: 'Lowest payable total, even with extra orders' },
  { id: 'fastest', label: 'Fastest', hint: 'Shortest delivery time' },
  { id: 'convenience', label: 'Convenience', hint: 'Fewest orders for a fair price' },
];

const SAMPLE_QUICK = ['amul-milk-500', 'britannia-bread-400', 'eggs-6', 'amul-butter-100', 'maggi-70'];

export default function BasketPage() {
  const mode: Mode = 'quick';
  const {
    basket, budget, setBudget, priority, setPriority,
    addItem, setQty, removeItem, clearBasket, saveBasket, savedBaskets, loadBasket, deleteBasket, recordSaving,
    demo, setDemo,
  } = useApp();

  const [res, setRes] = useState<OptimiseResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [suggestions, setSuggestions] = useState<ProductResult[]>([]);
  const [budgetDraft, setBudgetDraft] = useState(budget ? String(budget) : '');
  const [saveName, setSaveName] = useState('');
  const [showSave, setShowSave] = useState(false);
  const [loadingLive, setLoadingLive] = useState(false);
  const [liveError, setLiveError] = useState('');
  const decisionRef = useRef<HTMLDivElement>(null);

  const itemsKey = useMemo(() => JSON.stringify(basket), [basket]);

  useEffect(() => {
    if (!basket.length) {
      setRes(null);
      return;
    }
    const t = setTimeout(() => {
      setLoading(true);
      setError('');
      api
        .optimise({ items: basket, mode, priority, budget, demo })
        .then(setRes)
        .catch((e: unknown) => setError(e instanceof Error ? e.message : 'Optimisation failed.'))
        .finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itemsKey, mode, priority, budget, demo]);

  useEffect(() => {
    if (!q.trim()) {
      setSuggestions([]);
      return;
    }
    const t = setTimeout(() => {
      api.search({ q, mode, sort: 'lowest', demo }).then((r) => setSuggestions(r.results.slice(0, 5))).catch(() => setSuggestions([]));
    }, 250);
    return () => clearTimeout(t);
  }, [q, mode, demo]);

  const loadLiveBasket = async () => {
    setLoadingLive(true);
    setLiveError('');
    try {
      const r = await api.search({ q: '', mode: 'quick', demo: false });
      const byStore = new Map<string, { name: string; ids: string[] }>();
      for (const res of r.results) {
        for (const o of res.offers) {
          const entry = byStore.get(o.retailerId) ?? { name: o.retailerName, ids: [] };
          if (!entry.ids.includes(res.product.id)) entry.ids.push(res.product.id);
          byStore.set(o.retailerId, entry);
        }
      }
      const best = [...byStore.values()].sort((a, b) => b.ids.length - a.ids.length)[0];
      if (!best || best.ids.length < 2) {
        setLiveError('The live dataset does not have two products from one store right now. Add items one by one.');
        return;
      }
      best.ids.slice(0, 5).forEach((id) => addItem(id));
    } catch (e) {
      setLiveError(e instanceof Error ? e.message : 'Could not load a live basket.');
    } finally {
      setLoadingLive(false);
    }
  };

  const decide = () => {
    if (!res) return;
    recordSaving({
      label: 'Basket decision',
      saved: res.split ? res.split.savingsVsOneStore : 0,
      detail: res.recommended.reason,
    });
    decisionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const oneStore = res?.oneStore ?? null;
  const split = res?.split ?? null;
  const alternative = res?.oneStoreOptions.find((p) => p.retailerId !== oneStore?.retailerId) ?? null;

  return (
    <div className="container-page py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Smart Basket</p>
          <h1 className="mt-1.5 text-[28px] leading-tight sm:text-[36px]">One list. Every store compared.</h1>
          <p className="mt-2 max-w-xl text-[13.5px] leading-relaxed text-muted">
            Add products, set a budget, then let PricePulse find the cheapest single store and the cheapest split
            basket — with every delivery and platform fee included.
          </p>
        </div>
      </div>

      <div className="mt-7 grid gap-6 lg:grid-cols-[1fr_1.15fr] lg:items-start">
        {/* ---------------- left: items ---------------- */}
        <div className="space-y-4">
          <Card className="p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[13px] font-medium">Your basket · {basket.reduce((n, b) => n + b.qty, 0)} items</p>
              {basket.length > 0 && (
                <button onClick={clearBasket} className="text-[11.5px] text-muted underline decoration-line underline-offset-4 hover:text-ink">
                  Clear all
                </button>
              )}
            </div>

            <div className="mt-3 flex items-center gap-2 rounded-xl border border-line bg-sand px-3">
              <SearchIcon size={15} className="text-muted" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={mode === 'quick' ? 'Add groceries — milk, bread, eggs…' : 'Add a product to compare…'}
                aria-label="Add product to basket"
                className="h-10 w-full bg-transparent text-[13px] outline-none placeholder:text-muted/80"
              />
            </div>

            {suggestions.length > 0 && (
              <div className="mt-2 divide-y divide-line rounded-xl border border-line">
                {suggestions.map((s) => (
                  <button
                    key={s.product.id}
                    onClick={() => {
                      addItem(s.product.id);
                      setQ('');
                    }}
                    className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left hover:bg-sand"
                  >
                    <ProductTile
                      brand={s.product.brand}
                      name={s.product.name}
                      imageUrl={s.product.imageUrl}
                      className="h-10 w-10 shrink-0"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[12.5px]">{s.product.name}</span>
                      <span className="block truncate text-[11px] text-muted">{s.product.variant}</span>
                    </span>
                    <span className="shrink-0 text-[12px] text-forest">{inr(s.lowestTotal)}</span>
                  </button>
                ))}
              </div>
            )}

            {basket.length === 0 ? (
              <div className="mt-4 rounded-xl border border-dashed border-line p-6 text-center">
                <p className="text-[13px] text-muted">Your basket is empty.</p>
                <div className="mt-3 flex flex-wrap justify-center gap-2">
                  <Button size="sm" variant="outline" onClick={() => void loadLiveBasket()} disabled={loadingLive}>
                    <Bike size={13} /> {loadingLive ? 'Finding a real basket…' : 'Load a real grocery basket'}
                  </Button>
                  {demo && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => SAMPLE_QUICK.forEach((id) => addItem(id))}
                    >
                      Load demo basket
                    </Button>
                  )}
                  <ButtonLink to="/search" size="sm" variant="ghost">Browse products</ButtonLink>
                </div>
                {liveError && <p className="mt-2 text-[11px] text-[#8C3F2C]">{liveError}</p>}
              </div>
            ) : (
              <ul className="mt-3 divide-y divide-line">
                {basket.map((b) => {
                  const line = res?.lines.find((l) => l.productId === b.productId);
                  return (
                    <li key={b.productId} className="flex items-center gap-3 py-3">
                      <ProductTile
                        brand={line?.product.brand ?? 'PP'}
                        name={line?.product.name ?? b.productId}
                        imageUrl={line?.product.imageUrl}
                        className="h-11 w-11 shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <Link to={`/product/${b.productId}`} className="block truncate text-[13px] hover:text-forest">
                          {line?.product.name ?? b.productId}
                        </Link>
                        <p className="truncate text-[11px] text-muted">{line?.product.variant}</p>
                      </div>
                      <div className="flex items-center gap-1 rounded-full border border-line bg-sand p-0.5">
                        <button onClick={() => setQty(b.productId, b.qty - 1)} aria-label="Decrease" className="grid h-7 w-7 place-items-center rounded-full bg-card">
                          <Minus size={11} />
                        </button>
                        <span className="min-w-5 text-center text-[12px]">{b.qty}</span>
                        <button onClick={() => setQty(b.productId, b.qty + 1)} aria-label="Increase" className="grid h-7 w-7 place-items-center rounded-full bg-card">
                          <Plus size={11} />
                        </button>
                      </div>
                      <button onClick={() => removeItem(b.productId)} aria-label="Remove item" className="text-muted hover:text-[#8C3F2C]">
                        <Trash2 size={14} />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          <Card className="p-4 sm:p-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="budget" className="mb-1.5 block text-[12px] font-medium text-muted">Shopping budget (₹)</label>
                <input
                  id="budget"
                  inputMode="numeric"
                  value={budgetDraft}
                  onChange={(e) => setBudgetDraft(e.target.value.replace(/[^\d]/g, ''))}
                  onBlur={() => setBudget(budgetDraft ? Number(budgetDraft) : null)}
                  onKeyDown={(e) => e.key === 'Enter' && setBudget(budgetDraft ? Number(budgetDraft) : null)}
                  placeholder="e.g. 1000"
                  className="h-10 w-full rounded-xl border border-line bg-card px-3 text-[13px] outline-none focus:border-olive"
                />
              </div>
              <div className="sm:pt-6">
                <p className="text-[11.5px] leading-relaxed text-muted">
                  The budget check compares your recommended payable total, including delivery and platform fees.
                </p>
              </div>
            </div>

            <p className="mt-4 mb-2 text-[12px] font-medium text-muted">What should PricePulse optimise for?</p>
            <div className="grid grid-cols-2 gap-2">
              {PRIORITIES.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setPriority(p.id)}
                  className={`rounded-xl border p-3 text-left transition-colors ${
                    priority === p.id ? 'border-olive bg-[#EFF1E7]' : 'border-line bg-card hover:border-[#CFC4B3]'
                  }`}
                >
                  <span className="flex items-center justify-between text-[12.5px] font-medium">
                    {p.label}
                    {priority === p.id && <Check size={12} className="text-forest" />}
                  </span>
                  <span className="mt-0.5 block text-[10.5px] leading-snug text-muted">{p.hint}</span>
                </button>
              ))}
            </div>

            <Button className="mt-4 w-full" size="lg" onClick={decide} disabled={!res || loading}>
              Let PricePulse decide <ArrowRight size={16} />
            </Button>
          </Card>

          <Card className="p-4">
            <div className="flex items-center justify-between">
              <p className="text-[12.5px] font-medium">Saved baskets</p>
              <button onClick={() => setShowSave((v) => !v)} className="text-[11.5px] text-forest">Save this basket</button>
            </div>
            {showSave && (
              <div className="mt-2 flex gap-2">
                <input value={saveName} onChange={(e) => setSaveName(e.target.value)} placeholder="Basket name" className={`${inputClass} h-9 text-[12.5px]`} />
                <Button
                  size="sm"
                  variant="outline"
                  disabled={!saveName.trim() || !basket.length}
                  onClick={() => {
                    saveBasket(saveName.trim());
                    setSaveName('');
                    setShowSave(false);
                  }}
                >
                  Save
                </Button>
              </div>
            )}
            {savedBaskets.length === 0 ? (
              <p className="mt-2 text-[11.5px] text-muted">No saved baskets yet. They are stored on this device.</p>
            ) : (
              <ul className="mt-2 divide-y divide-line">
                {savedBaskets.map((b) => (
                  <li key={b.id} className="flex items-center justify-between gap-2 py-2">
                    <div className="min-w-0">
                      <p className="truncate text-[12.5px]">{b.name}</p>
                      <p className="text-[10.5px] text-muted">{b.items.length} products · {b.mode === 'quick' ? 'Quick commerce' : 'E-commerce'}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2 text-[11.5px]">
                      <button onClick={() => loadBasket(b.id)} className="text-forest">Load</button>
                      <button onClick={() => deleteBasket(b.id)} aria-label="Delete saved basket" className="text-muted hover:text-[#8C3F2C]">
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        {/* ---------------- right: results ---------------- */}
        <div ref={decisionRef} className="space-y-4">
          {loading && <Spinner label="Pricing the basket across stores…" />}
          {error && <Notice tone="amber" title="Could not optimise this basket">{error}</Notice>}

          {!basket.length && (
            <EmptyState
              title="Your Smart Basket is waiting"
              action={<ButtonLink to="/search" size="sm" variant="outline">Find products</ButtonLink>}
            >
              Add products to see a one-store total and a split-basket total side by side. PricePulse includes delivery
              and platform fees before it recommends anything.
            </EmptyState>
          )}

          {res && basket.length > 0 && (
            <>
              {res.notices.map((n) => (
                <Notice key={n} tone="amber">{n}</Notice>
              ))}

              {/* recommendation */}
              <Card className="overflow-hidden border-[#CBD1B8]">
                <div className="border-b border-line bg-[#F0F2E8] px-5 py-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="grid h-8 w-8 place-items-center rounded-full bg-forest text-sand">
                        <Wallet size={14} />
                      </span>
                      <div>
                        <p className="eyebrow">PricePulse recommends</p>
                        <p className="text-[13.5px] font-medium">
                          {res.recommended.kind === 'one_store' ? 'One store' : res.recommended.kind === 'split' ? 'Split basket' : 'No complete option'}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-serif text-[28px] leading-none text-forest">{inr(res.recommended.total)}</p>
                      <p className="mt-1 text-[11px] text-muted">
                        {res.priority === 'balanced' ? 'Balanced' : res.priority === 'cheapest' ? 'Cheapest' : res.priority === 'fastest' ? 'Fastest' : 'Convenience'} priority
                      </p>
                    </div>
                  </div>
                </div>
                <div className="px-5 py-4">
                  <p className="text-[13px] leading-relaxed">{res.recommended.reason}</p>
                  {res.budget !== null && res.withinBudget !== null && (
                    <div className="mt-3">
                      <Badge tone={res.withinBudget ? 'olive' : 'red'}>
                        {res.withinBudget ? `Within your ${inr(res.budget)} budget` : `Above your ${inr(res.budget)} budget`}
                      </Badge>
                    </div>
                  )}
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Link to="/dashboard" className="inline-flex items-center gap-1 rounded-full border border-line px-3 py-2 text-[12px] text-muted hover:text-forest">
                      See savings dashboard
                    </Link>
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-full px-2 py-2 text-[11.5px] text-muted">
                      <input type="checkbox" checked={demo} onChange={(e) => setDemo(e.target.checked)} className="h-3.5 w-3.5 accent-[#494E37]" />
                      Include demo catalogue
                    </label>
                  </div>
                </div>
              </Card>

              {/* strategy cards */}
              <div className="grid gap-4 sm:grid-cols-2">
                <PlanCard title="Cheapest one store" icon={Store} plan={oneStore} kind="one" recommended={res.recommended.kind === 'one_store'} />
                <PlanCard title="Cheapest split basket" icon={SplitSquareHorizontal} plan={split} kind="split" recommended={res.recommended.kind === 'split'} oneStoreTotal={oneStore?.total ?? null} />
              </div>

              {oneStore && (
                <Card className="p-4 sm:p-5">
                  <p className="eyebrow">One-store comparison</p>
                  <div className="mt-2 divide-y divide-line">
                    {res.oneStoreOptions.map((p) => (
                      <div key={p.retailerId} className="flex items-center justify-between gap-3 py-2.5">
                        <span className="text-[12.5px]">{p.retailerName}</span>
                        <span className="flex items-center gap-3 text-[12.5px]">
                          <span className="text-muted">{eta(p.etaMinutes)}</span>
                          <span className={p.retailerId === oneStore.retailerId ? 'font-semibold text-forest' : ''}>{inr(p.total)}</span>
                        </span>
                      </div>
                    ))}
                  </div>
                  <p className="mt-2 text-[11px] leading-relaxed text-muted">
                    Each option covers the complete basket. A retailer appears here only if it can fulfil every item in
                    stock, with all fees included.
                  </p>
                </Card>
              )}

              {res.recommended.kind === 'split' && split && (
                <Card className="p-4 sm:p-5">
                  <p className="eyebrow">Your split basket, order by order</p>
                  <div className="mt-3 space-y-3">
                    {split.orders.map((o) => <OrderBlock key={o.retailerId} plan={o} />)}
                  </div>
                  <div className="mt-3 rounded-xl border border-line bg-sand p-3 text-[12px]">
                    <div className="flex justify-between py-0.5"><span className="text-muted">Items</span><span>{inr(split.subtotal)}</span></div>
                    <div className="flex justify-between py-0.5"><span className="text-muted">Delivery ({split.orderCount} orders)</span><span>{inr(split.deliveryFee)}</span></div>
                    <div className="flex justify-between py-0.5"><span className="text-muted">Platform fees</span><span>{inr(split.platformFee)}</span></div>
                    <div className="mt-1 flex justify-between border-t border-line pt-1.5 font-medium"><span>Combined total</span><span className="text-forest">{inr(split.total)}</span></div>
                    {oneStore && <div className="mt-1 flex justify-between text-[11.5px] text-forest"><span>Saving vs one store</span><span>{inr(Math.max(0, oneStore.total - split.total))}</span></div>}
                  </div>
                </Card>
              )}

              {res.recommended.kind === 'one_store' && oneStore && (
                <Card className="p-4 sm:p-5">
                  <p className="eyebrow">Basket detail · {oneStore.retailerName}</p>
                  <div className="mt-3">
                    <OrderBlock plan={oneStore} />
                  </div>
                  <p className="mt-3 text-[11.5px] leading-relaxed text-muted">
                    Delivery {inr(oneStore.deliveryFee)} and platform fee {inr(oneStore.platformFee)} are included. A split
                    was {split ? 'cheaper on paper, but the recommendation still favours one order under your priority' : 'not cheaper after extra fees, or not possible with available stock'}.
                  </p>
                </Card>
              )}

              {alternative && (
                <Card className="p-4 sm:p-5">
                  <p className="eyebrow">Runner-up single store</p>
                  <div className="mt-2 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-[13px] font-medium">{alternative.retailerName}</p>
                      <p className="text-[11.5px] text-muted">{eta(alternative.etaMinutes)} · {alternative.lines.length} items</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[14px]">{inr(alternative.total)}</p>
                      <p className="text-[11px] text-muted">+{inr(alternative.total - (oneStore?.total ?? alternative.total))} vs cheapest</p>
                    </div>
                  </div>
                </Card>
              )}

              <Notice>
                <span className="flex items-start gap-2">
                  <Info size={13} className="mt-0.5 shrink-0" />
                  How totals are built: product price × quantity, plus one delivery fee and one platform fee per order,
                  using the retailer's known thresholds. Free-delivery thresholds are applied to the order subtotal. No
                  fee is estimated; if a retailer does not provide one, it stays out of the total and the comparison is
                  marked incomplete.
                </span>
              </Notice>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function PlanCard({
  title, icon: Icon, plan, kind, recommended, oneStoreTotal,
}: {
  title: string;
  icon: typeof Store;
  plan: StorePlan | SplitPlan | null;
  kind: 'one' | 'split';
  recommended: boolean;
  oneStoreTotal?: number | null;
}) {
  if (!plan) {
    return (
      <Card className="p-4 opacity-80">
        <div className="flex items-center gap-2 text-[12px] font-medium text-muted">
          <Icon size={13} /> {title}
        </div>
        <p className="mt-3 font-serif text-[22px] leading-none text-muted">Not available</p>
        <p className="mt-2 text-[11.5px] leading-relaxed text-muted">
          {kind === 'one'
            ? 'No single retailer can fulfil the complete basket with available stock and verified prices.'
            : 'A split does not beat the one-store total once the extra delivery and platform fees are included.'}
        </p>
      </Card>
    );
  }
  const isSplit = kind === 'split';
  const orders = isSplit ? (plan as SplitPlan).orderCount : 1;
  const savings = isSplit ? Math.max(0, (oneStoreTotal ?? 0) - plan.total) : 0;
  return (
    <Card className={`p-4 ${recommended ? 'border-olive' : ''}`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-[12px] font-medium">
          <Icon size={13} /> {title}
        </div>
        {recommended && <Badge tone="olive">Chosen</Badge>}
      </div>
      <p className={`mt-3 font-serif text-[26px] leading-none ${recommended ? 'text-forest' : ''}`}>{inr(plan.total)}</p>
      <p className="mt-1 text-[11.5px] text-muted">
        {isSplit ? (plan as SplitPlan).orders.map((o) => o.retailerName).join(' + ') : (plan as StorePlan).retailerName}
        {' · '}{orders} order{orders > 1 ? 's' : ''} · {eta(plan.etaMinutes)}
      </p>
      <ul className="mt-3 space-y-1 text-[11.5px] text-muted">
        <li className="flex justify-between"><span>Items</span><span>{inr(plan.subtotal)}</span></li>
        <li className="flex justify-between"><span>Delivery</span><span>{inr(plan.deliveryFee)}</span></li>
        <li className="flex justify-between"><span>Platform fees</span><span>{inr(plan.platformFee)}</span></li>
      </ul>
      {savings > 0 && <p className="mt-2 text-[11.5px] font-medium text-forest">Saves {inr(savings)} vs one store</p>}
      <div className="mt-3 flex items-center gap-2">
        <ProvenanceBadge provenance={isSplit ? (plan as SplitPlan).orders[0].provenance : (plan as StorePlan).provenance} />
        {isSplit ? (
          <span className="text-[11px] text-muted">{orders} separate orders</span>
        ) : (
          <span className="flex items-center gap-1 text-[11px] text-muted"><Clock3 size={10} /> {eta(plan.etaMinutes)}</span>
        )}
      </div>
    </Card>
  );
}

function OrderBlock({ plan }: { plan: StorePlan }) {
  return (
    <div className="rounded-xl border border-line bg-card p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[12.5px] font-medium">{plan.retailerName}</p>
        <p className="text-[12px] text-forest">{inr(plan.total)}</p>
      </div>
      <ul className="mt-2 space-y-1.5">
        {plan.lines.map((l) => (
          <li key={l.productId} className="flex items-start justify-between gap-3 text-[11.5px]">
            <span className="min-w-0">
              <span className="block truncate">{l.name}</span>
              <span className="block truncate text-[10.5px] text-muted">{l.variant} · qty {l.qty}{l.availability === 'low_stock' ? ' · low stock' : ''}</span>
            </span>
            <span className="flex shrink-0 items-center gap-2">
              {l.url && (
                <a href={l.url} target="_blank" rel="noopener noreferrer" aria-label={`Open ${l.name} at ${plan.retailerName}`} className="text-forest">
                  <ArrowUpRight size={11} />
                </a>
              )}
              {inr(l.lineTotal)}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-2 border-t border-line pt-1.5 text-[10.5px] text-muted">
        Items {inr(plan.subtotal)} · delivery {inr(plan.deliveryFee)} · platform {inr(plan.platformFee)}
      </p>
    </div>
  );
}
