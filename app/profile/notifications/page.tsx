'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import Header from '@/components/Header';
import { supabase } from '@/lib/supabase';
import { ArrowLeft, Bell, CheckCheck } from 'lucide-react';

type Notice = { id: string; title: string; body: string; read_at: string | null; created_at: string };

export default function Notifications() {
  const [items, setItems] = useState<Notice[]>([]);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);

  async function load() {
    if (!supabase) { setMessage('Notifications will appear here after Supabase is configured.'); setLoading(false); return; }
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setMessage('Log in to view your notifications.'); setLoading(false); return; }
    const { data, error } = await supabase.from('notifications').select('id,title,body,read_at,created_at').eq('user_id', user.id).order('created_at', { ascending: false }).limit(50);
    if (error) setMessage(error.message); else { setItems((data || []) as Notice[]); setMessage(data?.length ? '' : 'You are all caught up. New Findro updates will appear here.'); }
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  async function markRead(id: string) {
    if (!supabase) return;
    const { error } = await supabase.from('notifications').update({ read_at: new Date().toISOString() }).eq('id', id);
    if (error) setMessage(error.message); else setItems(current => current.map(item => item.id === id ? { ...item, read_at: new Date().toISOString() } : item));
  }

  return <main className="page-shell"><Header/><div className="back-row"><Link href="/profile"><ArrowLeft/> Back to profile</Link></div><section className="page-intro"><span className="eyebrow">ACCOUNT ACTIVITY</span><h1>Notifications</h1><p>Property updates and account messages from Findro.</p></section>
    {loading ? <p className="hint">Loading notifications…</p> : items.length ? <div className="notification-list">{items.map(item => <article className={`notification-item ${item.read_at ? 'is-read' : 'is-unread'}`} key={item.id}><div className="notification-icon"><Bell/></div><div><b>{item.title}</b><p>{item.body}</p><small>{new Date(item.created_at).toLocaleString('en-IN')}</small></div>{!item.read_at && <button className="button button-small button-outline" onClick={() => markRead(item.id)}><CheckCheck size={14}/> Mark read</button>}</article>)}</div> : <div className="empty"><Bell/>{message}</div>}
    {message && items.length > 0 && <p className="hint">{message}</p>}
  </main>;
}
