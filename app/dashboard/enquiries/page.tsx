'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowLeft, MessageSquare, Phone, Mail } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import LandlordGuard from '@/components/LandlordGuard';

type Enquiry = { id: string; status?: 'new' | 'responded' | 'closed'; created_at: string; student?: { first_name?: string; last_name?: string; email?: string; phone_e164?: string } | null; property?: { title?: string; slug?: string } | null };

export default function Enquiries() {
  const [rows, setRows] = useState<Enquiry[]>([]);
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    async function load() {
      if (!supabase) { if (active) { setNote('Preview mode: real student enquiries appear here after Supabase is configured and a student unlocks your owner contact.'); setLoading(false); } return; }
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) { if (active) { setNote('Sign in with your approved landlord account to view enquiries.'); setLoading(false); } return; }
      const { data, error } = await supabase.from('enquiries').select('id,status,created_at,property:properties!enquiries_property_id_fkey(title,slug),student:profiles!enquiries_student_id_fkey(first_name,last_name,email,phone_e164)').eq('owner_id', userData.user.id).order('created_at', { ascending: false });
      if (!active) return;
      if (error) setNote(error.message);
      else { setRows((data || []) as Enquiry[]); setNote(data?.length ? '' : 'You do not have any enquiries yet. Students who unlock your property contact details will appear here.'); }
      setLoading(false);
    }
    load(); return () => { active = false; };
  }, []);

  async function updateStatus(id: string, status: 'new' | 'responded' | 'closed') {
    if (!supabase) return;
    const { error } = await supabase.from('enquiries').update({ status }).eq('id', id);
    if (error) setNote(error.message); else setRows(current => current.map(row => row.id === id ? { ...row, status } : row));
  }

  return <LandlordGuard><main className="page-shell"><div className="back-row"><Link href="/dashboard"><ArrowLeft /> Dashboard</Link></div><section className="page-intro"><span className="eyebrow">LANDLORD WORKSPACE</span><h1>Student Enquiries</h1><p>Students who have unlocked the contact details for your properties.</p></section>
    {loading && <p className="hint">Loading enquiries…</p>}
    {rows.length ? <div className="enquiry-list">{rows.map(row => <div className="enquiry-row enquiry-row-contact" key={row.id}><div className="avatar">{row.student?.first_name?.[0] || 'S'}</div><div><b>{`${row.student?.first_name || 'Student'} ${row.student?.last_name || ''}`.trim()}</b><small>{row.property?.title || 'Property enquiry'} · {new Date(row.created_at).toLocaleString('en-IN')}</small><small>{row.student?.email || 'Email not provided'} · {row.student?.phone_e164 || 'Phone not available'}</small></div><div className="enquiry-contact-actions"><select aria-label="Enquiry status" value={row.status || 'new'} onChange={event => updateStatus(row.id, event.target.value as 'new' | 'responded' | 'closed')}><option value="new">New</option><option value="responded">Responded</option><option value="closed">Closed</option></select>{row.student?.phone_e164 && <a className="button button-small" href={`tel:${row.student.phone_e164}`} aria-label="Call student"><Phone size={14} /> Call</a>}{row.student?.email && <a className="button button-small button-outline" href={`mailto:${row.student.email}?subject=Your%20Findro%20accommodation%20enquiry`} aria-label="Email student"><Mail size={14} /> Email</a>}</div></div>)}</div> : !loading && <div className="empty"><MessageSquare />{note || 'No enquiries yet.'}<Link className="button" href="/dashboard/listings">Manage listings</Link></div>}
  </main></LandlordGuard>;
}
