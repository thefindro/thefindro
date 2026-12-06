'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Bell, House, LayoutDashboard, MessageSquare, UserRound, Settings, Eye, Plus, ShieldCheck, Star } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { mapDatabaseProperty } from '@/lib/property-mapper';
import { readOwnerProperties } from '@/lib/demo-store';
import type { Property } from '@/lib/data';

type EnquiryRow = { id: string; created_at: string; property?: { title?: string } | null; student?: { first_name?: string; last_name?: string } | null };

export default function Dashboard() {
  const [items, setItems] = useState<Property[]>([]);
  const [stats, setStats] = useState({ total: 0, active: 0, pending: 0, views: 0, enquiries: 0, reviews: 0 });
  const [enquiries, setEnquiries] = useState<EnquiryRow[]>([]);
  const [statusMessage, setStatusMessage] = useState('');
  const [landlordPending, setLandlordPending] = useState(false);
  const [notLandlord, setNotLandlord] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!supabase) {
        const previewItems = readOwnerProperties();
        if (!active) return;
        setItems(previewItems);
        setStats({ total: previewItems.length, active: previewItems.filter(item => item.status === 'published').length, pending: previewItems.filter(item => item.status === 'pending').length, views: 0, enquiries: 0, reviews: 0 });
        setStatusMessage('Preview mode: dashboard listings are stored only in this browser. Connect Supabase for secure accounts and live database statistics.');
        setLoading(false); return;
      }
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) { if (active) { setNotLandlord(true); setLoading(false); } return; }
      const { data: profile, error: profileError } = await supabase.from('profiles').select('role,requested_role,landlord_status,account_status,phone_verified,identity_verification_status').eq('id', userData.user.id).maybeSingle();
      if (profileError) { if (active) { setStatusMessage(profileError.message); setLoading(false); } return; }
      if (profile?.requested_role === 'landlord' && profile.landlord_status === 'pending') { if (active) { setLandlordPending(true); setLoading(false); } return; }
      if (profile?.role !== 'landlord' || profile.account_status !== 'active') { if (active) { setNotLandlord(true); setLoading(false); } return; }
      const { data, error } = await supabase.from('properties').select('*,property_images(storage_path,sort_order),property_rooms(*)').eq('owner_id', userData.user.id).order('created_at', { ascending: false });
      if (error) { if (active) { setStatusMessage(error.message); setLoading(false); } return; }
      const mapped = (data || []).map(mapDatabaseProperty);
      const propertyIds = (data || []).map((row: any) => row.id);
      const [viewResult, enquiryResult, reviewResult, enquiryRows] = await Promise.all([
        propertyIds.length ? supabase.from('property_views').select('id', { count: 'exact', head: true }).in('property_id', propertyIds) : Promise.resolve({ count: 0, error: null }),
        supabase.from('enquiries').select('id', { count: 'exact', head: true }).eq('owner_id', userData.user.id),
        propertyIds.length ? supabase.from('reviews').select('id', { count: 'exact', head: true }).in('property_id', propertyIds) : Promise.resolve({ count: 0, error: null }),
        supabase.from('enquiries').select('id,created_at,property:properties!enquiries_property_id_fkey(title),student:profiles!enquiries_student_id_fkey(first_name,last_name)').eq('owner_id', userData.user.id).order('created_at', { ascending: false }).limit(5),
      ]);
      if (!active) return;
      setItems(mapped);
      setStats({ total: mapped.length, active: mapped.filter(item => item.status === 'published').length, pending: mapped.filter(item => item.status === 'pending').length, views: viewResult.count || 0, enquiries: enquiryResult.count || 0, reviews: reviewResult.count || 0 });
      setEnquiries((enquiryRows.data || []) as EnquiryRow[]);
      if (enquiryRows.error) setStatusMessage(enquiryRows.error.message);
      setLoading(false);
    }
    load(); return () => { active = false; };
  }, []);

  if (landlordPending) return <main className="page-shell"><section className="status-page"><div className="status-icon"><ShieldCheck /></div><span className="eyebrow">LANDLORD APPLICATION</span><h1>Your landlord account is under review</h1><p>Findro admins need to verify your phone number and identity before you can publish property listings. You can continue to browse Findro as a student while your application is reviewed.</p><Link className="button" href="/dashboard/profile">Complete identity verification</Link></section></main>;
  if (notLandlord) return <main className="page-shell"><section className="status-page"><div className="status-icon"><House /></div><h1>Landlord workspace</h1><p>Sign in with an approved landlord account to manage properties. Students can explore rooms and view their saved homes from the student area.</p><Link className="button" href="/login?next=/dashboard">Login as landlord</Link><Link className="text-button" href="/register/landlord">Apply as a landlord</Link></section></main>;

  return <main className="dashboard-shell"><aside className="dash-sidebar"><Link href="/" className="dash-brand"><House /> findro</Link><Link className="active" href="/dashboard"><LayoutDashboard /> Dashboard</Link><Link href="/dashboard/listings"><House /> My Listings</Link><Link href="/dashboard/enquiries"><MessageSquare /> Enquiries</Link><Link href="/dashboard/profile"><UserRound /> Profile</Link><Link href="/dashboard/settings"><Settings /> Settings</Link><Link className="logout" href="/">↪ Back to website</Link></aside>
    <section className="dash-content"><header className="dash-top"><div><span className="eyebrow">LANDLORD WORKSPACE</span><h1>Landlord Dashboard</h1><p>Manage your properties, room availability and student enquiries.</p></div><div className="header-actions"><Link href="/profile/notifications" aria-label="Notifications"><Bell /></Link><Link href="/dashboard/profile" aria-label="Profile"><UserRound /></Link></div></header>
      {statusMessage && <p className="hint">{statusMessage}</p>}
      {loading ? <p className="hint">Loading your dashboard…</p> : <>
        <div className="stats-grid stats-grid-six"><div className="stat-card"><House /><b>{stats.total}</b><span>Total properties</span></div><div className="stat-card"><ShieldCheck /><b>{stats.active}</b><span>Active listings</span></div><div className="stat-card"><Bell /><b>{stats.pending}</b><span>Pending approval</span></div><div className="stat-card"><Eye /><b>{stats.views}</b><span>Property views</span></div><div className="stat-card"><MessageSquare /><b>{stats.enquiries}</b><span>Student enquiries</span></div><div className="stat-card"><Star /><b>{stats.reviews}</b><span>Total reviews</span></div></div>
        <div className="post-banner"><div className="post-illustration">⌂</div><div><b>List another room or property</b><p>Reach students looking for accommodation across Kolkata.</p><Link className="button" href="/dashboard/listings/new">Add Property <Plus size={15} /></Link></div></div>
        <div className="dash-section-head"><h2>Recent enquiries</h2><Link href="/dashboard/enquiries">See All →</Link></div>
        {enquiries.length ? <div className="enquiry-list">{enquiries.map(row => <div className="enquiry-row" key={row.id}><div className="avatar">{(row.student?.first_name || 'S').slice(0, 1)}</div><div><b>{`${row.student?.first_name || 'Student'} ${row.student?.last_name || ''}`.trim()}</b><small>{row.property?.title || 'Property enquiry'} · Viewed owner contact</small></div><span>{new Date(row.created_at).toLocaleDateString('en-IN')}</span><Link href="/dashboard/enquiries" className="button button-small">View</Link></div>)}</div> : <div className="empty compact-empty"><MessageSquare /><b>No enquiries yet</b><span>When students unlock your property contact details, their enquiries will appear here.</span></div>}
        <div className="dash-section-head"><h2>Your listings</h2><Link href="/dashboard/listings">Manage all →</Link></div>
        {items.length ? <div className="mini-listings">{items.slice(0, 4).map(item => <div key={item.id}><b>{item.title}</b><span>₹{item.rent.toLocaleString('en-IN')} / month</span><span className={item.status === 'published' ? 'available' : 'status-pending'}>{item.status === 'published' ? 'Published' : item.status === 'rejected' ? 'Rejected' : 'Pending review'}</span><Link href="/dashboard/listings">Manage listing →</Link></div>)}</div> : <div className="empty compact-empty"><House /><b>No properties added yet</b><span>Add your first property to start receiving student enquiries.</span><Link className="button button-small" href="/dashboard/listings/new">Add property</Link></div>}
      </>}
    </section></main>;
}
