'use client';

import { useEffect, useState, type MouseEvent } from 'react';
import { Heart } from 'lucide-react';
import { supabase } from '@/lib/supabase';

export default function FavoriteButton({ propertyId }: { propertyId: string }) {
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      if (!supabase) {
        try {
          const list = JSON.parse(localStorage.getItem('findro-favorites') || '[]') as string[];
          if (active) setSaved(list.includes(propertyId));
        } catch { if (active) setSaved(false); }
        return;
      }
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        try {
          const list = JSON.parse(localStorage.getItem('findro-favorites') || '[]') as string[];
          if (active) setSaved(list.includes(propertyId));
        } catch { if (active) setSaved(false); }
        return;
      }
      const { data: property } = await supabase.from('properties').select('id').eq('slug', propertyId).maybeSingle();
      if (!property) return;
      const { data } = await supabase.from('favourites').select('property_id').eq('student_id', user.id).eq('property_id', property.id).maybeSingle();
      if (active) setSaved(Boolean(data));
    }
    load();
    return () => { active = false; };
  }, [propertyId]);

  async function toggle(event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();
    if (busy) return;
    setBusy(true);
    setMessage('');

    if (supabase) {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data: property, error: propertyError } = await supabase.from('properties').select('id').eq('slug', propertyId).maybeSingle();
        if (propertyError || !property) {
          setMessage(propertyError?.message || 'This property is not available to save.');
          setBusy(false);
          return;
        }
        const change = saved
          ? await supabase.from('favourites').delete().eq('student_id', user.id).eq('property_id', property.id)
          : await supabase.from('favourites').insert({ student_id: user.id, property_id: property.id });
        if (change.error) setMessage(change.error.message);
        else setSaved(!saved);
        setBusy(false);
        return;
      }
    }

    try {
      const list = JSON.parse(localStorage.getItem('findro-favorites') || '[]') as string[];
      const next = list.includes(propertyId) ? list.filter(item => item !== propertyId) : [...list, propertyId];
      localStorage.setItem('findro-favorites', JSON.stringify(next));
      setSaved(next.includes(propertyId));
    } catch {
      setMessage('Browser storage is unavailable.');
    }
    setBusy(false);
  }

  return <button type="button" className={`favorite-toggle ${saved ? 'is-saved' : ''}`} aria-label={saved ? 'Remove from saved homes' : 'Save property'} aria-pressed={saved} aria-busy={busy} title={message || (saved ? 'Remove from saved homes' : 'Save property')} onClick={toggle} disabled={busy}><Heart size={17} fill={saved ? 'currentColor' : 'none'} /></button>;
}
