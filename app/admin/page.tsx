'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowLeft, ShieldCheck, Users, House, Flag, Eye, Star, Check, X, Ban, FileCheck2, RefreshCw, BadgeCheck, MessageSquare } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { mapDatabaseProperty } from '@/lib/property-mapper';
import { readOwnerProperties, readReports, updateProperty, updateReportStatus } from '@/lib/demo-store';
import type { Property } from '@/lib/data';

type UserRow = { id: string; first_name: string; last_name: string; email?: string; requested_role: string; role: string; landlord_status: string; phone_verified: boolean; identity_verification_status: string; contact_verified: boolean; account_status: string };
type PropertyRow = Property & { dbId?: string; ownerName?: string; ownerId?: string; adminNote?: string };
type ReportRow = { id: string; property_id: string; reason: string; details: string; status: string; created_at: string; property?: { title?: string; slug?: string } | null; reporter?: { first_name?: string; last_name?: string } | null };
type ReviewRow = { id: string; property_id: string; rating: number; body: string; display_name: string; status: string; created_at: string; property?: { title?: string } | null };
type AdminEnquiryRow = { id: string; status: string; created_at: string; student?: { first_name?: string; last_name?: string; email?: string; phone_e164?: string } | null; property?: { title?: string; slug?: string } | null };
type EligibleProperty = { id: string; title: string; slug: string };

