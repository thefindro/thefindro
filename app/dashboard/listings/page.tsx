'use client';
import Link from 'next/link';
import Image from 'next/image';
import { useEffect, useState } from 'react';
import { ArrowLeft, Plus, Pencil, Trash2, Save, X, BedDouble } from 'lucide-react';
import { properties as sampleProperties, type Property, type RoomOption, propertyTypes, genderPreferences } from '@/lib/data';
import { supabase } from '@/lib/supabase';
import { mapDatabaseProperty } from '@/lib/property-mapper';
import { readOwnerProperties, removeProperty, updateProperty } from '@/lib/demo-store';
import LandlordGuard from '@/components/LandlordGuard';

export default function Listings() {
  const [items, setItems] = useState<Property[]>([]);
  const [status, setStatus] = useState('');
  const [editing, setEditing] = useState<Property | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editType, setEditType] = useState('');
  const [editLocality, setEditLocality] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [editRent, setEditRent] = useState('');
  const [editDeposit, setEditDeposit] = useState('');
  const [editGender, setEditGender] = useState<Property['genderPreference']>('Unisex');
  const [editFurnishing, setEditFurnishing] = useState<Property['furnishing']>('Unfurnished');
  const [editFood, setEditFood] = useState(false);
  const [editUniversity, setEditUniversity] = useState('');
  const [busy, setBusy] = useState(false);

  async function loadItems() {
    if (!supabase) { setItems(readOwnerProperties()); return; }
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) { setStatus('Log in with an approved landlord account to see your listings.'); return; }
    const { data, error } = await supabase.from('properties').select('*,property_images(storage_path,sort_order),property_rooms(*)').eq('owner_id', userData.user.id).order('created_at', { ascending: false });
    if (error) setStatus(error.message);
    else setItems((data || []).map(mapDatabaseProperty));
  }

  useEffect(() => { let active = true; async function load() { await loadItems(); if (!active) return; } load(); return () => { active = false; }; }, []);

  function startEdit(item: Property) { setEditing(item); setEditTitle(item.title); setEditDescription(item.description); setEditType(item.type); setEditLocality(item.area); setEditAddress(item.address); setEditRent(String(item.rent)); setEditDeposit(String(item.deposit)); setEditGender(item.genderPreference); setEditFurnishing(item.furnishing); setEditFood(item.foodIncluded); setEditUniversity(item.college === 'Kolkata university' ? '' : item.college); }
  async function saveEdit() {
    if (!editing) return; setBusy(true); setStatus('');
    if (!supabase) {
      updateProperty(editing.id, { title: editTitle, description: editDescription, type: editType, area: editLocality, address: editAddress, rent: Number(editRent), deposit: Number(editDeposit), genderPreference: editGender, furnishing: editFurnishing, foodIncluded: editFood, college: editUniversity });
      setItems(readOwnerProperties()); setEditing(null); setBusy(false); return;
    }
    const { error } = await supabase.from('properties').update({ title: editTitle, description: editDescription, property_type: editType, locality: editLocality, address: editAddress, monthly_rent: Number(editRent), security_deposit: Number(editDeposit), gender_preference: editGender, furnishing: editFurnishing, food_included: editFood, university: editUniversity || null }).eq('slug', editing.id);
    setBusy(false);
    if (error) setStatus(error.message); else { setEditing(null); await loadItems(); }
  }

  async function deleteListing(item: Property) {
    if (!window.confirm(`Delete “${item.title}”? This action cannot be undone.`)) return;
    if (!supabase) { removeProperty(item.id); setItems(readOwnerProperties()); return; }
    const { error } = await supabase.from('properties').delete().eq('slug', item.id);
    if (error) setStatus(error.message); else await loadItems();
  }

  async function changeRoomStatus(item: Property, room: RoomOption, nextStatus: RoomOption['status']) {
    const nextRooms = item.rooms.map(current => current.id === room.id ? { ...current, status: nextStatus } : current);
    const nextAvailable = nextRooms.filter(current => current.status === 'available').length;
    if (!supabase) {
      updateProperty(item.id, { rooms: nextRooms, availableRooms: nextAvailable, available: nextAvailable > 0 });
      setItems(readOwnerProperties()); return;
    }
    const { error } = await supabase.from('property_rooms').update({ status: nextStatus }).eq('id', room.id);
    if (!error) await supabase.from('properties').update({ available_rooms: nextAvailable }).eq('slug', item.id);
    if (error) setStatus(error.message); else await loadItems();
  }

  return <LandlordGuard><main className="page-shell"><div className="back-row"><Link href="/dashboard"><ArrowLeft /> Dashboard</Link><Link className="button" href="/dashboard/listings/new"><Plus /> Add Property</Link></div>
    <section className="page-intro"><span className="eyebrow">LANDLORD WORKSPACE</span><h1>My Listings</h1><p>Manage your properties and update availability for each room.</p></section>
    {status && <p className="hint">{status}</p>}
    {!supabase && <p className="preview-disclaimer">Preview mode: newly added listings and room-status changes are stored in this browser only. Set up Supabase for real accounts and cloud storage.</p>}
    {items.length === 0 ? <div className="empty"><BedDouble size={26} /><b>No listings yet</b><span>Your submitted properties will appear here. Add a property to get started.</span><Link className="button" href="/dashboard/listings/new">Add your first property</Link></div> : <div className="owner-listing-grid">{items.map(item => <article className="owner-listing-card" key={item.id}>
      <div className="owner-listing-image"><Image src={item.image} alt={item.title} fill sizes="(max-width:700px) 100vw, 40vw" /></div>
      <div className="owner-listing-body"><div className="owner-listing-heading"><div><b>{item.title}</b><small>{item.area}, Kolkata · ₹{item.rent.toLocaleString('en-IN')} / month</small></div><span className={item.status === 'published' ? 'available' : item.status === 'rejected' ? 'status-rejected' : 'status-pending'}>{item.status === 'published' ? 'Published' : item.status === 'rejected' ? 'Rejected' : 'Pending review'}</span></div>
        <div className="room-status-list"><b>Individual room availability</b>{item.rooms.map(room => <div className="room-status-row" key={room.id}><span><strong>{room.name}</strong><small>{room.type} · {room.genderPreference} · ₹{room.rent.toLocaleString('en-IN')}</small></span><select aria-label={`Availability for ${room.name}`} value={room.status} onChange={event => changeRoomStatus(item, room, event.target.value as RoomOption['status'])}><option value="available">Available</option><option value="occupied">Occupied</option><option value="unavailable">Unavailable</option></select></div>)}</div>
        <div className="owner-listing-actions"><button className="button button-small" onClick={() => startEdit(item)}><Pencil size={14} /> Edit</button><Link className="button button-small button-outline" href={'/property/' + item.id}>Preview</Link><button className="icon-action danger" onClick={() => deleteListing(item)} aria-label={`Delete ${item.title}`}><Trash2 size={16} /></button></div>
      </div>
    </article>)}</div>}
    {editing && <div className="modal-backdrop"><section className="report-modal edit-property-modal"><div className="filter-panel-heading"><h2>Edit property information</h2><button onClick={() => setEditing(null)} aria-label="Close"><X /></button></div><label>Property title<input value={editTitle} onChange={event => setEditTitle(event.target.value)} /></label><div className="two-fields"><label>Accommodation type<select value={editType} onChange={event => setEditType(event.target.value)}>{propertyTypes.map(type => <option key={type}>{type}</option>)}</select></label><label>Locality<input value={editLocality} onChange={event => setEditLocality(event.target.value)} /></label></div><label>Full address<input value={editAddress} onChange={event => setEditAddress(event.target.value)} /></label><label>Nearby university<input value={editUniversity} onChange={event => setEditUniversity(event.target.value)} placeholder="Optional" /></label><div className="two-fields"><label>Monthly rent (₹)<input type="number" min="1" value={editRent} onChange={event => setEditRent(event.target.value)} /></label><label>Security deposit (₹)<input type="number" min="0" value={editDeposit} onChange={event => setEditDeposit(event.target.value)} /></label></div><div className="two-fields"><label>Gender preference<select value={editGender} onChange={event => setEditGender(event.target.value as Property['genderPreference'])}>{genderPreferences.map(value => <option key={value}>{value}</option>)}</select></label><label>Furnishing<select value={editFurnishing} onChange={event => setEditFurnishing(event.target.value as Property['furnishing'])}><option>Furnished</option><option>Semi-furnished</option><option>Unfurnished</option></select></label></div><label className="check-label">Food included<input type="checkbox" checked={editFood} onChange={event => setEditFood(event.target.checked)} /></label><label>Description<textarea rows={4} value={editDescription} onChange={event => setEditDescription(event.target.value)} /></label><div className="notice">Changes to an already published listing return it to the admin approval queue.</div><div className="filter-panel-actions"><button className="button" disabled={busy || !editTitle.trim() || !editLocality.trim() || Number(editRent) <= 0} onClick={saveEdit}><Save size={15} /> {busy ? 'Saving…' : 'Save changes'}</button><button className="text-button" onClick={() => setEditing(null)}>Cancel</button></div></section></div>}
  </main></LandlordGuard>;
}
