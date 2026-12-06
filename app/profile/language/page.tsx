import Link from 'next/link';
import { ArrowLeft, Globe } from 'lucide-react';
import Header from '@/components/Header';

export default function Language() {
  return <main className="page-shell"><Header/><div className="back-row"><Link href="/profile"><ArrowLeft/> Back to profile</Link></div><section className="form-card"><span className="eyebrow">ACCOUNT SETTINGS</span><h1>Language</h1><div className="language-selected"><Globe/><div><b>English</b><small>Findro is currently available in English.</small></div><span className="available">Selected</span></div><p className="muted">Additional languages may be introduced in a future release.</p></section></main>;
}
