'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

const motionTargets = [
  '.hero',
  '.quick-search-row',
  '.section-heading',
  '.university',
  '.live-feed',
  '.property-card',
  '.category',
  '.offer',
  '.partner',
  '.trust-strip',
  '.page-intro',
  '.filters',
  '.detail-gallery',
  '.detail-title',
  '.detail-stats',
  '.detail-main > *',
  '.contact-card',
  '.stat-card',
  '.dash-panel',
  '.form-card',
  '.auth-card',
  '.register-card',
  '.profile-card',
  '.notification-item',
  '.admin-queue-card',
  '.footer',
];

export default function ScrollMotion() {
  const pathname = usePathname();

  useEffect(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const elements = Array.from(document.querySelectorAll<HTMLElement>(motionTargets.join(',')));

    elements.forEach((element, index) => {
      element.classList.add('cinematic-reveal');
      if (element.matches('.university, .property-card, .category, .stat-card, .admin-queue-card')) {
        element.style.setProperty('--reveal-delay', `${(index % 4) * 45}ms`);
      }
    });

    if (reduceMotion || !('IntersectionObserver' in window)) {
      elements.forEach(element => element.classList.add('cinematic-visible'));
      return;
    }

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('cinematic-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -32px 0px' });

    elements.forEach(element => observer.observe(element));

    // Very restrained scroll response: a small hero image drift only.
    const heroImage = document.querySelector<HTMLElement>('.hero-photo');
    let frame = 0;

    const updateHero = () => {
      if (!heroImage || frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const rect = heroImage.getBoundingClientRect();
        const progress = Math.max(-1, Math.min(1, (window.innerHeight - rect.top) / (window.innerHeight + rect.height)));
        heroImage.style.setProperty('--hero-scroll-shift', `${(progress - 0.5) * 12}px`);
      });
    };

    updateHero();
    window.addEventListener('scroll', updateHero, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', updateHero);
      if (frame) window.cancelAnimationFrame(frame);
      heroImage?.style.removeProperty('--hero-scroll-shift');
    };
  }, [pathname]);

  return null;
}
