import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Check, Lock, User } from 'lucide-react';
import { useApp } from '../lib/store';
import { Badge, Button, Card, Field, Notice, inputClass } from '../components/ui';

export default function SignInPage() {
  const { profile, setProfile, savedBaskets, recentSearches, savings } = useApp();
  const [name, setName] = useState(profile?.name ?? '');
  const [email, setEmail] = useState(profile?.email ?? '');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const save = () => {
    if (!name.trim()) {
      setError('Add a name to create your guest profile.');
      return;
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('That email address does not look valid.');
      return;
    }
    setError('');
    setProfile({ name: name.trim(), email: email.trim() });
  };

  return (
    <div className="container-page py-10">
      <div className="grid gap-8 lg:grid-cols-[1fr_1fr] lg:items-start">
        <div>
          <p className="eyebrow">Account</p>
          <h1 className="mt-1.5 text-[30px] leading-tight sm:text-[38px]">
            {profile ? `Welcome back, ${profile.name.split(' ')[0]}.` : 'Shopping works without an account.'}
          </h1>
          <p className="mt-3 max-w-md text-[13.5px] leading-relaxed text-muted">
            PricePulse is guest-first. You can compare prices, build baskets and track savings without signing in. This
            profile stays on your device and prepares the account layer for a future secure sign-in.
          </p>

          <div className="mt-6 space-y-3">
            {[
              'Guest mode is the default. Nothing is blocked behind a login.',
              'Preferences, searches, baskets and savings are stored locally.',
              'The profile is a local placeholder, not an online account.',
              'Server routes are ready for session-based authentication later.',
            ].map((t) => (
              <p key={t} className="flex items-start gap-2.5 text-[13px] leading-relaxed">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border border-[#CBD1B8] bg-[#EFF1E7] text-forest">
                  <Check size={11} />
                </span>
                {t}
              </p>
            ))}
          </div>

          <div className="mt-6 grid grid-cols-3 gap-3">
            <Card className="p-3 text-center">
              <p className="font-serif text-[20px] leading-none">{recentSearches.length}</p>
              <p className="mt-1 text-[10.5px] text-muted">Searches</p>
            </Card>
            <Card className="p-3 text-center">
              <p className="font-serif text-[20px] leading-none">{savedBaskets.length}</p>
              <p className="mt-1 text-[10.5px] text-muted">Baskets</p>
            </Card>
            <Card className="p-3 text-center">
              <p className="font-serif text-[20px] leading-none">{savings.length}</p>
              <p className="mt-1 text-[10.5px] text-muted">Savings</p>
            </Card>
          </div>
        </div>

        <Card className="p-6">
          <div className="flex items-center justify-between">
            <p className="text-[13px] font-medium">Local guest profile</p>
            <Badge tone="neutral"><Lock size={10} /> Device only</Badge>
          </div>
          <div className="mt-4 space-y-4">
            <Field label="Your name" htmlFor="name">
              <input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Ananya" className={inputClass} />
            </Field>
            <Field label="Email (optional)" htmlFor="email" hint="Not sent anywhere in guest mode.">
              <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className={inputClass} />
            </Field>
            {error && <p className="text-[11.5px] text-[#8C3F2C]">{error}</p>}
            <Button className="w-full" size="lg" onClick={save}>
              <User size={15} /> {profile ? 'Update profile' : 'Create guest profile'}
            </Button>
            {profile && (
              <div className="space-y-2">
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => {
                    setProfile(null);
                    setName('');
                    setEmail('');
                  }}
                >
                  Clear profile
                </Button>
                <Button variant="ghost" className="w-full" onClick={() => navigate('/dashboard')}>
                  Go to dashboard <ArrowRight size={14} />
                </Button>
              </div>
            )}
          </div>
          <div className="mt-5">
            <Notice>
              This is not a real account and no password is collected. When secure authentication is added, the same
              screens will create a server session without changing the shopping flow.
            </Notice>
          </div>
        </Card>
      </div>
    </div>
  );
}
