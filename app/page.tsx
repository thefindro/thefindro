
'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useEffect, useState } from 'react';

import {
  ArrowRight,
  ArrowUpRight,
  Heart,
  MapPin,
  Search,
  ShieldCheck,
  Wifi,
  Star,
} from 'lucide-react';

import FavoriteButton from '@/components/FavoriteButton';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

import {
  properties as previewProperties,
  universities,
  propertyTypes,
  type Property,
} from '@/lib/data';

import { supabase } from '@/lib/supabase';
import { mapDatabaseProperty } from '@/lib/property-mapper';

const FALLBACK_IMAGE = '/images/property-placeholder.jpg';

const categoryImages: Record<string, string> = {
  'PG accommodation':
    'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=500',

  'Private hostel':
    'https://images.unsplash.com/photo-1560185008-b033106af5c3?w=500',

  'Shared apartment':
    'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=500',

  'Private room':
    'https://images.unsplash.com/photo-1611892440504-42a792e24d32?w=500',

  'Studio apartment':
    'https://images.unsplash.com/photo-1493809842364-78817add7ffb?w=500',

  '1 BHK / 2 BHK flats':
    'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=500',

  'Co-living spaces':
    'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?w=500',
};

const universitySeals = ['✺', '◉', '✹', '◉', '✺', '✧', '✥'];

