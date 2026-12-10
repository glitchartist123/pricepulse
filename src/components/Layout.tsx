import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { MapPin, Menu, X, Search, ArrowRight, Sparkles } from 'lucide-react';
import { useApp } from '../lib/store';
import { ButtonLink } from './ui';
import { Logo } from './Logo';

const nav = [
  { to: '/', label: 'Discover', end: true },
  { to: '/search?mode=quick', label: 'Shop & compare' },
  { to: '/basket', label: 'Smart Basket' },
];

export function Header() {
  const { pin, setPin, basket } = useApp();
  const [open, setOpen] = useState(false);
  const [pinOpen, setPinOpen] = useState(false);
  const [pinDraft, setPinDraft] = useState(pin ?? '');
  const [pinError, setPinError] = useState('');
  const loc = useLocation();

  useEffect(() => {
    setOpen(false);
    setPinOpen(false);
  }, [loc.pathname, loc.search]);

  const savePin = () => {
    const v = pinDraft.trim();
    if (v === '') {
      setPin(null);
      setPinOpen(false);
      setPinError('');
      return;
    }
    if (!/^[1-9][0-9]{5}$/.test(v)) {
      setPinError('Enter a valid 6-digit Indian PIN code.');
      return;
    }
    setPin(v);
    setPinError('');
    setPinOpen(false);
  };

  const items = basket.reduce((n, b) => n + b.qty, 0);

  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-sand/90 backdrop-blur-md">
      <div className="container-page flex h-[68px] items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2.5" aria-label="PricePulse home">
          <Logo />
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
          {nav.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}

              className={({ isActive }) =>
                `link-underline whitespace-nowrap rounded-full px-2.5 py-2 text-[13px] transition-colors ${
                  isActive ? 'text-forest' : 'text-muted hover:text-ink'
                }`
              }
            >
              {n.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setPinOpen((v) => !v)}
            className="hidden items-center gap-1.5 whitespace-nowrap rounded-full border border-line bg-card px-3 py-2 text-[12px] text-muted transition-colors hover:text-ink sm:inline-flex"
            aria-expanded={pinOpen}
          >
            <MapPin size={13} />
            {pin ? pin : 'Set PIN code'}
          </button>
          <Link
            to="/dashboard"
            className="hidden whitespace-nowrap rounded-full px-3 py-2 text-[13px] text-muted transition-colors hover:text-ink sm:block"
          >
            Sign In
          </Link>
          <ButtonLink to="/search" size="sm" className="hidden sm:inline-flex">
            Get Started
            <ArrowRight size={14} />
          </ButtonLink>
          <button
            className="grid h-10 w-10 place-items-center rounded-full border border-line bg-card lg:hidden"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
          >
            {open ? <X size={17} /> : <Menu size={17} />}
          </button>
        </div>
      </div>

      {pinOpen && (
        <div className="container-page pb-4">
          <div className="surface flex flex-col gap-3 p-4 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label htmlFor="pin" className="mb-1.5 block text-[12px] font-medium text-muted">
                Delivery PIN code
              </label>
              <input
                id="pin"
                value={pinDraft}
                onChange={(e) => setPinDraft(e.target.value.replace(/\D/g, '').slice(0, 6))}
                onKeyDown={(e) => e.key === 'Enter' && savePin()}
                inputMode="numeric"
                placeholder="e.g. 560001"
                className="h-11 w-full rounded-xl border border-line bg-card px-3.5 text-sm outline-none focus:border-olive"
              />
              {pinError && <p className="mt-1.5 text-[11.5px] text-[#8C3F2C]">{pinError}</p>}
            </div>
            <div className="flex gap-2">
              <button onClick={savePin} className="h-11 rounded-xl bg-forest px-5 text-sm text-sand">
                Save
              </button>
              {pin && (
                <button
                  onClick={() => {
                    setPin(null);
                    setPinDraft('');
                    setPinOpen(false);
                  }}
                  className="h-11 rounded-xl border border-line bg-card px-4 text-sm text-muted"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
          <p className="mt-2 px-1 text-[11.5px] leading-relaxed text-muted">
            Your PIN code is stored on this device only. PricePulse shows location-dependent availability only when a
            retailer integration supports it. No quick-commerce retailer is connected yet, so coverage is not claimed.
          </p>
        </div>
      )}

      {open && (
        <div className="border-t border-line bg-sand lg:hidden">
          <div className="container-page flex flex-col gap-1 py-4">
            {nav.map((n) => (
              <Link key={n.to} to={n.to} className="rounded-lg px-2 py-2.5 text-sm text-ink hover:bg-shell">
                {n.label}
              </Link>
            ))}
            <div className="mt-2 flex items-center justify-between gap-3 border-t border-line pt-3">
              <Link to="/basket" className="flex items-center gap-1.5 text-sm text-forest">
                <Search size={14} /> Basket ({items})
              </Link>
            </div>
            <div className="mt-2 flex gap-2">
              <ButtonLink to="/dashboard" variant="outline" size="sm" className="flex-1">
                Sign In
              </ButtonLink>
              <ButtonLink to="/search" size="sm" className="flex-1">
                Get Started
              </ButtonLink>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

export function Footer() {
  return (
    <footer className="mt-20 border-t border-line bg-shell/60">
      <div className="container-page py-14">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <Logo />
            <p className="mt-4 max-w-xs text-[13px] leading-relaxed text-muted">
              Every store. One smarter decision. PricePulse compares products and whole baskets across your
              quick-commerce and grocery stores, then explains the best option in plain words.
            </p>
            <div className="mt-4 flex items-center gap-2 rounded-full border border-line bg-card px-3 py-1.5 text-[11px] text-muted">
              <Sparkles size={12} className="text-olive" />
              Built for the Indian online shopper
            </div>
          </div>
          <FooterCol
            title="Shop"
            links={[
              ['Shop & compare', '/search?mode=quick'],
              ['Smart Basket', '/basket'],
            ]}
          />
          <FooterCol
            title="Account"
            links={[
              ['Savings dashboard', '/dashboard'],
              ['Sign in', '/signin'],
              ['Integrations', '/admin'],
            ]}
          />
          <FooterCol
            title="Trust"
            links={[
              ['Data transparency', '/admin'],
              ['How savings work', '/dashboard'],
              ['Supported platforms', '/admin'],
            ]}
          />
        </div>
        <div className="mt-12 flex flex-col gap-3 border-t border-line pt-6 text-[11.5px] leading-relaxed text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} PricePulse. Product names and marks belong to their owners.</p>
          <p className="max-w-xl">
            Prices shown in demo mode come from the PricePulse sample catalogue. They are labelled and are not live
            retailer prices. Live data appears only through authorised retailer integrations.
          </p>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <div>
      <p className="eyebrow mb-3">{title}</p>
      <ul className="space-y-2">
        {links.map(([label, to]) => (
          <li key={label}>
            <Link to={to} className="link-underline text-[13px] text-muted hover:text-ink">
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
