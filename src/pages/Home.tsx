import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight, ArrowUpRight, BadgeCheck, Bike, Check, Clock3, Layers, LineChart,
  Search, ShoppingBag, Sparkles, SplitSquareHorizontal, Store, TrendingDown, Wallet,
} from 'lucide-react';
import { useApp } from '../lib/store';
import { Badge, Button, ButtonLink, Card, Eyebrow, SectionHeading, ProvenanceBadge } from '../components/ui';
import { inr } from '../lib/format';
import { api } from '../lib/api';

const POPULAR = [
  { q: 'Milk', mode: 'quick' as const },
  { q: 'Maggi', mode: 'quick' as const },
  { q: 'Bread', mode: 'quick' as const },
  { q: 'Eggs', mode: 'quick' as const },
  { q: 'Atta', mode: 'quick' as const },
  { q: 'Chips', mode: 'quick' as const },
  { q: 'Curd', mode: 'quick' as const },
  { q: 'Coca-Cola', mode: 'quick' as const },
];

const PLATFORMS = [
  { name: 'Blinkit', mode: 'Quick commerce' },
  { name: 'Zepto', mode: 'Quick commerce' },
  { name: 'Swiggy Instamart', mode: 'Quick commerce' },
  { name: 'BigBasket', mode: 'Quick commerce' },
  { name: 'JioMart', mode: 'Quick commerce' },
  { name: 'DMart', mode: 'Quick commerce' },
  { name: 'Reliance', mode: 'Supermarket' },
  { name: 'More Supermarket', mode: 'Supermarket' },
];

interface HeroOffer {
  retailer: string;
  total: number;
  date: string;
  best: boolean;
}

interface HeroExample {
  name: string;
  variant: string;
  offers: HeroOffer[];
}

