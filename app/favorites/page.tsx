'use client';
import Link from 'next/link';
import Image from 'next/image';
import { useEffect, useState } from 'react';
import { Heart, MapPin, Star, ShieldCheck } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { type Property } from '@/lib/data';
import { supabase } from '@/lib/supabase';
import { mapDatabaseProperty } from '@/lib/property-mapper';
import { readProperties } from '@/lib/demo-store';

export default function Favorites() {
  const [items, setItems] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [note, setNote] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      if (!supabase) {
        let saved: string[] = [];
        try { saved = JSON.parse(localStorage.getItem('findro-favorites') || '[]'); } catch { saved = []; }
        if (active) { setItems(readProperties().filter(item => item.status === 'published' && saved.includes(item.id))); setLoading(false); }
        return;
      }
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data, error } = await supabase.from('favourites')
          .select('property:properties!favourites_property_id_fkey(*,property_images(storage_path,sort_order),property_rooms(*))')
          .eq('student_id', user.id);
        if (active) {
          if (error) setNote(error.message);
          else setItems((data || []).map((row: any) => row.property).filter(Boolean).map(mapDatabaseProperty));
          setLoading(false);
        }
        return;
      }
      let saved: string[] = [];
      try { saved = JSON.parse(localStorage.getItem('findro-favorites') || '[]'); } catch { saved = []; }
      const { data, error } = await supabase.from('properties').select('*,property_images(storage_path,sort_order),property_rooms(*)').eq('status', 'published').eq('city', 'Kolkata').in('slug', saved.length ? saved : ['__no_saved_properties__']);
      if (active) { if (error) setNote(error.message); else setItems((data || []).map(mapDatabaseProperty)); setLoading(false); }
    }
    load();
    return () => { active = false; };
  }, []);

  async function remove(id: string) {
    if (supabase) {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data: property } = await supabase.from('properties').select('id').eq('slug', id).maybeSingle();
        if (property) await supabase.from('favourites').delete().eq('student_id', user.id).eq('property_id', property.id);
        setItems(current => current.filter(item => item.id !== id));
        return;
      }
    }
    try {
      const saved = JSON.parse(localStorage.getItem('findro-favorites') || '[]') as string[];
      const next = saved.filter(value => value !== id);
      localStorage.setItem('findro-favorites', JSON.stringify(next));
      setItems(current => current.filter(item => item.id !== id));
    } catch { setNote('Could not update your saved homes in browser storage.'); }
  }

  return <main className="page-shell"><Header /><div className="page-intro"><span className="eyebrow">YOUR SHORTLIST</span><h1>Saved homes</h1><p>Keep your favorite student accommodation options together.</p></div>
    {note && <p className="hint">{note}</p>}
    {loading ? <p className="hint">Loading saved homes…</p> : items.length ? <div className="explore-grid">{items.map(property => <article className="property-card" key={property.id}><Link href={'/property/' + property.id} className="property-image"><Image src={property.image} alt={property.title} fill sizes="(max-width:700px) 50vw, 33vw" /></Link><button className="favorite-toggle is-saved" aria-label="Remove saved property" onClick={() => remove(property.id)}><Heart size={17} fill="currentColor" /></button><div className="property-info"><b>{property.title}</b><span className="muted"><MapPin size={13} /> {property.area}, Kolkata</span><span className="rating">{property.reviews ? <><Star size={13} fill="currentColor" /> {property.rating.toFixed(1)}</> : 'New listing'}</span><strong>₹{property.rent.toLocaleString('en-IN')} <small>/ month</small></strong>{property.verified && <span className="verified"><ShieldCheck size={13} /> Owner verified</span>}</div><Link className="explore-link" href={'/property/' + property.id}>View Details</Link></article>)}</div> : <div className="empty"><Heart /><b>No saved homes yet</b><span>Tap the heart on a property card to keep it here.</span><Link className="button" href="/explore">Explore homes</Link></div>}
    <Footer /></main>;
}
