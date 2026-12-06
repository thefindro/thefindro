'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Bell, ChevronRight, FileText, HelpCircle, LogOut, MessageSquare, Shield, Star, UserRound, Heart, House, LockKeyhole } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import Header from '@/components/Header';

type ProfileInfo = { first_name?: string; last_name?: string; email?: string; phone_e164?: string; college?: string };

export default function Profile() {
  const [profile, setProfile] = useState<ProfileInfo>({});
  const [signedIn, setSignedIn] = useState(false);
  const [loading, setLoading] = useState(true);
  const [savedCount, setSavedCount] = useState(0);
  const [enquiryCount, setEnquiryCount] = useState(0);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!supabase) {
        setLoading(false);
        return;
      }
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { if (active) setLoading(false); return; }
      const { data } = await supabase.from('profiles').select('first_name,last_name,email,phone_e164,college').eq('id', user.id).maybeSingle();
      const [favourites, enquiries] = await Promise.all([
        supabase.from('favourites').select('property_id', { count: 'exact', head: true }).eq('student_id', user.id),
        supabase.from('enquiries').select('id', { count: 'exact', head: true }).eq('student_id', user.id),
      ]);
      if (active) {
        setSignedIn(true);
        setProfile(data || { email: user.email || '', phone_e164: user.phone || '' });
        setSavedCount(favourites.count || 0);
        setEnquiryCount(enquiries.count || 0);
        setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, []);

  async function logout() {
    await supabase?.auth.signOut();
    window.location.href = '/';
  }

  const fullName = `${profile.first_name || ''} ${profile.last_name || ''}`.trim() || 'Student';

  return <main className="page-shell"><Header /><div className="profile-wrap">
    {loading ? <div className="empty">Loading your profile…</div> : !signedIn ? <section className="status-page"><div className="status-icon"><LockKeyhole /></div><h1>Sign in to your Findro profile</h1><p>Your saved homes, enquiries and account details are available after login.</p><Link className="button" href="/login?next=/profile">Login / Sign Up</Link></section> : <>
      <div className="profile-hero"><div className="profile-avatar"><UserRound size={35}/></div><div><h1>Hello {fullName}</h1><p>{profile.phone_e164 || 'Phone number not available'}{profile.college ? ` · ${profile.college}` : ''}</p></div></div>
      <section className="profile-summary-grid"><Link href="/favorites"><Heart/><b>{savedCount}</b><span>Saved homes</span></Link><Link href="/my-enquiries"><MessageSquare/><b>{enquiryCount}</b><span>My enquiries</span></Link></section>
      <section className="settings-panel"><h2>Account Settings</h2><Link href="/profile/edit"><UserRound/> Edit Profile <ChevronRight/></Link><Link href="/profile/notifications"><Bell/> Notifications <ChevronRight/></Link></section>
      <section className="settings-panel"><h2>My Activity</h2><Link href="/favorites"><Star/> Saved Homes <ChevronRight/></Link><Link href="/my-enquiries"><MessageSquare/> My Enquiries <ChevronRight/></Link><Link href="/explore"><House/> Explore Rooms <ChevronRight/></Link></section>
      <section className="settings-panel"><h2>Legal & Info</h2><Link href="/about"><HelpCircle/> About Us <ChevronRight/></Link><Link href="/terms"><FileText/> Terms & Conditions <ChevronRight/></Link><Link href="/privacy"><Shield/> Privacy Policy <ChevronRight/></Link></section>
      <div className="profile-actions"><button className="button logout-button" onClick={logout}><LogOut size={16}/> Logout</button></div>
    </>}
  </div></main>;
}
