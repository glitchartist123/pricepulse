import { Link } from 'react-router-dom';
import type { ReactNode } from 'react';
import type { Availability, IntegrationStatus, Provenance } from '../lib/types';
import { shortDate, when } from '../lib/format';

/* -------------------------------- buttons -------------------------------- */

type Variant = 'primary' | 'accent' | 'outline' | 'ghost';
type Size = 'sm' | 'md' | 'lg';

const variants: Record<Variant, string> = {
  primary: 'bg-forest text-sand hover:bg-ink border border-forest',
  accent: 'bg-olive text-card hover:bg-forest border border-olive',
  outline: 'bg-card text-ink border border-line hover:border-olive hover:text-forest',
  ghost: 'bg-transparent text-ink border border-transparent hover:bg-shell',
};
const sizes: Record<Size, string> = {
  sm: 'h-9 px-3.5 text-[13px]',
  md: 'h-11 px-5 text-sm',
  lg: 'h-[52px] px-7 text-[15px]',
};

const base =
  'inline-flex items-center justify-center gap-2 rounded-full font-medium transition-all duration-200 disabled:opacity-50 disabled:pointer-events-none whitespace-nowrap';

export function Button({
  children, variant = 'primary', size = 'md', className = '', ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }) {
  return (
    <button className={`${base} ${variants[variant]} ${sizes[size]} ${className}`} {...rest}>
      {children}
    </button>
  );
}

export function ButtonLink({
  to, children, variant = 'primary', size = 'md', className = '',
}: { to: string; children: ReactNode; variant?: Variant; size?: Size; className?: string }) {
  return (
    <Link to={to} className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}>
      {children}
    </Link>
  );
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`surface ${className}`}>{children}</div>;
}

/* --------------------------------- labels -------------------------------- */

