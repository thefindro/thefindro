'use client';
import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { Save } from 'lucide-react';
import Header from '@/components/Header';
import { supabase } from '@/lib/supabase';

export default function EditProfile() {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [college, setCollege] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [userId, setUserId] = useState('');

  useEffect(() => {
    async function load() {
      if (!supabase) { setMessage('Configure Supabase to save a real student profile.'); return; }
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { setMessage('Please log in to edit your profile.'); return; }
      setUserId(user.id);
      const { data } = await supabase.from('profiles').select('first_name,last_name,email,college').eq('id', user.id).maybeSingle();
      setFirstName(data?.first_name || ''); setLastName(data?.last_name || ''); setEmail(data?.email || user.email || ''); setCollege(data?.college || '');
    }
    load();
  }, []);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || !userId) { setMessage('Sign in with your student account to save profile changes.'); return; }
    setBusy(true); setMessage('');
    const { error } = await supabase.from('profiles').update({ first_name: firstName.trim(), last_name: lastName.trim(), email: email.trim() || null, college: college.trim() }).eq('id', userId);
    setBusy(false);
    setMessage(error ? error.message : 'Your Findro profile has been updated.');
  }

  return <main className="page-shell"><Header/><section className="form-card"><span className="eyebrow">ACCOUNT SETTINGS</span><h1>Edit Profile</h1><p>Keep your student profile details up to date.</p><form className="listing-form" onSubmit={save}><label>First Name<input required value={firstName} onChange={event => setFirstName(event.target.value)} placeholder="Your first name"/></label><label>Last Name<input required value={lastName} onChange={event => setLastName(event.target.value)} placeholder="Your last name"/></label><label>Email Address<input type="email" value={email} onChange={event => setEmail(event.target.value)} placeholder="you@example.com"/></label><label>College / University<input value={college} onChange={event => setCollege(event.target.value)} placeholder="Your college or university"/></label><button className="button full" disabled={busy || !userId}><Save size={16}/>{busy ? 'Saving…' : 'Save Profile'}</button></form>{message&&<p className="notice">{message}</p>}<Link href="/profile" className="back-row">Back to profile</Link></section></main>;
}