export default function Home() {
  const [featured, setFeatured] = useState<Property[]>(() => {
    if (supabase) {
      return [];
    }

    return previewProperties
      .filter(
        (property) =>
          property.city === 'Kolkata' &&
          property.status === 'published'
      )
      .slice(0, 2);
  });

  const [loadingFeatured, setLoadingFeatured] = useState(
    Boolean(supabase)
  );

  useEffect(() => {
    let active = true;

    async function loadFeatured() {
      const client = supabase;

      if (!client) {
        if (active) {
          setLoadingFeatured(false);
        }
        return;
      }

      try {
        const { data, error } = await client
          .from('properties')
          .select(
            '*,property_images(storage_path,sort_order),property_rooms(*)'
          )
          .eq('status', 'published')
          .eq('city', 'Kolkata')
          .order('created_at', { ascending: false })
          .limit(2);

        if (!active) return;

        if (error) {
          console.error('Error loading featured properties:', error);
          return;
        }

        if (data) {
          const mappedProperties = data.map((item) =>
            mapDatabaseProperty(item)
          );

          setFeatured(mappedProperties);
        }
      } catch (error) {
        console.error('Unable to load featured properties:', error);
      } finally {
        if (active) {
          setLoadingFeatured(false);
        }
      }
    }

    loadFeatured();

    return () => {
      active = false;
    };
  }, []);

  const latestFeatured = featured[0] ?? null;

  return (
    <main className="page-shell">
      <Header />

      {/* Search */}
      <form action="/explore" className="searchbar">
        <Search size={19} />

        <input
          name="q"
          placeholder="Search university, city or locality in Kolkata"
          aria-label="Search university, city or locality"
        />

        <button
          type="submit"
          className="search-submit"
          aria-label="Search"
        >
          <ArrowRight size={18} />
        </button>
      </form>

      {/* Hero */}
      <section className="hero">
        <div className="hero-copy">
          <h1>
            Find Your Perfect
            <br />
            Student Home
          </h1>

          <p>
            Discover comfortable and budget-friendly accommodation
            across Kolkata.
          </p>

          <div className="dots">
            <i />
            <i />
            <i />
          </div>
        </div>

        <div className="hero-photo" />
        <div className="hero-curtain" />
      </section>

      {/* Universities */}
      <section className="section" id="universities">
        <div className="section-heading">
          <h2>Explore by University</h2>
        </div>

        <div className="university-grid">
          {universities.map((university, index) => (
            <Link
              href={
                '/explore?university=' +
                encodeURIComponent(university)
              }
              className="university"
              key={university}
            >
              <span className={`uni-seal seal-${index}`}>
                {universitySeals[index % universitySeals.length]}
              </span>

              <b>{university}</b>
            </Link>
          ))}
        </div>
      </section>

      {/* Recently Added */}
      <section className="section">
        <div className="section-heading">
          <h2>Recently added in Kolkata</h2>

          <span className="live">
            <i />
            {supabase
              ? loadingFeatured
                ? 'Loading'
                : 'Approved listings'
              : 'Preview'}
          </span>
        </div>

        {latestFeatured ? (
          <Link
            href={`/property/${latestFeatured.id}`}
            className="live-feed"
          >
            <Image
              src={latestFeatured.image || FALLBACK_IMAGE}
              alt={latestFeatured.title || 'Student accommodation'}
              fill
              sizes="100vw"
            />

            <span className="live-pill">Kolkata</span>

            <b>
              <MapPin size={15} />
              {latestFeatured.area}, Kolkata
            </b>

            <span className="feed-dots">•••</span>
          </Link>
        ) : (
          <div className="live-feed live-feed-empty">
            <span>
              {loadingFeatured
                ? 'Loading approved Kolkata listings…'
                : 'New student accommodation listings will appear here.'}
            </span>
          </div>
        )}
      </section>

      {/* Popular Homes */}
      <section className="section">
        <div className="section-heading">
          <h2>Popular homes</h2>

          <Link href="/explore">
            See All <ArrowRight size={15} />
          </Link>
        </div>

        <div className="property-grid">
          {featured.map((property) => (
            <article
              className="property-card"
              key={property.id}
            >
              <Link
                href={`/property/${property.id}`}
                className="property-image"
              >
                <Image
                  src={property.image || FALLBACK_IMAGE}
                  alt={property.title || 'Student accommodation'}
                  fill
                  sizes="(max-width: 700px) 50vw, 50vw"
                />
              </Link>

              <FavoriteButton propertyId={property.id} />

              <div className="property-info">
                <b>{property.title}</b>

                <span className="muted">
                  <MapPin size={12} />
                  {property.area}, Kolkata
                </span>

                <span className="property-tags">
                  <small>{property.type}</small>
                  <small>{property.genderPreference}</small>
                </span>

                <span className="rating">
                  {property.reviews > 0 ? (
                    <>
                      <Star size={13} fill="currentColor" />
                      {property.rating.toFixed(1)}
                      <small>({property.reviews})</small>
                    </>
                  ) : (
                    'New listing'
                  )}
                </span>

                <strong>
                  ₹{property.rent.toLocaleString('en-IN')}
                  <small> / month</small>
                </strong>

                <span className="available">
                  ✓ {property.availableRooms} rooms available
                </span>

                {property.verified && (
                  <span className="verified">
                    <ShieldCheck size={13} />
                    Owner verified
                  </span>
                )}
              </div>

              <Link
                className="explore-link"
                href={`/property/${property.id}`}
              >
                View Details
              </Link>
            </article>
          ))}
        </div>

        {loadingFeatured && (
          <p className="hint">
            Loading approved Kolkata listings…
          </p>
        )}

        {!supabase && (
          <p className="preview-disclaimer">
            Sample listings are shown for design preview. Real owner
            listings will appear after they are submitted and approved.
          </p>
        )}

        {supabase && !loadingFeatured && featured.length === 0 && (
          <p className="muted">
            No approved property listings are available yet. Check back
            soon.
          </p>
        )}
      </section>

      {/* Accommodation Categories */}
      <section className="section" id="categories">
        <div className="section-heading">
          <h2>Browse accommodation types</h2>
        </div>

        <div className="category-grid category-grid-seven">
          {propertyTypes.map((type) => {
            const imageSrc = categoryImages[type] || FALLBACK_IMAGE;

            return (
              <Link
                href={`/explore?type=${encodeURIComponent(type)}`}
                className="category"
                key={type}
              >
                <div>
                  <Image
                    src={imageSrc}
                    alt={type}
                    fill
                    sizes="160px"
                  />
                </div>

                <b>{type}</b>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Offer */}
      <section className="offer">
        <div>
          <span>★ Made for students</span>

          <h2>Find a place that feels like home.</h2>

          <p>
            Explore student accommodation options across Kolkata and
            connect directly with property owners.
          </p>

          <Link href="/explore" className="button button-light">
            Explore Kolkata <ArrowUpRight size={15} />
          </Link>
        </div>

        <div className="offer-art">
          <div className="offer-house">⌂</div>
          <span>♧　♧　♧</span>
        </div>
      </section>

      {/* Partner */}
      <section className="partner">
        <div className="partner-icon">🤝</div>

        <div>
          <b>Become a Partner</b>
          <p>List your properties on Findro</p>
        </div>

        <Link href="/register/landlord" className="button">
          Join Now
        </Link>
      </section>

      {/* Trust */}
      <div className="trust-strip">
        <span>
          <ShieldCheck size={16} />
          Admin-reviewed listings
        </span>

        <span>
          <Wifi size={16} />
          Student-friendly amenities
        </span>

        <span>
          <Heart size={16} />
          Find a place to belong
        </span>
      </div>

      <Footer />
    </main>
  );
}
