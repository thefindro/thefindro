'use client';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useParams } from 'next/navigation';
import { ArrowLeft, MapPin, Star, Wifi, ShieldCheck, Phone, MessageCircle, LockKeyhole, CheckCircle2, Mail, Flag, X } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { mapDatabaseProperty } from '@/lib/property-mapper';
import FavoriteButton from '@/components/FavoriteButton';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { properties, type Property, type RoomOption } from '@/lib/data';
import { readProperties, saveReport } from '@/lib/demo-store';

type OwnerContact = { owner_name: string; phone_e164: string; whatsapp_e164: string; email?: string | null };
type Review = { id: string; rating: number; body: string; display_name?: string; created_at: string; verification_type?: string };

export default function PropertyPage() {
  const { id } = useParams<{ id: string }>();
  const [property, setProperty] = useState<Property>(properties.find(item => item.id === id) || properties[0]);
  const [similar, setSimilar] = useState<Property[]>([]);
  const [contact, setContact] = useState<OwnerContact | null>(null);
  const [contactError, setContactError] = useState('');
  const [loadingContact, setLoadingContact] = useState(false);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewEligible, setReviewEligible] = useState(false);
  const [reviewText, setReviewText] = useState('');
  const [reviewRating, setReviewRating] = useState('5');
  const [reviewMessage, setReviewMessage] = useState('');
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('Incorrect information');
  const [reportDetails, setReportDetails] = useState('');
  const [reportMessage, setReportMessage] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!supabase) {
        const localAll = readProperties();
        const local = localAll.find(item => item.id === id);
        if (active && local) { setProperty(local); setSimilar(localAll.filter(item => item.id !== id && item.status === 'published' && item.type === local.type).slice(0, 2)); }
        return;
      }
      const { data: row } = await supabase.from('properties')
        .select('*,property_images(storage_path,sort_order),property_rooms(*)')
        .eq('slug', id).maybeSingle();
      if (active && row) {
        const mapped = mapDatabaseProperty(row);
        setProperty(mapped);
        const { data: similarRows } = await supabase.from('properties').select('*,property_images(storage_path,sort_order),property_rooms(*)').eq('status','published').eq('city','Kolkata').eq('property_type',row.property_type).neq('slug',id).limit(2);
        if (active && similarRows) setSimilar(similarRows.map(mapDatabaseProperty));
      }
      const { data: sessionData } = await supabase.auth.getSession();
      if (sessionData.session) {
        setLoadingContact(true);
        const { data, error } = await supabase.rpc('get_property_contact', { p_property_slug: id });
        if (!active) return;
        if (error) {
          setContact(null);
          setContactError(error.message.toLowerCase().includes('student account') ? 'Please sign in with a student account to view owner contact details.' : 'Owner contact details are not available yet.');
        } else if (data?.[0]) {
          setContact(data[0]); setContactError('');
        } else {
          setContact(null); setContactError('Owner contact details have not been added yet.');
        }
        setLoadingContact(false);
        const { data: eligibility } = await supabase.rpc('can_review_property', { p_property_slug: id });
        if (active) setReviewEligible(Boolean(eligibility));
      } else if (active) {
        setContact(null); setContactError(''); setReviewEligible(false);
      }
      const { data: reviewRows } = await supabase.from('reviews').select('id,rating,body,display_name,created_at,verification_type').eq('property_id', row?.id || '').order('created_at', { ascending: false });
      if (active && reviewRows) setReviews(reviewRows as Review[]);
      const viewKey = `findro-viewed-${id}`;
      if (!sessionStorage.getItem(viewKey)) {
        await supabase.rpc('track_property_view', { p_property_slug: id });
        sessionStorage.setItem(viewKey, '1');
      }
    }
    load();
    const authSubscription = supabase?.auth.onAuthStateChange(() => { load(); });
    return () => { active = false; authSubscription?.data.subscription.unsubscribe(); };
  }, [id]);

  const availableRooms = useMemo(() => property.rooms.filter(room => room.status === 'available'), [property.rooms]);


  async function submitReport(event: FormEvent) {
    event.preventDefault(); setBusy(true); setReportMessage('');
    if (supabase) {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) { setBusy(false); setReportMessage('Please log in before reporting a property.'); return; }
      const { error } = await supabase.from('property_reports').insert({ property_id: property.dbId, reporter_id: userData.user.id, reason: reportReason, details: reportDetails });
      setBusy(false);
      setReportMessage(error ? error.message : 'Thank you. Your report has been sent to Findro admins.');
    } else {
      saveReport({ propertyId: property.id, reason: reportReason, details: reportDetails });
      setBusy(false); setReportMessage('Preview report saved locally. Connect Supabase to send it to the admin team.');
    }
  }

  async function submitReview(event: FormEvent) {
    event.preventDefault(); setBusy(true); setReviewMessage('');
    if (!supabase) { setBusy(false); setReviewMessage('Review submission becomes available after Supabase and review verification are configured.'); return; }
    const { error } = await supabase.rpc('submit_property_review', { p_property_slug: id, p_rating: Number(reviewRating), p_body: reviewText });
    setBusy(false);
    if (error) setReviewMessage(error.message);
    else { setReviewMessage('Your verified review has been submitted.'); setReviewText(''); }
  }

  return <main className="page-shell"><Header />
    <div className="back-row"><Link href="/explore"><ArrowLeft size={16} /> Back to homes</Link><span>Home / Kolkata / {property.title}</span></div>
    <div className="detail-gallery">{property.images.slice(0, 3).map((src, index) => <div className={index === 0 ? 'gallery-main' : 'gallery-side'} key={src}><Image src={src} alt={`${property.title} photo ${index + 1}`} fill sizes="(max-width:700px) 100vw, 50vw" /></div>)}</div>
    <div className="detail-layout"><section className="detail-main">
      <div className="detail-title"><div><span className={property.available ? 'available' : 'status-unavailable'}>{property.available ? '✓ Available rooms' : 'Currently unavailable'}</span><h1>{property.title}</h1><p className="muted"><MapPin size={15} /> {property.area}, Kolkata, West Bengal</p></div><FavoriteButton propertyId={property.id} /></div>
      <div className="detail-stats"><span><Star size={16} fill="currentColor" /> {reviews.length ? (reviews.reduce((sum, item) => sum + item.rating, 0) / reviews.length).toFixed(1) : 'New'} ({reviews.length} reviews)</span><span><ShieldCheck size={16} /> {property.verified ? 'Owner verified' : 'Verification pending'}</span><span><Wifi size={16} /> Student accommodation</span></div>
      <h2>About this property</h2><p className="body-copy">{property.description}</p>
      <h2>Room availability</h2>
      {property.rooms.length > 0 ? <div className="room-option-list">{property.rooms.map((room: RoomOption) => <div className="room-option" key={room.id}><div><b>{room.name}</b><small>{room.type} · {room.genderPreference}</small></div><div><strong>₹{room.rent.toLocaleString('en-IN')}<small>/ month</small></strong><span className={room.status === 'available' ? 'available' : 'status-unavailable'}>{room.status}</span></div></div>)}</div> : <p className="muted">Contact the owner for current room availability.</p>}
      <h2>Amenities</h2><div className="amenities">{property.amenities.map(amenity => <span key={amenity}><CheckCircle2 size={15} />{amenity}</span>)}</div>
      <h2>Property information</h2><div className="property-facts"><div><small>Accommodation type</small><b>{property.type}</b></div><div><small>Gender preference</small><b>{property.genderPreference}</b></div><div><small>Furnishing</small><b>{property.furnishing}</b></div><div><small>Food</small><b>{property.foodIncluded ? 'Included' : 'Not included'}</b></div><div><small>Security deposit</small><b>₹{property.deposit.toLocaleString('en-IN')}</b></div></div>
      <h2>Location</h2><div className="location-box"><MapPin /><div><b>{property.address}</b><p className="muted">{property.area}, Kolkata</p></div></div>
      <div className="review-heading"><h2>Reviews and ratings</h2><span>{reviews.length} reviews</span></div>
      {reviews.length > 0 ? <div className="review-list">{reviews.map(review => <article className="review-item" key={review.id}><div className="review-meta"><b>{review.display_name || 'Verified student'}</b><span><Star size={13} fill="currentColor" /> {review.rating}/5</span></div><p>{review.body}</p><small>{review.verification_type === 'former_tenant' ? 'Former tenant' : 'Verified visitor'} · {new Date(review.created_at).toLocaleDateString('en-IN')}</small></article>)}</div> : <p className="muted">No student reviews yet.</p>}
      {reviewEligible && <form className="review-form" onSubmit={submitReview}><b>Share your experience</b><select value={reviewRating} onChange={event => setReviewRating(event.target.value)}><option value="5">5 — Excellent</option><option value="4">4 — Good</option><option value="3">3 — Average</option><option value="2">2 — Poor</option><option value="1">1 — Very poor</option></select><textarea value={reviewText} onChange={event => setReviewText(event.target.value)} required minLength={10} placeholder="Tell other students about your experience" rows={3} /><button className="button button-small" disabled={busy}>Submit review</button>{reviewMessage && <small className="hint">{reviewMessage}</small>}</form>}
      <div className="report-row"><span>Notice something wrong with this listing?</span><button className="text-button" onClick={() => setReportOpen(true)}><Flag size={14} /> Report property</button></div>
    </section>
    <aside className="contact-card"><span className="eyebrow">MONTHLY RENT</span><div className="rent">₹{property.rent.toLocaleString('en-IN')}<small>/month</small></div><p className="muted">Security deposit: ₹{property.deposit.toLocaleString('en-IN')}</p><div className="owner-row"><div className="avatar">{(contact?.owner_name || property.owner)[0]}</div><div><b>{contact?.owner_name || property.owner}</b><small>Property owner</small></div>{property.verified && <span className="verified"><ShieldCheck size={14} /> Verified</span>}</div>
      <div className="contact-lock"><div className="contact-line"><Phone size={18} /><div><small>Phone number</small><b className={!contact ? 'blurred' : ''}>{contact ? contact.phone_e164 : '+91 98XXXXXX10'}</b></div></div><div className="contact-line"><MessageCircle size={18} /><div><small>WhatsApp contact</small><b className={!contact ? 'blurred' : ''}>{contact ? contact.whatsapp_e164 : '+91 98XXXXXX10'}</b></div></div><div className="contact-line"><Mail size={18} /><div><small>Email address</small><b className={!contact ? 'blurred' : ''}>{contact?.email || 'owner@example.com'}</b></div></div>
        {!contact && <div className="lock-overlay"><LockKeyhole size={24} /><b>Owner contact is locked</b><p>Log in with your student account to view phone, WhatsApp and email details.</p><Link href={'/login?next=/property/' + property.id} className="button">Login / Sign Up</Link></div>}
      </div>
      {contact ? <div className="contact-actions"><a className="button" href={'tel:' + contact.phone_e164}><Phone size={16} /> Call owner</a><a className="button whatsapp" target="_blank" rel="noreferrer" href={'https://wa.me/' + contact.whatsapp_e164.replace('+', '')}><MessageCircle size={16} /> WhatsApp</a>{contact.email && <a className="button button-outline" href={'mailto:' + contact.email}><Mail size={16} /> Email</a>}</div> : <>{loadingContact && <p className="hint">Checking your student session…</p>}{contactError && <p className="hint">{contactError}</p>}</>}
      <small className="contact-note">Never pay a deposit before visiting and verifying the property.</small>
    </aside></div>
    {similar.length > 0 && <section className="section"><div className="section-heading"><h2>Similar properties in Kolkata</h2><Link href="/explore">View all</Link></div><div className="property-grid">{similar.map(item => <article className="property-card" key={item.id}><Link href={'/property/' + item.id} className="property-image"><Image src={item.image} alt={item.title} fill sizes="50vw" /></Link><div className="property-info"><b>{item.title}</b><span className="muted">{item.area}, Kolkata</span><strong>₹{item.rent.toLocaleString('en-IN')} <small>/ month</small></strong></div><Link className="explore-link" href={'/property/' + item.id}>View Details</Link></article>)}</div></section>}
    <Footer />
    {reportOpen && <div className="modal-backdrop" role="presentation"><form className="report-modal" onSubmit={submitReport}><div className="filter-panel-heading"><h2>Report this property</h2><button type="button" onClick={() => setReportOpen(false)} aria-label="Close"><X /></button></div><p className="muted">Tell our admin team what seems incorrect or unsafe.</p><label>Reason<select value={reportReason} onChange={event => setReportReason(event.target.value)}><option>Incorrect information</option><option>Suspicious or fraudulent listing</option><option>Property is unavailable</option><option>Inappropriate content</option><option>Other</option></select></label><label>Details<textarea rows={4} value={reportDetails} onChange={event => setReportDetails(event.target.value)} placeholder="Add useful details (optional)" /></label>{reportMessage && <small className="hint">{reportMessage}</small>}<button className="button full" disabled={busy}>{busy ? 'Submitting…' : 'Submit report'}</button></form></div>}
  </main>;
}
