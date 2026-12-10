import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Eye, Heart, Minus, Plus, Search as SearchIcon, TrendingDown, Wallet } from 'lucide-react';
import { api } from '../lib/api';
import { useApp, totalSavings } from '../lib/store';
import { Badge, ButtonLink, Card, EmptyState, Notice, ProductTile } from '../components/ui';
import { inr, when } from '../lib/format';

export default function DashboardPage() {
  const {
    savings, comparisons, recentSearches, savedBaskets, favourites, watched, basket,
    loadBasket, deleteBasket, toggleFavourite, toggleWatch, setQty,
  } = useApp();
  const [favInfo, setFavInfo] = useState<{ id: string; name: string; variant: string; brand: string; price: number | null }[]>([]);
  const [names, setNames] = useState<Record<string, string>>({});

  useEffect(() => {
    let alive = true;
    Promise.all(
      favourites.slice(0, 8).map((id) =>
        api
          .product(id)
          .then((r) => ({ id, name: r.result.product.name, variant: r.result.product.variant, brand: r.result.product.brand, price: r.result.lowestTotal }))
          .catch(() => null),
      ),
    ).then((rows) => {
      if (alive) setFavInfo(rows.filter(Boolean) as typeof favInfo);
    });
    return () => {
      alive = false;
    };
  }, [favourites]);

  useEffect(() => {
    let alive = true;
    basket.forEach((b) => {
      if (names[b.productId]) return;
      api
        .product(b.productId)
        .then((r) => alive && setNames((m) => ({ ...m, [b.productId]: r.result.product.name })))
        .catch(() => undefined);
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [basket]);

  const saved = totalSavings(savings);

  return (
    <div className="container-page py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Savings dashboard</p>
          <h1 className="mt-1.5 text-[28px] leading-tight sm:text-[36px]">Your shopping, on the record.</h1>
          <p className="mt-2 max-w-xl text-[13.5px] leading-relaxed text-muted">
            This dashboard runs on your device. Guest mode keeps your searches, baskets and savings in local storage
            until you choose to create an account.
          </p>
        </div>
        <ButtonLink to="/signin" variant="outline" size="md">Account settings</ButtonLink>
      </div>

      <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat icon={Wallet} label="Estimated savings" value={inr(saved)} sub={`${savings.length} tracked decisions`} accent />
        <Stat icon={SearchIcon} label="Comparisons" value={String(comparisons)} sub="Unique product comparisons" />
        <Stat icon={Bookmark} label="Saved baskets" value={String(savedBaskets.length)} sub="Stored on this device" />
        <Stat icon={Eye} label="Watched products" value={String(watched.length)} sub="Price watchers active" />
      </div>

      <div className="mt-4">
        <Notice>
          How savings are calculated: when you act on a comparison, PricePulse records the difference between the
          highest verified total payable and the total you chose — including delivery and platform fees. It never counts
          an unverified “discount” as a saving, and it never invents a reference price. Sample-mode savings are based on
          the demo catalogue.
        </Notice>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.15fr_1fr]">
        <div className="space-y-4">
          <Card className="p-5">
            <div className="flex items-center justify-between">
              <p className="eyebrow">Recent searches</p>
              <Link to="/search" className="text-[11.5px] text-forest">Search again</Link>
            </div>
            {recentSearches.length === 0 ? (
              <p className="mt-3 text-[12.5px] text-muted">No searches yet. Your last 12 searches appear here.</p>
            ) : (
              <ul className="mt-2 divide-y divide-line">
                {recentSearches.map((s) => (
                  <li key={`${s.query}-${s.at}`} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <Link to={`/search?mode=${s.mode}&q=${encodeURIComponent(s.query)}`} className="block truncate text-[12.5px] hover:text-forest">
                        {s.query}
                      </Link>
                      <p className="text-[10.5px] text-muted">{s.mode === 'quick' ? 'Quick commerce' : 'E-commerce'} · {s.resultCount} results · {when(s.at)}</p>
                    </div>
                    <span className="text-[11px] text-muted">{when(s.at)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="p-5">
            <p className="eyebrow">Recent savings</p>
            {savings.length === 0 ? (
              <p className="mt-3 text-[12.5px] text-muted">
                No savings recorded yet. Compare a product and choose an offer, or run a basket decision.
              </p>
            ) : (
              <ul className="mt-2 divide-y divide-line">
                {savings.slice(0, 8).map((s) => (
                  <li key={s.id} className="flex items-start justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-[12.5px]">{s.label}</p>
                      <p className="truncate text-[10.5px] text-muted">{s.detail}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[12.5px] font-medium text-forest">{s.saved > 0 ? inr(s.saved) : '—'}</p>
                      <p className="text-[10px] text-muted">{when(s.at)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="p-5">
            <p className="eyebrow">Recent recommendation</p>
            {savings.find((s) => s.label === 'Basket decision') ? (
              <div className="mt-2">
                <p className="text-[13px] leading-relaxed">{savings.find((s) => s.label === 'Basket decision')!.detail}</p>
                <Link to="/basket" className="mt-2 inline-block text-[11.5px] text-forest">Open Smart Basket →</Link>
              </div>
            ) : (
              <p className="mt-3 text-[12.5px] text-muted">No basket recommendation yet.</p>
            )}
          </Card>
        </div>

        <div className="space-y-4">
          <Card className="p-5">
            <div className="flex items-center justify-between">
              <p className="eyebrow">Current basket</p>
              <Link to="/basket" className="text-[11.5px] text-forest">Open</Link>
            </div>
            {basket.length === 0 ? (
              <p className="mt-3 text-[12.5px] text-muted">Your basket is empty.</p>
            ) : (
              <ul className="mt-2 divide-y divide-line">
                {basket.map((b) => (
                  <li key={b.productId} className="flex items-center justify-between gap-2 py-2">
                    <Link to={`/product/${b.productId}`} className="min-w-0 truncate text-[12px] hover:text-forest">{names[b.productId] ?? b.productId}</Link>
                    <span className="flex items-center gap-1">
                      <button onClick={() => setQty(b.productId, b.qty - 1)} aria-label="Decrease" className="grid h-6 w-6 place-items-center rounded-full border border-line"><Minus size={10} /></button>
                      <span className="min-w-4 text-center text-[11.5px]">{b.qty}</span>
                      <button onClick={() => setQty(b.productId, b.qty + 1)} aria-label="Increase" className="grid h-6 w-6 place-items-center rounded-full border border-line"><Plus size={10} /></button>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="p-5">
            <p className="eyebrow">Saved baskets</p>
            {savedBaskets.length === 0 ? (
              <p className="mt-3 text-[12.5px] text-muted">Save a basket in Smart Basket to reuse it later.</p>
            ) : (
              <ul className="mt-2 divide-y divide-line">
                {savedBaskets.map((b) => (
                  <li key={b.id} className="flex items-center justify-between gap-2 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-[12.5px]">{b.name}</p>
                      <p className="text-[10.5px] text-muted">{b.items.length} items · {when(b.at)}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2 text-[11.5px]">
                      <button onClick={() => loadBasket(b.id)} className="text-forest">Load</button>
                      <button onClick={() => deleteBasket(b.id)} className="text-muted">Delete</button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="p-5">
            <p className="eyebrow">Favourite products</p>
            {favInfo.length === 0 ? (
              <p className="mt-3 text-[12.5px] text-muted">Use the heart icon on a result to save it here.</p>
            ) : (
              <ul className="mt-2 space-y-2">
                {favInfo.map((f) => (
                  <li key={f.id} className="flex items-center gap-3">
                    <ProductTile brand={f.brand} name={f.name} className="h-9 w-9" />
                    <div className="min-w-0 flex-1">
                      <Link to={`/product/${f.id}`} className="block truncate text-[12px] hover:text-forest">{f.name}</Link>
                      <p className="truncate text-[10.5px] text-muted">{f.variant}</p>
                    </div>
                    <span className="text-[11.5px] text-forest">{inr(f.price)}</span>
                    <button onClick={() => toggleFavourite(f.id)} aria-label="Remove favourite" className="text-muted hover:text-[#8C3F2C]"><Heart size={12} /></button>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="p-5">
            <p className="eyebrow">Watched products</p>
            {watched.length === 0 ? (
              <p className="mt-3 text-[12.5px] text-muted">Watch a product from its page to track it here.</p>
            ) : (
              <ul className="mt-2 divide-y divide-line">
                {watched.map((w) => (
                  <li key={w.productId} className="flex items-center justify-between gap-2 py-2.5">
                    <div className="min-w-0">
                      <Link to={`/product/${w.productId}`} className="block truncate text-[12px] hover:text-forest">{w.name}</Link>
                      <p className="truncate text-[10.5px] text-muted">{w.variant} · {w.retailer}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="text-[11.5px] text-forest">{inr(w.lastPrice)}</span>
                      <button onClick={() => toggleWatch({ productId: w.productId, name: w.name, variant: w.variant, lastPrice: w.lastPrice, retailer: w.retailer })} className="text-muted" aria-label="Stop watching">
                        <TrendingDown size={12} />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>

      {savings.length === 0 && comparisons === 0 && (
        <div className="mt-6">
          <EmptyState
            title="Nothing tracked yet"
            action={<ButtonLink to="/search" size="sm">Start comparing</ButtonLink>}
          >
            Compare a product or optimise a basket. Your savings and history will build up here automatically.
          </EmptyState>
        </div>
      )}
    </div>
  );
}

function Stat({
  icon: Icon, label, value, sub, accent,
}: { icon: typeof Wallet; label: string; value: string; sub: string; accent?: boolean }) {
  return (
    <Card className={`p-5 ${accent ? 'border-[#CBD1B8] bg-[#F0F2E8]' : ''}`}>
      <div className="flex items-center justify-between">
        <p className="eyebrow">{label}</p>
        <Icon size={15} className="text-forest" />
      </div>
      <p className={`mt-3 font-serif text-[28px] leading-none ${accent ? 'text-forest' : ''}`}>{value}</p>
      <p className="mt-1.5 text-[11px] text-muted">{sub}</p>
      {accent && <Badge tone="olive" className="mt-2">Local estimates</Badge>}
    </Card>
  );
}