export function Eyebrow({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <p className={`eyebrow ${className}`}>{children}</p>;
}

export function SectionHeading({
  eyebrow, title, description, align = 'left', className = '',
}: { eyebrow?: string; title: ReactNode; description?: ReactNode; align?: 'left' | 'center'; className?: string }) {
  return (
    <div className={`${align === 'center' ? 'mx-auto max-w-2xl text-center' : 'max-w-2xl'} ${className}`}>
      {eyebrow && <Eyebrow className="mb-3">{eyebrow}</Eyebrow>}
      <h2 className="text-[26px] leading-[1.15] sm:text-[34px] lg:text-[38px]">{title}</h2>
      {description && <p className="mt-3 text-[14.5px] leading-relaxed text-muted">{description}</p>}
    </div>
  );
}

const tones: Record<string, string> = {
  olive: 'bg-[#E8EBDD] text-forest border-[#CBD1B8]',
  sand: 'bg-shell text-ink border-line',
  amber: 'bg-[#F6ECD8] text-[#8A6321] border-[#E7D6B4]',
  red: 'bg-[#F7E7E2] text-[#8C3F2C] border-[#E8CFC6]',
  neutral: 'bg-[#F1ECE3] text-muted border-line',
};

export function Badge({
  children, tone = 'neutral', className = '', title,
}: { children: ReactNode; tone?: keyof typeof tones; className?: string; title?: string }) {
  return (
    <span
      title={title}
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-[3px] text-[11px] font-medium leading-5 ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export function ProvenanceBadge({ provenance, at }: { provenance: Provenance; at?: string }) {
  if (provenance === 'live') return <Badge tone="olive" title="Retrieved from the retailer and verified at the timestamp shown.">Live verified</Badge>;
  if (provenance === 'observed')
    return <Badge tone="olive" title={`Real price record from Open Prices, observed at the store on the date shown. Retrieved ${when(at)}.`}>Observed price</Badge>;
  if (provenance === 'cached') return <Badge tone="amber" title={`Cached verified price, last retrieved ${when(at)}.`}>Cached verified</Badge>;
  if (provenance === 'sample') return <Badge tone="amber" title="Sample data from the PricePulse demo catalogue. Not a real price.">Sample data</Badge>;
  return <Badge tone="neutral">Price unavailable</Badge>;
}

const availabilityLabel: Record<Availability, { text: string; tone: keyof typeof tones }> = {
  in_stock: { text: 'In stock', tone: 'olive' },
  low_stock: { text: 'Low stock', tone: 'amber' },
  out_of_stock: { text: 'Out of stock', tone: 'red' },
  unknown: { text: 'Availability unknown', tone: 'neutral' },
};

export function AvailabilityBadge({ value }: { value: Availability }) {
  const v = availabilityLabel[value];
  return <Badge tone={v.tone}>{v.text}</Badge>;
}

const statusLabel: Record<IntegrationStatus, { text: string; tone: keyof typeof tones; dot: string }> = {
  connected: { text: 'Connected', tone: 'olive', dot: 'bg-olive' },
  awaiting_credentials: { text: 'Awaiting credentials', tone: 'amber', dot: 'bg-[#C79A45]' },
  awaiting_approval: { text: 'Awaiting approval', tone: 'sand', dot: 'bg-muted' },
  unavailable: { text: 'Unavailable', tone: 'neutral', dot: 'bg-[#B4AA9C]' },
  error: { text: 'Error', tone: 'red', dot: 'bg-[#B0563E]' },
};

export function StatusBadge({ status }: { status: IntegrationStatus }) {
  const s = statusLabel[status];
  return (
    <span className={`inline-flex items-center gap-2 rounded-full border px-2.5 py-[3px] text-[11px] font-medium ${tones[s.tone]}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
      {s.text}
    </span>
  );
}

/* ---------------------------------- misc --------------------------------- */

export function Notice({
  children, tone = 'sand', title,
}: { children: ReactNode; tone?: 'sand' | 'amber' | 'olive'; title?: string }) {
  const styles =
    tone === 'amber'
      ? 'border-[#E7D6B4] bg-[#FBF4E6] text-[#6F5120]'
      : tone === 'olive'
        ? 'border-[#CBD1B8] bg-[#EFF1E7] text-forest'
        : 'border-line bg-shell text-ink';
  return (
    <div className={`rounded-xl border px-4 py-3 text-[12.5px] leading-relaxed ${styles}`}>
      {title && <p className="mb-1 font-medium">{title}</p>}
      {children}
    </div>
  );
}

export function Spinner({ label = 'Loading' }: { label?: string }) {
  return (
    <div className="flex items-center gap-3 py-10 text-sm text-muted">
      <span className="h-4 w-4 animate-spin rounded-full border border-line border-t-olive" />
      {label}
    </div>
  );
}

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="surface flex flex-col items-center gap-3 px-6 py-14 text-center">
      <div className="grid h-12 w-12 place-items-center rounded-full border border-line bg-shell text-forest">
        <span className="font-serif text-lg">P</span>
      </div>
      <h3 className="text-xl">{title}</h3>
      {children && <p className="max-w-md text-[13.5px] leading-relaxed text-muted">{children}</p>}
      {action}
    </div>
  );
}

export function ModeToggle({
  value, onChange, size = 'md',
}: { value: 'ecommerce' | 'quick'; onChange: (m: 'ecommerce' | 'quick') => void; size?: 'sm' | 'md' }) {
  const items: { id: 'ecommerce' | 'quick'; label: string }[] = [
    { id: 'ecommerce', label: 'E-commerce' },
    { id: 'quick', label: 'Quick commerce' },
  ];
  return (
    <div className={`inline-flex rounded-full border border-line bg-card p-1 ${size === 'sm' ? 'text-[12px]' : 'text-[12.5px]'}`}>
      {items.map((i) => (
        <button
          key={i.id}
          type="button"
          onClick={() => onChange(i.id)}
          aria-pressed={value === i.id}
          className={`rounded-full px-3.5 py-1.5 font-medium transition-colors ${
            value === i.id ? 'bg-forest text-sand' : 'text-muted hover:text-ink'
          }`}
        >
          {i.label}
        </button>
      ))}
    </div>
  );
}

export function Field({
  label, hint, children, htmlFor,
}: { label: string; hint?: string; children: ReactNode; htmlFor?: string }) {
  return (
    <label className="block" htmlFor={htmlFor}>
      <span className="mb-1.5 block text-[12px] font-medium text-muted">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-[11.5px] text-muted">{hint}</span>}
    </label>
  );
}

export const inputClass =
  'h-11 w-full rounded-xl border border-line bg-card px-3.5 text-sm text-ink placeholder:text-muted/70 outline-none transition-colors focus:border-olive';

/* -------------------------------- monogram ------------------------------- */

const tints = ['#E4E7D8', '#EDE2D2', '#E6DFD0', '#DEE3DA', '#E9E1D6', '#E3E0D2'];
const hash = (s: string) => {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
};

export function ProductTile({
  brand, name, imageUrl, className = '', big = false,
}: { brand: string; name: string; imageUrl?: string; className?: string; big?: boolean }) {
  const tint = tints[hash(brand) % tints.length];
  const initials = brand.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  if (imageUrl) {
    return (
      <div className={`relative overflow-hidden rounded-xl border border-line bg-card ${className}`}>
        <img src={imageUrl} alt={name} loading="lazy" className="h-full w-full object-contain p-1.5" />
      </div>
    );
  }
  return (
    <div
      className={`relative grid place-items-center overflow-hidden rounded-xl border border-line ${className}`}
      style={{ background: `linear-gradient(145deg, ${tint} 0%, #FBF8F1 100%)` }}
      aria-hidden
    >
      <div className="absolute inset-0 grain opacity-40" />
      <span className={`relative font-serif ${big ? 'text-4xl' : 'text-2xl'} text-forest/70`}>{initials}</span>
      <span className="absolute bottom-2 left-0 right-0 truncate px-2 text-center text-[10px] uppercase tracking-[0.14em] text-muted/80">
        {name.split(' ').slice(0, 3).join(' ')}
      </span>
    </div>
  );
}

/* ------------------------------- price chart ----------------------------- */

export function PriceChart({
  points, height = 180, label,
}: { points: { t: string; price: number }[]; height?: number; label?: string }) {
  if (points.length < 2) {
    return (
      <div className="grid h-40 place-items-center rounded-xl border border-dashed border-line text-[12.5px] text-muted">
        Not enough recorded prices yet. Compare this product again later to extend the history.
      </div>
    );
  }
  const w = 640;
  const h = height;
  const pad = { l: 8, r: 8, t: 16, b: 22 };
  const prices = points.map((p) => p.price);
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const span = max - min || 1;
  const x = (i: number) => pad.l + (i / (points.length - 1)) * (w - pad.l - pad.r);
  const y = (v: number) => pad.t + (1 - (v - min) / span) * (h - pad.t - pad.b);
  const line = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(p.price).toFixed(1)}`).join(' ');
  const area = `${line} L${x(points.length - 1).toFixed(1)},${h - pad.b} L${pad.l},${h - pad.b} Z`;
  const last = points[points.length - 1];

  return (
    <div>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full" role="img" aria-label={label ?? 'Price history chart'}>
        <defs>
          <linearGradient id="ppArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#77805D" stopOpacity="0.26" />
            <stop offset="100%" stopColor="#77805D" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0, 0.5, 1].map((f) => (
          <line
            key={f}
            x1={pad.l}
            x2={w - pad.r}
            y1={pad.t + f * (h - pad.t - pad.b)}
            y2={pad.t + f * (h - pad.t - pad.b)}
            stroke="#DED5C8"
            strokeWidth="1"
            strokeDasharray={f === 1 ? '0' : '3 4'}
          />
        ))}
        <path d={area} fill="url(#ppArea)" />
        <path d={line} fill="none" stroke="#77805D" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx={x(points.length - 1)} cy={y(last.price)} r="3.4" fill="#494E37" />
        <text x={pad.l} y={h - 6} fontSize="10" fill="#887E71">{shortDate(points[0].t)}</text>
        <text x={w - pad.r} y={h - 6} fontSize="10" fill="#887E71" textAnchor="end">{shortDate(last.t)}</text>
        <text x={w - pad.r} y={pad.t + 4} fontSize="10" fill="#887E71" textAnchor="end">₹{max.toLocaleString('en-IN')}</text>
        <text x={w - pad.r} y={h - pad.b - 4} fontSize="10" fill="#887E71" textAnchor="end">₹{min.toLocaleString('en-IN')}</text>
      </svg>
    </div>
  );
}
