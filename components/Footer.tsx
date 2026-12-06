import Link from 'next/link';
import { House, Instagram, Facebook, MessageCircle } from 'lucide-react';
export default function Footer(){return <footer className="footer"><Link href="/" className="footer-brand"><House size={23}/> findro</Link><span>© {new Date().getFullYear()} FINDRO. Your perfect student home.</span><div><b>Follow Us</b><a href="#instagram" aria-label="Instagram"><Instagram size={18}/></a><a href="#facebook" aria-label="Facebook"><Facebook size={18}/></a><a href="#whatsapp" aria-label="WhatsApp"><MessageCircle size={18}/></a></div></footer>}
