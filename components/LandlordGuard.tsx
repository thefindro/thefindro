'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { ShieldCheck, LockKeyhole } from 'lucide-react';
import { supabase } from '@/lib/supabase';

type AccessState = 'loading' | 'allowed' | 'unauthenticated' | 'denied' | 'suspended';

export default function LandlordGuard({ children, allowPending = false }: { children?: ReactNode; allowPending?: boolean }) {
  const [access, setAccess] = useState<AccessState>(supabase ? 'loading' : 'allowed');

  useEffect(() => {
    let active = true;
    async function checkAccess() {
      if (!supabase) { setAccess('allowed'); return; }
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) { if (active) setAccess('unauthenticated'); return; }
      const { data: profile, error } = await supabase.from('profiles')
        .select('role,requested_role,landlord_status,account_status')
        .eq('id', user.id).maybeSingle();
      if (!active) return;
      if (error || !profile) { setAccess('denied'); return; }
      if (profile.account_status !== 'active') { setAccess('suspended'); return; }
      if (profile.role === 'landlord' && profile.landlord_status === 'approved') { setAccess('allowed'); return; }
      if (allowPending && profile.requested_role === 'landlord' && profile.landlord_status === 'pending') { setAccess('allowed'); return; }
      setAccess('denied');
    }
    checkAccess();
    return () => { active = false; };
  }, [allowPending]);

  if (access === 'allowed') return <>{children ?? null}</>;
  if (access === 'loading') return <main className="page-shell"><div className="empty">Checking landlord access…</div></main>;

  const suspended = access === 'suspended';
  const unauthenticated = access === 'unauthenticated';
  return <main className="page-shell"><section className="status-page">
    <div className="status-icon">{suspended ? <LockKeyhole /> : <ShieldCheck />}</div>
    <h1>{suspended ? 'Account temporarily suspended' : unauthenticated ? 'Please sign in' : 'Landlord access required'}</h1>
    <p>{suspended ? 'This account cannot access the landlord workspace while it is suspended. Contact Findro support for assistance.' : unauthenticated ? 'Sign in with your Findro account to continue to the landlord workspace.' : allowPending ? 'This page is available to approved landlords and landlord applicants who are awaiting review.' : 'This area is reserved for verified and approved Findro landlords. Students can continue exploring homes or apply for a landlord account.'}</p>
    {unauthenticated && <Link className="button" href="/login?next=/dashboard">Sign in</Link>}
    {!unauthenticated && !suspended && <Link className="button" href="/dashboard">Landlord dashboard</Link>}
    {!suspended && <Link className="text-button" href="/register/landlord">Apply as a landlord</Link>}
    <Link className="text-button" href="/explore">Back to Explore Rooms</Link>
  </section></main>;
}
