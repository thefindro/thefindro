import type { Metadata } from 'next';
import './globals.css';
import ScrollMotion from '@/components/ScrollMotion';
export const metadata: Metadata = {
 title: 'findro — Your Perfect Student Home',
 description: 'Discover comfortable and affordable student accommodation near your university. Explore rooms and connect directly with property owners.',
 applicationName: 'FINDRO',
 keywords: ['student accommodation','student rooms','PG','hostel','room rental','India'],
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body><ScrollMotion />{children}</body></html>; }
