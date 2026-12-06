'use client';
import Link from 'next/link';
import { Bell, Heart, Headphones, UserRound, House, Menu, X, Search } from 'lucide-react';
import { useState } from 'react';
export default function Header(){
 const [open,setOpen]=useState(false);
 return <header className="site-header">
  <Link href="/" className="brand" aria-label="findro home"><span>findro</span></Link>
  <nav className={open?'nav-open':''}><Link href="/explore">Explore</Link><Link href="/#universities">Universities</Link><Link href="/#categories">Categories</Link><Link href="/dashboard">For owners</Link></nav>
  <div className="header-actions"><Link aria-label="Notifications" href="/login"><Bell size={19}/></Link><Link aria-label="Favourites" href="/favorites"><Heart size={20}/></Link><Link aria-label="Support" href="/profile"><Headphones size={19}/></Link><Link aria-label="Profile" href="/profile"><UserRound size={20}/></Link><Link className="button button-small header-login" href="/login">Login</Link></div>
  <button className="mobile-menu" onClick={()=>setOpen(v=>!v)} aria-label="Toggle menu">{open?<X/>:<Menu/>}</button>
 </header>
}