export default function Home() {
  const navigate = useNavigate();
  const { pin } = useApp();
  const [q, setQ] = useState('');
  const [hero, setHero] = useState<HeroExample | null>(null);

  useEffect(() => {
    let alive = true;
    api
      .search({ q: 'milk', mode: 'quick' })
      .then((r) => {
        if (!alive) return;
        const pick = r.results.find((x) => x.offers.length > 1) ?? r.results[0];
        if (!pick) return;
        const offers = [...pick.offers]
          .filter((o) => o.price !== null && o.availability !== 'out_of_stock')
          .sort((a, b) => (a.total ?? a.price ?? 1e9) - (b.total ?? b.price ?? 1e9))
          .slice(0, 4)
          .map((o, i) => ({
            retailer: o.retailerName,
            total: o.total ?? o.price ?? 0,
            date: o.observedOn ?? new Date(o.retrievedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
            best: i === 0,
          }));
        setHero({ name: pick.product.name, variant: pick.product.variant, offers });
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  const go = (query = q) => {
    const params = new URLSearchParams({ mode: 'quick' });
    if (query.trim()) params.set('q', query.trim());
    navigate(`/search?${params.toString()}`);
  };

  return (
    <>
      {/* ------------------------------- hero ------------------------------- */}
      <section className="relative overflow-hidden border-b border-line">
        <div className="pointer-events-none absolute -right-40 -top-48 h-[520px] w-[520px] rounded-full bg-[radial-gradient(circle_at_center,rgba(119,128,93,0.14),transparent_65%)]" />
        <div className="container-page relative grid min-w-0 gap-14 py-14 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:items-center lg:py-20">
          <div className="min-w-0">
            <div className="mb-5 flex flex-wrap items-center gap-2">
              <Eyebrow>THE FUTURE OF SMARTER SHOPPING</Eyebrow>
              <Badge tone="olive">
                <Sparkles size={11} /> Live grocery prices
              </Badge>
            </div>
            <h1 className="max-w-[15ch] text-[40px] leading-[1.03] sm:text-[54px] lg:text-[62px]">
              Every store.
              <br />
              One smarter decision.
            </h1>
            <p className="mt-5 max-w-lg text-[15px] leading-relaxed text-muted">
              Compare prices across your favourite shopping platforms, optimise your basket and discover where your
              money goes furthest.
            </p>

            <div className="mt-8 surface p-2.5 shadow-lift">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  go();
                }}
                className="flex flex-col gap-2 sm:flex-row sm:items-center"
              >
                <div className="flex flex-1 items-center gap-2.5 px-3">
                  <Search size={17} className="shrink-0 text-muted" />
                  <input
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    placeholder="What are you looking for today?"
                    aria-label="Search products"
                    className="h-11 w-full bg-transparent text-sm outline-none placeholder:text-muted/80"
                  />
                </div>
                <Button type="submit" size="md" className="sm:px-6">
                  Compare Prices
                  <ArrowRight size={15} />
                </Button>
              </form>
              <div className="flex flex-wrap items-center justify-between gap-2 px-3 pb-1 pt-2.5">
                <span className="hidden text-[11px] text-muted sm:block">
                  {pin ? `Delivering to ${pin}` : 'Set a PIN code for local results'}
                </span>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <ButtonLink to="/basket" variant="outline" size="md">
                Explore Smart Basket
                <ArrowUpRight size={15} />
              </ButtonLink>
              <span className="text-[12px] text-muted">Free to use. No account needed.</span>
            </div>
          </div>

          {/* comparison visual */}
          <div className="relative min-w-0">
            <div className="surface relative z-10 overflow-hidden p-5 sm:p-6">
              <div className="flex items-start justify-between gap-4 border-b border-line pb-4">
                <div className="min-w-0">
                  <p className="eyebrow truncate">{hero ? hero.name : 'Live grocery example'}</p>
                  <h3 className="mt-1 truncate text-[19px] leading-tight">{hero ? hero.variant : 'Loading real prices…'}</h3>
                </div>
                <span className="shrink-0 whitespace-nowrap">
                  <Badge tone="olive">Live</Badge>
                </span>
              </div>
              <ul className="divide-y divide-line/80">
                {(hero?.offers ?? []).map((o) => (
                  <li
                    key={o.retailer}
                    className={`flex items-center justify-between gap-3 px-2 py-3.5 ${o.best ? 'rounded-lg bg-[#F0F2E8]' : ''}`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-line bg-card text-[10px] font-medium text-forest">
                        {o.retailer.slice(0, 2).toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-medium leading-tight">{o.retailer}</p>
                        <p className="text-[11px] text-muted">Observed {o.date}</p>
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className={`text-[14px] ${o.best ? 'font-semibold text-forest' : ''}`}>{inr(o.total)}</p>
                      {o.best && <p className="text-[10.5px] uppercase tracking-[0.12em] text-olive">Lowest observed</p>}
                    </div>
                  </li>
                ))}
                {!hero && (
                  <li className="py-8 text-center text-[12px] text-muted">Loading real price records…</li>
                )}
              </ul>
              <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-line bg-sand px-3.5 py-3">
                <p className="text-[11.5px] leading-snug text-muted">
                  Real records from named stores. Delivery and platform fees are not part of the record, so PricePulse
                  does not add them.
                </p>
                <TrendingDown size={16} className="shrink-0 text-forest" />
              </div>
            </div>
            {hero?.offers[0] && (
              <div className="absolute -bottom-6 -left-4 z-20 hidden rounded-xl border border-line bg-card px-4 py-3 shadow-soft sm:block">
                <p className="text-[10.5px] uppercase tracking-[0.14em] text-muted">Lowest observed</p>
                <p className="mt-1 font-serif text-[22px] leading-none text-forest">{inr(hero.offers[0].total)}</p>
              </div>
            )}
            <div className="absolute -right-3 -top-5 z-20 hidden rounded-full border border-line bg-card px-3.5 py-2 text-[11px] text-muted shadow-soft md:block">
              <Clock3 size={11} className="mr-1.5 inline" /> Real store records
            </div>
          </div>
        </div>
      </section>

      {/* -------------------------- popular searches ------------------------ */}
      <section className="border-b border-line bg-shell/40">
        <div className="container-page flex flex-col gap-4 py-7 sm:flex-row sm:items-center sm:justify-between">
          <p className="eyebrow shrink-0">Popular searches</p>
          <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
            {POPULAR.map((p) => (
              <button
                key={p.q}
                onClick={() => go(p.q)}
                className="shrink-0 rounded-full border border-line bg-card px-3.5 py-2 text-[12.5px] text-muted transition-colors hover:border-olive hover:text-forest"
              >
                {p.q}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* --------------------------- platforms ----------------------------- */}
      <section className="container-page py-16">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <SectionHeading
            eyebrow="Supported platforms"
            title="Ten stores, two shopping speeds."
            description="PricePulse is built around separate retailer adapters. Each one connects only through an authorised programme, so you always know where a price came from."
          />
          <Link to="/admin" className="link-underline shrink-0 text-[13px] text-forest">
            See integration status →
          </Link>
        </div>
        <div className="mt-9 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {PLATFORMS.map((p) => (
            <div key={p.name} className="surface card-hover flex flex-col gap-3 p-4">
              <span className="grid h-9 w-9 place-items-center rounded-full border border-line bg-sand text-[11px] font-medium text-forest">
                {p.name.split(' ').map((w) => w[0]).join('').slice(0, 2)}
              </span>
              <div>
                <p className="text-[13px] font-medium leading-tight">{p.name}</p>
                <p className="mt-0.5 text-[11px] text-muted">{p.mode}</p>
              </div>
            </div>
          ))}
        </div>
        <p className="mt-4 text-[11.5px] leading-relaxed text-muted">
          Retailer logos are not used. Retailer status is reported exactly: connected, awaiting credentials, awaiting
          approval, unavailable or error. No retailer is shown as connected until its credentials and request mapping
          exist.
        </p>
      </section>

      {/* ----------------------------- how it works ------------------------ */}
      <section className="border-y border-line bg-shell/50">
        <div className="container-page py-16">
          <SectionHeading eyebrow="How PricePulse works" title="Three steps from search to smart decision." />
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {[
              { icon: Search, title: 'Search once', body: 'Type a product, a brand, a category or a budget. PricePulse matches products across retailers and keeps variants separate.' },
              { icon: Layers, title: 'See the real total', body: 'Price, delivery fee, platform fee and verified discounts combine into one payable total, with a timestamp and a link.' },
              { icon: Wallet, title: 'Decide with context', body: 'Smart Basket explains the best option in plain words, with every fee shown. You keep the final call.' },
            ].map((s, i) => (
              <div key={s.title} className="surface p-6">
                <div className="flex items-center justify-between">
                  <span className="grid h-10 w-10 place-items-center rounded-full border border-line bg-sand text-forest">
                    <s.icon size={17} />
                  </span>
                  <span className="font-serif text-[26px] text-line">0{i + 1}</span>
                </div>
                <h3 className="mt-5 text-[19px]">{s.title}</h3>
                <p className="mt-2 text-[13.5px] leading-relaxed text-muted">{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* --------------------------- smart basket -------------------------- */}
      <section className="container-page py-16">
        <div className="grid gap-10 lg:grid-cols-[0.95fr_1.05fr] lg:items-center">
          <div>
            <SectionHeading
              eyebrow="Smart Basket"
              title={<>Your list, optimised across stores.</>}
              description="Add milk, bread, eggs, butter and Maggi. PricePulse prices the whole basket, then compares two strategies: one store, or a split across stores that is only recommended when the extra delivery fees are worth it."
            />
            <ul className="mt-6 space-y-3">
              {[
                'Cheapest single retailer that can fulfil the complete basket.',
                'Cheapest split basket, with every delivery and platform fee included.',
                'One recommendation that weighs price, speed, convenience and order count.',
              ].map((t) => (
                <li key={t} className="flex items-start gap-3 text-[13.5px] leading-relaxed text-ink">
                  <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border border-[#CBD1B8] bg-[#EFF1E7] text-forest">
                    <Check size={11} />
                  </span>
                  {t}
                </li>
              ))}
            </ul>
            <div className="mt-7 flex flex-wrap gap-3">
              <ButtonLink to="/basket" size="md">
                Build a basket
                <ArrowRight size={15} />
              </ButtonLink>
              <ButtonLink to="/assistant" variant="outline" size="md">
                Ask what saves more
              </ButtonLink>
            </div>
          </div>

          <Card className="overflow-hidden p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <p className="eyebrow">Worked example · illustrative numbers</p>
              <Badge tone="amber">Not real prices</Badge>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-line bg-sand/60 p-4">
                <div className="flex items-center gap-2 text-[12px] font-medium">
                  <Store size={13} className="text-forest" /> One store
                </div>
                <p className="mt-3 font-serif text-[24px] leading-none">—₹396</p>
                <p className="mt-1 text-[11.5px] text-muted">Zepto · 1 order · 11 min</p>
                <ul className="mt-3 space-y-1 text-[11.5px] text-muted">
                  <li className="flex justify-between"><span>Items</span><span>₹365</span></li>
                  <li className="flex justify-between"><span>Delivery</span><span>₹25</span></li>
                  <li className="flex justify-between"><span>Platform fee</span><span>₹6</span></li>
                </ul>
              </div>
              <div className="rounded-xl border border-[#CBD1B8] bg-[#F0F2E8] p-4">
                <div className="flex items-center gap-2 text-[12px] font-medium text-forest">
                  <SplitSquareHorizontal size={13} /> Split basket
                </div>
                <p className="mt-3 font-serif text-[24px] leading-none text-forest">₹372</p>
                <p className="mt-1 text-[11.5px] text-muted">BigBasket + Zepto · 2 orders</p>
                <ul className="mt-3 space-y-1 text-[11.5px] text-muted">
                  <li className="flex justify-between"><span>Items</span><span>₹340</span></li>
                  <li className="flex justify-between"><span>Delivery</span><span>₹27</span></li>
                  <li className="flex justify-between"><span>Platform fee</span><span>₹11</span></li>
                </ul>
              </div>
            </div>
            <div className="mt-4 rounded-xl border border-line bg-card p-4">
              <p className="text-[12px] font-medium">PricePulse decision</p>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">
                Split basket saves ₹24 after both delivery fees. Two orders instead of one. Choose "Cheapest" to take
                the split, or "Convenience" to stay with Zepto.
              </p>
            </div>
          </Card>
        </div>
      </section>

      {/* ---------------------------- data sources -------------------------- */}
      <section className="border-y border-line bg-forest text-sand">
        <div className="container-page grid gap-10 py-16 lg:grid-cols-[1fr_1fr] lg:items-center">
          <div>
            <Eyebrow className="text-sand/60">Where the prices come from</Eyebrow>
            <h2 className="mt-3 max-w-[20ch] text-[30px] leading-[1.12] text-sand sm:text-[38px]">
              Real records. Named stores. Dated prices.
            </h2>
            <p className="mt-4 max-w-md text-[14px] leading-relaxed text-sand/70">
              Grocery prices come from Open Prices, a licensed open dataset of prices observed at real stores in India.
              Each price shows the store, the date and the source. E-commerce retailers appear only after their partner
              access is approved. Nothing is invented to fill a gap.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <ButtonLink to="/search?mode=quick" variant="accent" size="md">
                See live grocery prices
                <ArrowRight size={15} />
              </ButtonLink>
              <Link to="/admin" className="inline-flex items-center gap-1.5 rounded-full border border-sand/25 px-4 py-2.5 text-[13px] text-sand/80 transition-colors hover:border-sand/50 hover:text-sand">
                Check data sources <ArrowUpRight size={14} />
              </Link>
            </div>
          </div>
          <div className="space-y-3">
            {[
              { q: 'Open Prices · live', a: 'Real price records from Indian stores, with the store name and the date the price was seen.' },
              { q: 'Amazon, Flipkart, Blinkit · awaiting access', a: 'These need an approved partner account. Until then they show no price at all.' },
              { q: 'Demo catalogue · off by default', a: 'You can switch on labelled sample data to explore the basket optimiser. It is never mixed in silently.' },
            ].map((m) => (
              <div key={m.q} className="rounded-xl border border-sand/15 bg-sand/[0.06] p-4">
                <p className="text-[13px] text-sand">{m.q}</p>
                <p className="mt-1.5 text-[12px] leading-relaxed text-sand/60">{m.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------------------- savings ------------------------------ */}
      <section className="container-page py-16">
        <SectionHeading
          eyebrow="Savings and transparency"
          title="You see the total. You see the timestamp. You see the source."
          description="Every result carries its retailer, variant, retrieval time and direct product link. A price is marked live, cached, unavailable — or sample. Nothing else."
        />
        <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: BadgeCheck, title: 'Provenance on every price', body: 'Live verified, cached verified, price unavailable or clearly labelled sample data.' },
            { icon: Clock3, title: 'Fees before you decide', body: 'Delivery and platform fees are added before ranking. Unknown fees read "Not provided".' },
            { icon: ShoppingBag, title: 'Variants stay separate', body: 'A 128 GB phone is never compared as the same item as a 256 GB phone.' },
            { icon: LineChart, title: 'Price history, labelled', body: 'Charts show their date range and source. Real history is recorded only from retrieved prices.' },
          ].map((c) => (
            <div key={c.title} className="surface card-hover p-5">
              <c.icon size={18} className="text-forest" />
              <h3 className="mt-4 text-[16px] leading-snug">{c.title}</h3>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">{c.body}</p>
            </div>
          ))}
        </div>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <ProvenanceBadge provenance="live" />
          <ProvenanceBadge provenance="cached" />
          <ProvenanceBadge provenance="unavailable" />
          <ProvenanceBadge provenance="sample" />
          <span className="text-[11.5px] text-muted">The four labels you will see across PricePulse.</span>
        </div>
      </section>

      {/* ------------------------------ CTA -------------------------------- */}
      <section className="container-page pb-4">
        <div className="relative overflow-hidden rounded-2xl border border-line bg-card px-6 py-14 text-center shadow-soft sm:px-12">
          <div className="pointer-events-none absolute inset-0 grain opacity-30" />
          <div className="relative">
            <Eyebrow>Shop smarter. Save more.</Eyebrow>
            <h2 className="mx-auto mt-4 max-w-[22ch] text-[32px] leading-[1.08] sm:text-[44px]">
              Start with one product. Finish with a better basket.
            </h2>
            <p className="mx-auto mt-4 max-w-md text-[13.5px] leading-relaxed text-muted">
              Search a product, compare the real payable total, then let Smart Basket find the cheapest way to buy
              everything on your list.
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <ButtonLink to="/search" size="lg">
                Compare prices now <ArrowRight size={16} />
              </ButtonLink>
              <ButtonLink to="/basket" variant="outline" size="lg">
                <Bike size={16} /> Try Smart Basket
              </ButtonLink>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