export default function Admin() {
  const [isAdmin, setIsAdmin] = useState(false);
  const [preview, setPreview] = useState(!supabase);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [properties, setProperties] = useState<PropertyRow[]>([]);
  const [owners, setOwners] = useState<UserRow[]>([]);
  const [students, setStudents] = useState<UserRow[]>([]);
  const [reports, setReports] = useState<ReportRow[]>([]);
  const [reviews, setReviews] = useState<ReviewRow[]>([]);
  const [enquiries, setEnquiries] = useState<AdminEnquiryRow[]>([]);
  const [eligibleProperties, setEligibleProperties] = useState<EligibleProperty[]>([]);
  const [studentEmail, setStudentEmail] = useState('');
  const [eligibilityProperty, setEligibilityProperty] = useState('');
  const [eligibilityType, setEligibilityType] = useState('verified_visit');
  const [stats, setStats] = useState({ users: 0, properties: 0, reports: 0, views: 0, enquiries: 0 });

  async function loadData() {
    setMessage('');
    if (!supabase) {
      const local = readOwnerProperties().filter(item => item.status === 'pending');
      const localReports: ReportRow[] = readReports().map(report => ({ id: report.id, property_id: report.propertyId, reason: report.reason, details: report.details, status: report.status, created_at: report.createdAt }));
      setProperties(local); setReports(localReports);
      setStats({ users: 0, properties: local.length, reports: readReports().filter(report => report.status === 'open').length, views: 0, enquiries: 0 });
      setLoading(false); return;
    }
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) { setIsAdmin(false); setLoading(false); return; }
    const { data: profile } = await supabase.from('profiles').select('role').eq('id', userData.user.id).maybeSingle();
    if (profile?.role !== 'admin') { setIsAdmin(false); setLoading(false); return; }
    setIsAdmin(true);
    const [propertyResult, userResult, reportResult, reviewResult, publishedProperties, profileCount, propertyCount, reportCount, viewCount, enquiryCount, enquiryRows] = await Promise.all([
      supabase.from('properties').select('*,property_images(storage_path,sort_order),property_rooms(*)').eq('status', 'pending').order('created_at', { ascending: true }),
      supabase.from('profiles').select('id,first_name,last_name,email,requested_role,role,landlord_status,phone_verified,identity_verification_status,contact_verified,account_status').order('created_at', { ascending: false }).limit(200),
      supabase.from('property_reports').select('*,property:properties(title,slug),reporter:profiles(first_name,last_name)').order('created_at', { ascending: false }).limit(100),
      supabase.from('reviews').select('id,property_id,rating,body,display_name,status,created_at,property:properties(title)').order('created_at', { ascending: false }).limit(100),
      supabase.from('properties').select('id,title,slug').eq('status','published').order('title'),
      supabase.from('profiles').select('id', { count: 'exact', head: true }),
      supabase.from('properties').select('id', { count: 'exact', head: true }),
      supabase.from('property_reports').select('id', { count: 'exact', head: true }).eq('status', 'open'),
      supabase.from('property_views').select('id', { count: 'exact', head: true }),
      supabase.from('enquiries').select('id', { count: 'exact', head: true }),
      supabase.from('enquiries').select('id,status,created_at,property:properties!enquiries_property_id_fkey(title,slug),student:profiles!enquiries_student_id_fkey(first_name,last_name,email,phone_e164)').order('created_at', { ascending: false }).limit(100),
    ]);
    setProperties((propertyResult.data || []).map((row: any) => ({ ...mapDatabaseProperty(row), dbId: row.id, ownerId: row.owner_id, ownerName: row.owner?.first_name })));
    const profiles = (userResult.data || []) as UserRow[];
    setOwners(profiles.filter(user => user.requested_role === 'landlord' || user.role === 'landlord'));
    setStudents(profiles.filter(user => user.role === 'student' && user.requested_role !== 'landlord'));
    setReports((reportResult.data || []) as ReportRow[]);
    setReviews((reviewResult.data || []) as ReviewRow[]);
    setEnquiries((enquiryRows.data || []) as AdminEnquiryRow[]);
    setEligibleProperties((publishedProperties.data || []) as EligibleProperty[]);
    if (!eligibilityProperty && publishedProperties.data?.[0]) setEligibilityProperty(publishedProperties.data[0].id);
    setStats({ users: profileCount.count || 0, properties: propertyCount.count || 0, reports: reportCount.count || 0, views: viewCount.count || 0, enquiries: enquiryCount.count || 0 });
    setLoading(false);
  }

  useEffect(() => { let active = true; loadData().then(() => { if (!active) return; }); return () => { active = false; }; }, []);

  async function reviewProperty(item: PropertyRow, approve: boolean) {
    setMessage('');
    if (!supabase) { updateProperty(item.id, { status: approve ? 'published' : 'rejected', verified: approve }); await loadData(); setMessage('Preview listing status updated in this browser.'); return; }
    if (!item.dbId) return;
    const { error } = await supabase.rpc('admin_review_property', { p_property_id: item.dbId, p_approve: approve, p_note: approve ? 'Approved by Findro admin' : 'Rejected by Findro admin' });
    if (error) setMessage(error.message); else { setMessage(approve ? 'Property approved and published.' : 'Property rejected.'); await loadData(); }
  }

  async function reviewOwner(owner: UserRow, approve: boolean) {
    setMessage('');
    if (!supabase) { setMessage('Owner verification is available after Supabase is configured.'); return; }
    const { error } = await supabase.rpc('admin_review_owner', { p_owner_id: owner.id, p_approve: approve, p_identity_approved: true });
    if (error) setMessage(error.message); else { setMessage(approve ? 'Landlord approved.' : 'Landlord application rejected.'); await loadData(); }
  }

  async function openOwnerContact(owner: UserRow) {
    if (!supabase) return;
    const { data, error } = await supabase.rpc('admin_get_owner_contact', { p_owner_id: owner.id });
    if (error || !data?.[0]) { setMessage(error?.message || 'No owner contact record is available.'); return; }
    const contact = data[0];
    setMessage(`Owner phone: ${contact.phone_e164} · WhatsApp: ${contact.whatsapp_e164} · Email: ${contact.email || 'Not provided'}. Verify these details with the owner before approving contact.`);
  }

  async function verifyOwnerContact(owner: UserRow, approve: boolean) {
    if (!supabase) return;
    const { error } = await supabase.rpc('admin_verify_owner_contact', { p_owner_id: owner.id, p_approve: approve });
    if (error) setMessage(error.message); else { setMessage('Owner contact verification updated.'); await loadData(); }
  }

  async function setAccountStatus(user: UserRow, nextStatus: 'active' | 'suspended') {
    if (!supabase) { setMessage('Account controls require Supabase authentication.'); return; }
    const { error } = await supabase.rpc('admin_set_account_status', { p_user_id: user.id, p_status: nextStatus });
    if (error) setMessage(error.message); else { setMessage(`Account ${nextStatus}.`); await loadData(); }
  }

  async function updateReport(report: ReportRow, nextStatus: string) {
    if (!supabase) { updateReportStatus(report.id, nextStatus); await loadData(); return; }
    const { error } = await supabase.rpc('admin_update_report', { p_report_id: report.id, p_status: nextStatus });
    if (error) setMessage(error.message); else await loadData();
  }

  async function grantReviewEligibility() {
    if (!supabase || !studentEmail.trim() || !eligibilityProperty) return;
    const { data: student, error: studentError } = await supabase.from('profiles').select('id').eq('email', studentEmail.trim()).eq('role','student').maybeSingle();
    if (studentError || !student) { setMessage(studentError?.message || 'No student account found for that email.'); return; }
    const { error } = await supabase.rpc('admin_grant_review_eligibility', { p_student_id: student.id, p_property_id: eligibilityProperty, p_verification_type: eligibilityType });
    if (error) setMessage(error.message); else { setMessage('Student is now eligible to submit one verified review for this property.'); setStudentEmail(''); }
  }

  async function toggleReview(review: ReviewRow) {
    if (!supabase) { setMessage('Review moderation requires Supabase.'); return; }
    const { error } = await supabase.rpc('admin_set_review_status', { p_review_id: review.id, p_status: review.status === 'published' ? 'hidden' : 'published' });
    if (error) setMessage(error.message); else await loadData();
  }

  async function openOwnerDocument(ownerId: string) {
    if (!supabase) return;
    const { data, error } = await supabase.from('owner_verification_documents').select('storage_path').eq('owner_id', ownerId).order('created_at', { ascending: false }).limit(1).maybeSingle();
    if (error || !data?.storage_path) { setMessage('No owner identity document is available for this account.'); return; }
    const { data: signed, error: signedError } = await supabase.storage.from('owner-verification').createSignedUrl(data.storage_path, 60);
    if (signedError || !signed?.signedUrl) { setMessage(signedError?.message || 'Could not open the private document.'); return; }
    window.open(signed.signedUrl, '_blank', 'noopener,noreferrer');
  }

  if (supabase && !isAdmin && !loading) return <main className="page-shell"><section className="status-page"><div className="status-icon"><ShieldCheck /></div><h1>Admin access required</h1><p>This area is restricted to Findro administrators. Sign in with an authorized admin account.</p><Link className="button" href="/login?next=/admin">Admin login</Link><Link className="text-button" href="/">Back to Findro</Link></section></main>;

  return <main className="page-shell"><div className="back-row"><Link href="/"><ArrowLeft /> Back to website</Link><button className="text-button" onClick={() => { setLoading(true); loadData(); }}><RefreshCw size={14} /> Refresh data</button></div>
    <section className="page-intro"><span className="eyebrow">PLATFORM CONTROL</span><h1>Admin Dashboard</h1><p>Review landlords, approve listings and keep Findro safe for students.</p></section>
    {preview && <p className="preview-disclaimer">Preview mode: moderation actions affect only local demo listings. Configure Supabase and assign your first admin role to manage real accounts and reports.</p>}
    {message && <div className="notice">{message}</div>}
    <div className="stats-grid stats-grid-five"><div className="stat-card"><Users /><b>{stats.users}</b><span>Registered users</span></div><div className="stat-card"><House /><b>{stats.properties}</b><span>Total properties</span></div><div className="stat-card"><Flag /><b>{stats.reports}</b><span>Open reports</span></div><div className="stat-card"><Eye /><b>{stats.views}</b><span>Property views</span></div><div className="stat-card"><MessageSquare /><b>{stats.enquiries}</b><span>Total enquiries</span></div></div>
    <section className="admin-section"><div className="dash-section-head"><h2>Student enquiries</h2><span>{enquiries.length} recent</span></div>{enquiries.length ? <div className="enquiry-list">{enquiries.map(enquiry => <div className="enquiry-row" key={enquiry.id}><MessageSquare /><div><b>{`${enquiry.student?.first_name || 'Student'} ${enquiry.student?.last_name || ''}`.trim()} · {enquiry.property?.title || 'Property enquiry'}</b><small>{enquiry.student?.email || 'No email'} · {enquiry.student?.phone_e164 || 'No phone'} · {new Date(enquiry.created_at).toLocaleString('en-IN')}</small></div><span className={enquiry.status === 'closed' ? 'status-rejected' : enquiry.status === 'responded' ? 'available' : 'status-pending'}>{enquiry.status}</span>{enquiry.property?.slug && <Link className="button button-small button-outline" href={'/property/' + enquiry.property.slug}>View property</Link>}</div>)}</div> : <div className="empty compact-empty"><MessageSquare /><span>Student enquiries will appear here when students unlock owner contacts.</span></div>}</section>
    <section className="admin-section"><div className="dash-section-head"><h2>Property approval queue</h2><span>{properties.length} pending</span></div>{properties.length ? <div className="admin-queue">{properties.map(item => <article className="admin-queue-card" key={item.id}><div className="admin-queue-image"><img src={item.image} alt={item.title} /></div><div className="admin-queue-content"><b>{item.title}</b><span>{item.area}, Kolkata · ₹{item.rent.toLocaleString('en-IN')} / month</span><small>{item.type} · {item.genderPreference} · {item.availableRooms} available rooms</small><div className="admin-actions"><button className="button button-small" onClick={() => reviewProperty(item, true)}><Check size={14} /> Approve</button><button className="button button-small button-danger" onClick={() => reviewProperty(item, false)}><X size={14} /> Reject</button></div></div></article>)}</div> : <div className="empty compact-empty"><FileCheck2 /><b>No pending property submissions</b><span>New owner listings will appear here for admin review.</span></div>}</section>
    <section className="admin-section"><div className="dash-section-head"><h2>Landlord verification</h2><span>{owners.filter(owner => owner.landlord_status === 'pending').length} pending</span></div>{owners.length ? <div className="enquiry-list">{owners.map(owner => <div className="enquiry-row admin-user-row" key={owner.id}><div className="avatar">{owner.first_name?.[0] || 'L'}</div><div><b>{`${owner.first_name} ${owner.last_name}`.trim() || 'Landlord applicant'}</b><small>{owner.email || 'No email'} · Phone {owner.phone_verified ? 'verified' : 'not verified'} · Identity {owner.identity_verification_status} · Contact {owner.contact_verified ? 'verified' : 'pending'}</small></div><span className={owner.landlord_status === 'approved' ? 'available' : 'status-pending'}>{owner.landlord_status}</span><button className="button button-small button-outline" onClick={() => setAccountStatus(owner, owner.account_status === 'active' ? 'suspended' : 'active')}>{owner.account_status === 'active' ? 'Suspend account' : 'Reactivate account'}</button><button className="button button-small button-outline" onClick={() => openOwnerDocument(owner.id)}>View ID</button>{owner.landlord_status === 'pending' && <><button className="button button-small" disabled={!owner.phone_verified} onClick={() => reviewOwner(owner, true)}><Check size={14} /> Verify identity</button><button className="icon-action danger" onClick={() => reviewOwner(owner, false)} aria-label="Reject landlord"><X size={16} /></button></>}{owner.landlord_status === 'approved' && !owner.contact_verified && <><button className="button button-small button-outline" onClick={() => openOwnerContact(owner)}>View contact</button><button className="button button-small" onClick={() => verifyOwnerContact(owner, true)}><ShieldCheck size={14} /> Verify contact</button></>}</div>)}</div> : <div className="empty compact-empty"><Users /><span>No landlord applications to review.</span></div>}</section>
    <section className="admin-section"><div className="dash-section-head"><h2>Student accounts</h2><span>{students.length} shown</span></div>{students.length ? <div className="enquiry-list">{students.map(student => <div className="enquiry-row admin-user-row" key={student.id}><div className="avatar">{student.first_name?.[0] || 'S'}</div><div><b>{`${student.first_name} ${student.last_name}`.trim() || 'Student'}</b><small>{student.email || 'No email'} · {student.phone_verified ? 'Phone verified' : 'Phone not verified'}</small></div><span className={student.account_status === 'active' ? 'available' : 'status-rejected'}>{student.account_status}</span><button className="button button-small button-outline" onClick={() => setAccountStatus(student, student.account_status === 'active' ? 'suspended' : 'active')}><Ban size={14} /> {student.account_status === 'active' ? 'Suspend' : 'Reactivate'}</button></div>)}</div> : <div className="empty compact-empty"><Users /><span>Student accounts will appear here after registrations.</span></div>}</section>
    <section className="admin-section"><div className="dash-section-head"><h2>Reported properties</h2><span>{reports.filter(report => report.status === 'open').length} open</span></div>{reports.length ? <div className="enquiry-list">{reports.map(report => <div className="enquiry-row" key={report.id}><Flag /><div><b>{report.property?.title || 'Reported listing'}</b><small>{report.reason} · {report.details || 'No additional details'}</small></div><span>{report.status}</span><select value={report.status} onChange={event => updateReport(report, event.target.value)}><option value="open">Open</option><option value="investigating">Investigating</option><option value="resolved">Resolved</option><option value="dismissed">Dismissed</option></select></div>)}</div> : <div className="empty compact-empty"><Flag /><span>No property reports at the moment.</span></div>}</section>
    <section className="admin-section"><div className="dash-section-head"><h2>Verify review eligibility</h2><span>Admin-approved students only</span></div><div className="review-eligibility-form"><label>Student email<input value={studentEmail} onChange={event => setStudentEmail(event.target.value)} type="email" placeholder="student@example.com" /></label><label>Property<select value={eligibilityProperty} onChange={event => setEligibilityProperty(event.target.value)}><option value="">Select property</option>{eligibleProperties.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}</select></label><label>Verification type<select value={eligibilityType} onChange={event => setEligibilityType(event.target.value)}><option value="verified_visit">Verified visitor</option><option value="former_tenant">Former tenant</option></select></label><button className="button button-small" onClick={grantReviewEligibility} disabled={!studentEmail || !eligibilityProperty}><BadgeCheck size={14} /> Grant review access</button></div></section>
    <section className="admin-section"><div className="dash-section-head"><h2>Reviews and ratings</h2><span>{reviews.length} shown</span></div>{reviews.length ? <div className="enquiry-list">{reviews.map(review => <div className="enquiry-row" key={review.id}><Star /><div><b>{review.property?.title || 'Property review'} · {review.rating}/5</b><small>{review.display_name} · {review.body}</small></div><span>{review.status}</span><button className="button button-small button-outline" onClick={() => toggleReview(review)}>{review.status === 'published' ? 'Hide review' : 'Publish review'}</button></div>)}</div> : <div className="empty compact-empty"><Star /><span>Reviews will appear here after verified students submit them.</span></div>}</section>
  </main>;
}
