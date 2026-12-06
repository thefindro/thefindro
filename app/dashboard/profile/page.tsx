'use client';
import Link from 'next/link';
import { useEffect, useState, type FormEvent, type ChangeEvent } from 'react';
import { ArrowLeft, Save, ShieldCheck, UploadCloud, FileCheck2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import LandlordGuard from '@/components/LandlordGuard';

export default function OwnerProfile() {
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [documentType, setDocumentType] = useState('Government identity proof');
  const [document, setDocument] = useState<File | null>(null);
  const [verificationStatus, setVerificationStatus] = useState('Not submitted');
  const [phoneVerified, setPhoneVerified] = useState(false);
  const [isApprovedLandlord, setIsApprovedLandlord] = useState(false);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    async function load() {
      if (!supabase) return;
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) return;
      setPhone(userData.user.phone || '');
      setEmail(userData.user.email || '');
      const { data: profile } = await supabase.from('profiles').select('role,landlord_status,phone_verified,identity_verification_status,email,phone_e164').eq('id', userData.user.id).maybeSingle();
      if (profile) { setPhoneVerified(Boolean(profile.phone_verified)); setIsApprovedLandlord(profile.role === 'landlord' && profile.landlord_status === 'approved'); setVerificationStatus(profile.identity_verification_status.replaceAll('_', ' ')); setPhone(profile.phone_e164 || userData.user.phone || ''); setEmail(profile.email || userData.user.email || ''); }
    }
    load();
  }, []);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) { setMessage('Configure Supabase to securely save real owner contact details.'); return; }
    const format = (value: string) => { const digits = value.replace(/\D/g, ''); return value.trim().startsWith('+') ? '+' + digits : '+91' + digits; };
    setBusy(true);
    const { error } = await supabase.rpc('save_owner_contact', { p_phone_e164: format(phone), p_whatsapp_e164: format(whatsapp || phone), p_email: email || null });
    setBusy(false);
    setMessage(error ? error.message : 'Your private owner contact details were saved. Admin verification is still required before they appear to students.');
  }

  async function uploadDocument(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || !document) { setMessage('Choose an identity document and configure Supabase to submit it securely.'); return; }
    if (document.size > 10 * 1024 * 1024) { setMessage('The identity document must be smaller than 10 MB.'); return; }
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) { setMessage('Please log in first.'); return; }
    setBusy(true);
    const safeName = document.name.replace(/[^a-zA-Z0-9._-]/g, '-');
    const path = `${userData.user.id}/${Date.now()}-${safeName}`;
    const { error: uploadError } = await supabase.storage.from('owner-verification').upload(path, document, { upsert: false });
    if (uploadError) { setBusy(false); setMessage(uploadError.message); return; }
    const { error } = await supabase.from('owner_verification_documents').insert({ owner_id: userData.user.id, document_type: documentType, storage_path: path });
    setBusy(false);
    setMessage(error ? error.message : 'Identity document submitted securely. Findro admins will review it before approving your landlord account.');
    if (!error) { setVerificationStatus('pending'); setDocument(null); }
  }

  function onDocumentChange(event: ChangeEvent<HTMLInputElement>) { setDocument(event.currentTarget.files?.[0] || null); }

  return <LandlordGuard allowPending><main className="page-shell"><div className="back-row"><Link href="/dashboard"><ArrowLeft /> Dashboard</Link></div>
    <section className="form-card"><span className="eyebrow">LANDLORD WORKSPACE</span><h1>Owner Profile & Verification</h1><p>Your contact details are private. Students can see them only after logging in, and only after your owner account and property are verified.</p>
      <div className="verification-summary"><span><ShieldCheck /> Phone verification</span><b className={phoneVerified ? 'available' : 'status-pending'}>{phoneVerified ? 'Verified by OTP' : 'Not verified'}</b><span><FileCheck2 /> Identity verification</span><b className="status-pending">{verificationStatus}</b></div>
      {message && <div className="notice">{message}</div>}
      {isApprovedLandlord ? <form className="listing-form" onSubmit={save}><h2>Private contact details</h2><label>Verified phone number<input required value={phone} onChange={event => setPhone(event.target.value)} placeholder="+91 9876543210" /></label><label>WhatsApp number<input value={whatsapp} onChange={event => setWhatsapp(event.target.value)} placeholder="Same as verified phone if blank" /></label><label>Email address<input type="email" value={email} onChange={event => setEmail(event.target.value)} placeholder="name@example.com" /></label><button className="button full" disabled={busy}><Save size={16} /> {busy ? 'Saving…' : 'Save Contact Details'}</button></form> : <div className="notice">Your landlord account must be approved before saving owner contact details. You can submit your identity document below for admin review.</div>}
      <form className="listing-form verification-form" onSubmit={uploadDocument}><h2>Owner identity verification</h2><p className="muted">Upload a clear identity document for admin review. It is stored in a private bucket and is not visible to students.</p><label>Document type<select value={documentType} onChange={event => setDocumentType(event.target.value)}><option>Government identity proof</option><option>Property ownership document</option><option>Authorized property management document</option></select></label><label className="upload-box"><UploadCloud /> Select identity document<input type="file" accept="image/*,application/pdf" onChange={onDocumentChange} /></label>{document && <small>{document.name} · {(document.size / 1024 / 1024).toFixed(2)} MB</small>}<button className="button full" disabled={busy || !document}>{busy ? 'Uploading securely…' : 'Submit identity document'}</button></form>
      <small className="contact-note">Your phone number is verified through OTP. Findro admin approval is required to verify identity and contact information and to publish any property.</small>
    </section>
  </main></LandlordGuard>;
}
