'use client';
import Link from 'next/link';
import { useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import { ArrowLeft, UploadCloud, CheckCircle2, ImagePlus, Plus, Trash2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { amenityOptions, genderPreferences, propertyTypes, roomTypes, type Property, type RoomOption } from '@/lib/data';
import { buildDemoProperty, writeProperty } from '@/lib/demo-store';
import LandlordGuard from '@/components/LandlordGuard';

 type RoomDraft = { name: string; type: string; genderPreference: RoomOption['genderPreference']; rent: string; deposit: string; status: RoomOption['status'] };
 const initialRoom: RoomDraft = { name: 'Room 1', type: 'Single sharing', genderPreference: 'Unisex', rent: '', deposit: '', status: 'available' };
 const localities = ['Salt Lake','New Town','Jadavpur','Garia','Ballygunge','Behala','Tollygunge','Park Street','Dum Dum','Shyambazar','Kasba','Rajarhat'];

export default function NewListing() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [previews, setPreviews] = useState<string[]>([]);
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>(['Wi-Fi','Water supply']);
  const [rooms, setRooms] = useState<RoomDraft[]>([initialRoom]);
  const [foodIncluded, setFoodIncluded] = useState(false);

  const availableCount = useMemo(() => rooms.filter(room => room.status === 'available').length, [rooms]);
  function updateRoom(index: number, key: keyof RoomDraft, value: string) {
    setRooms(current => current.map((room, i) => i === index ? { ...room, [key]: value } : room));
  }
  function toggleAmenity(value: string) {
    setSelectedAmenities(current => current.includes(value) ? current.filter(item => item !== value) : [...current, value]);
  }
  function choosePhotos(event: ChangeEvent<HTMLInputElement>) {
    const files: File[] = event.currentTarget.files ? Array.from(event.currentTarget.files) as File[] : [];
    if (files.length > 8) { setError('Upload up to 8 property photos.'); event.currentTarget.value = ''; return; }
    const invalid = files.find(file => !file.type.startsWith('image/') || file.size > 5 * 1024 * 1024);
    if (invalid) { setError('Choose image files smaller than 5 MB each.'); event.currentTarget.value = ''; return; }
    setError('');
    setPreviews(files.map(file => URL.createObjectURL(file)));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage(''); setError('');
    const form = event.currentTarget;
    const data = new FormData(form);
    const title = String(data.get('title') || '').trim();
    const type = String(data.get('property_type') || propertyTypes[0]);
    const locality = String(data.get('locality') || '');
    const university = String(data.get('university') || '');
    const furnishing = String(data.get('furnishing') || 'Unfurnished') as Property['furnishing'];
    const propertyGender = String(data.get('gender_preference') || 'Unisex') as Property['genderPreference'];
    const roomOptions: RoomOption[] = rooms.map((room, index) => ({
      id: `room-${index + 1}`, name: room.name.trim() || `Room ${index + 1}`, type: room.type,
      genderPreference: room.genderPreference, rent: Number(room.rent), deposit: Number(room.deposit || 0), status: room.status,
    }));
    if (!roomOptions.length || roomOptions.some(room => !room.rent || room.rent <= 0)) {
      setBusy(false); setError('Add at least one room and enter a valid monthly rent for every room.'); return;
    }
    const files: File[] = Array.from((form.querySelector('input[name="photos"]') as HTMLInputElement)?.files || []) as File[];

    if (!supabase) {
      const previewImages = previews;
      const demo = buildDemoProperty({
        title, type, locality, university, rent: Math.min(...roomOptions.map(room => room.rent)),
        deposit: Math.min(...roomOptions.map(room => room.deposit)), description: String(data.get('description') || ''),
        amenities: selectedAmenities, genderPreference: propertyGender, furnishing, foodIncluded, images: previewImages, rooms: roomOptions,
      });
      writeProperty(demo);
      setBusy(false); setMessage('Preview listing saved in this browser as Pending approval. Connect Supabase to upload and store photos, create owner accounts and publish after admin approval.');
      form.reset(); setRooms([initialRoom]); setSelectedAmenities(['Wi-Fi','Water supply']); setPreviews([]); return;
    }

    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (!userData.user || userError) { setBusy(false); setError('Please log in with your landlord account.'); return; }
    const { data: profile } = await supabase.from('profiles').select('role,landlord_status,phone_verified,identity_verification_status,contact_verified,account_status').eq('id', userData.user.id).maybeSingle();
    if (profile?.role !== 'landlord' || profile.landlord_status !== 'approved' || !profile.phone_verified || profile.identity_verification_status !== 'approved' || !profile.contact_verified || profile.account_status !== 'active') {
      setBusy(false); setError('Complete your owner identity and contact verification from Owner Profile before submitting a property.'); return;
    }

    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + Math.random().toString(36).slice(2, 7);
    const propertyPayload = {
      owner_id: userData.user.id, slug, title, property_type: type, room_type: roomOptions[0].type,
      city: 'Kolkata', locality, address: String(data.get('address') || ''), university,
      monthly_rent: Math.min(...roomOptions.map(room => room.rent)), security_deposit: Math.min(...roomOptions.map(room => room.deposit)),
      available_rooms: availableCount, description: String(data.get('description') || ''), amenities: selectedAmenities,
      gender_preference: propertyGender, furnishing, food_included: foodIncluded, status: 'pending', owner_verified: false,
    };
    const { data: created, error: createError } = await supabase.from('properties').insert(propertyPayload).select('id').single();
    if (createError || !created) { setBusy(false); setError(createError?.message || 'Could not create property.'); return; }

    const roomPayload = roomOptions.map(room => ({ property_id: created.id, room_name: room.name, room_type: room.type, gender_preference: room.genderPreference, monthly_rent: room.rent, security_deposit: room.deposit, status: room.status }));
    const { error: roomError } = await supabase.from('property_rooms').insert(roomPayload);
    if (roomError) setError(`Property saved, but room setup needs attention: ${roomError.message}`);

    const uploaded: { property_id: string; storage_path: string; sort_order: number }[] = [];
    for (let index = 0; index < files.length; index++) {
      const file = files[index];
      if (!file.type.startsWith('image/')) continue;
      const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, '-');
      const path = `${userData.user.id}/${slug}/${index}-${safe}`;
      const { error: uploadError } = await supabase.storage.from('property-images').upload(path, file, { upsert: false });
      if (!uploadError) uploaded.push({ property_id: created.id, storage_path: path, sort_order: index });
      else setError(`Property saved, but an image could not upload: ${uploadError.message}`);
    }
    if (uploaded.length) {
      const { error: imageError } = await supabase.from('property_images').insert(uploaded);
      if (imageError) setError(`Property saved, but image records failed: ${imageError.message}`);
    }
    setBusy(false); setMessage('Your property has been submitted for admin review. It will become visible to students only after approval.');
    form.reset(); setRooms([initialRoom]); setSelectedAmenities(['Wi-Fi','Water supply']); setPreviews([]);
  }

  return <LandlordGuard><main className="page-shell"><div className="back-row"><Link href="/dashboard/listings"><ArrowLeft /> My Listings</Link></div>
    <section className="form-card form-card-wide"><span className="eyebrow">LANDLORD WORKSPACE</span><h1>Add your property</h1><p>Share clear, accurate information so Kolkata students can find the right accommodation.</p>
      {message && <div className="notice"><CheckCircle2 size={17} /> {message}</div>}{error && <div className="notice error-notice">{error}</div>}
      <form className="listing-form" onSubmit={submit}>
        <label>Property title<input name="title" required placeholder="e.g. Student PG in Salt Lake" /></label>
        <div className="two-fields"><label>Accommodation type<select name="property_type">{propertyTypes.map(type => <option key={type}>{type}</option>)}</select></label><label>Property gender preference<select name="gender_preference">{genderPreferences.map(value => <option key={value}>{value}</option>)}</select></label></div>
        <div className="two-fields"><label>Locality in Kolkata<select name="locality" required defaultValue=""><option value="" disabled>Select locality</option>{localities.map(value => <option key={value}>{value}</option>)}</select></label><label>Nearby university<select name="university" defaultValue=""><option value="">Select university (optional)</option><option>Amity University Kolkata</option><option>Jadavpur University</option><option>Presidency University</option><option>Techno India University</option><option>University of Calcutta</option><option>University of Engineering and Management</option><option>St. Xavier’s University Kolkata</option></select></label></div>
        <label>Full property address<input name="address" required placeholder="House / street / landmark, locality, Kolkata" /></label>
        <div className="two-fields"><label>Furnishing<select name="furnishing"><option>Furnished</option><option>Semi-furnished</option><option>Unfurnished</option></select></label><label className="check-label">Food included<input type="checkbox" checked={foodIncluded} onChange={event => setFoodIncluded(event.target.checked)} /></label></div>
        <label>Description<textarea name="description" rows={4} placeholder="Describe rooms, house rules, facilities and nearby essentials." /></label>
        <section className="room-editor"><div className="room-editor-head"><div><b>Individual rooms</b><small>Set availability separately for each room.</small></div><button className="button button-small" type="button" onClick={() => setRooms(current => [...current, { ...initialRoom, name: `Room ${current.length + 1}` }])}><Plus size={15} /> Add room</button></div>
          {rooms.map((room, index) => <div className="room-editor-card" key={index}><div className="room-editor-title"><b>Room {index + 1}</b>{rooms.length > 1 && <button type="button" className="icon-action danger" onClick={() => setRooms(current => current.filter((_, i) => i !== index))} aria-label="Remove room"><Trash2 size={16} /></button>}</div><div className="room-form-grid"><label>Room name<input value={room.name} onChange={event => updateRoom(index, 'name', event.target.value)} placeholder="Room 101" /></label><label>Sharing type<select value={room.type} onChange={event => updateRoom(index, 'type', event.target.value)}>{roomTypes.map(type => <option key={type}>{type}</option>)}</select></label><label>Gender preference<select value={room.genderPreference} onChange={event => updateRoom(index, 'genderPreference', event.target.value)}>{genderPreferences.map(value => <option key={value}>{value}</option>)}</select></label><label>Monthly rent (₹)<input type="number" min="1" required value={room.rent} onChange={event => updateRoom(index, 'rent', event.target.value)} placeholder="6500" /></label><label>Security deposit (₹)<input type="number" min="0" value={room.deposit} onChange={event => updateRoom(index, 'deposit', event.target.value)} placeholder="6500" /></label><label>Availability<select value={room.status} onChange={event => updateRoom(index, 'status', event.target.value)}><option value="available">Available</option><option value="occupied">Occupied</option><option value="unavailable">Unavailable</option></select></label></div></div>)}
        </section>
        <section className="amenity-picker"><b>Facilities and amenities</b><div className="amenity-filter-list">{amenityOptions.map(item => <label key={item}><input type="checkbox" checked={selectedAmenities.includes(item)} onChange={() => toggleAmenity(item)} /> {item}</label>)}</div></section>
        <div className="notice">Owner contact details are managed separately in <Link href="/dashboard/profile">Owner Profile</Link> and are shared only with logged-in students after verification.</div>
        <label className="upload-box"><ImagePlus size={22} /> Upload property photos<input name="photos" type="file" accept="image/*" multiple onChange={choosePhotos} /></label>
        {previews.length > 0 && <div className="upload-preview">{previews.map((src, index) => <img key={src} src={src} alt={`Selected property photo ${index + 1}`} />)}</div>}
        <button className="button full" disabled={busy}>{busy ? 'Submitting property…' : 'Submit for Admin Review'}</button>
        <small className="contact-note">Every property is reviewed by Findro admins before publication. Room availability can be updated later from My Listings.</small>
      </form>
    </section>
  </main></LandlordGuard>;
}
