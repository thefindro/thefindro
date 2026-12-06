'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Search, SlidersHorizontal, MapPin, Star, ShieldCheck, X } from 'lucide-react';
import FavoriteButton from '@/components/FavoriteButton';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { properties as sampleProperties, type Property, universities, propertyTypes, roomTypes, amenityOptions } from '@/lib/data';
import { supabase } from '@/lib/supabase';
import { mapDatabaseProperty } from '@/lib/property-mapper';
import { readProperties } from '@/lib/demo-store';

export default function Explore() {
  const [all, setAll] = useState<Property[]>(sampleProperties);
  const [q, setQ] = useState('');
  const [university, setUniversity] = useState('All universities');
  const [locality, setLocality] = useState('All localities');
  const [type, setType] = useState('All types');
  const [gender, setGender] = useState('Any');
  const [roomType, setRoomType] = useState('Any');
  const [furnishing, setFurnishing] = useState('Any');
  const [food, setFood] = useState('Any');
  const [max, setMax] = useState('25000');
  const [min, setMin] = useState('0');
  const [minDeposit, setMinDeposit] = useState('0');
  const [maxDeposit, setMaxDeposit] = useState('50000');
  const [amenities, setAmenities] = useState<string[]>([]);
  const [sort, setSort] = useState('recommended');
  const [showFilters, setShowFilters] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setQ(params.get('q') || '');
    setUniversity(params.get('university') || 'All universities');
    setLocality(params.get('locality') || 'All localities');
    setType(params.get('type') || 'All types');
  }, []);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!supabase) {
        setAll(readProperties().filter(property => property.status === 'published' && property.city === 'Kolkata'));
        return;
      }
      setLoading(true);
      const { data, error } = await supabase.from('properties')
        .select('*,property_images(storage_path,sort_order),property_rooms(*)')
        .eq('status', 'published').eq('city', 'Kolkata').order('created_at', { ascending: false });
      if (active && !error && data) setAll(data.map(mapDatabaseProperty));
      if (active) setLoading(false);
    }
    load();
    return () => { active = false; };
  }, []);

  const localities = useMemo(() => ['All localities', ...Array.from(new Set(all.map(item => item.area))).sort()], [all]);
  const filtered = useMemo(() => {
    const items = all.filter(property => {
      if (property.availableRooms <= 0 || !property.available) return false;
      const text = `${property.title} ${property.city} ${property.area} ${property.college} ${property.type}`.toLowerCase();
      const propertyHasGender = property.genderPreference === gender || property.rooms.some(room => room.genderPreference === gender);
      const propertyHasRoom = property.room.toLowerCase().includes(roomType.toLowerCase()) || property.rooms.some(room => room.type.toLowerCase().includes(roomType.toLowerCase()));
      return text.includes(q.toLowerCase())
        && (university === 'All universities' || property.college === university)
        && (locality === 'All localities' || property.area === locality)
        && (type === 'All types' || property.type === type)
        && (gender === 'Any' || propertyHasGender)
        && (roomType === 'Any' || propertyHasRoom)
        && (furnishing === 'Any' || property.furnishing === furnishing)
        && (food === 'Any' || (food === 'Included' ? property.foodIncluded : !property.foodIncluded))
        && property.rent >= Number(min || 0) && property.rent <= Number(max || 999999)
        && property.deposit >= Number(minDeposit || 0) && property.deposit <= Number(maxDeposit || 999999)
        && amenities.every(amenity => property.amenities.includes(amenity) || (amenity === 'Food included' && property.foodIncluded));
    });
    if (sort === 'rent-low') items.sort((a, b) => a.rent - b.rent);
    if (sort === 'rent-high') items.sort((a, b) => b.rent - a.rent);
    if (sort === 'newest') items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return items;
  }, [all, q, university, locality, type, gender, roomType, furnishing, food, min, max, minDeposit, maxDeposit, amenities, sort]);

  function toggleAmenity(value: string) {
    setAmenities(current => current.includes(value) ? current.filter(item => item !== value) : [...current, value]);
  }
  function resetFilters() {
    setQ(''); setUniversity('All universities'); setLocality('All localities'); setType('All types'); setGender('Any'); setRoomType('Any'); setFurnishing('Any'); setFood('Any'); setMin('0'); setMax('25000'); setMinDeposit('0'); setMaxDeposit('50000'); setAmenities([]); setSort('recommended');
  }

  return <main className="page-shell"><Header />
    <section className="page-intro"><span className="eyebrow">KOLKATA STUDENT ACCOMMODATION</span><h1>Explore student homes</h1><p>Find PGs, hostels, rooms and apartments across Kolkata.</p></section>
    <div className="explore-search-row">
      <div className="search-input"><Search size={18} /><input value={q} onChange={event => setQ(event.target.value)} placeholder="Search university, city or locality" aria-label="Search listings" /></div>
      <button className="button filter-trigger" onClick={() => setShowFilters(value => !value)}><SlidersHorizontal size={16} /> Filters {amenities.length > 0 ? `(${amenities.length})` : ''}</button>
    </div>
    <div className="filter-select-row">
      <select value={university} onChange={event => setUniversity(event.target.value)} aria-label="Filter by university"><option>All universities</option>{universities.map(item => <option key={item}>{item}</option>)}</select>
      <select value={locality} onChange={event => setLocality(event.target.value)} aria-label="Filter by locality">{localities.map(item => <option key={item}>{item}</option>)}</select>
      <select value={type} onChange={event => setType(event.target.value)} aria-label="Accommodation type"><option>All types</option>{propertyTypes.map(item => <option key={item}>{item}</option>)}</select>
      <select value={sort} onChange={event => setSort(event.target.value)} aria-label="Sort listings"><option value="recommended">Recommended</option><option value="rent-low">Rent: Low to high</option><option value="rent-high">Rent: High to low</option><option value="newest">Recently added</option></select>
    </div>
    {showFilters && <section className="advanced-filter-panel">
      <div className="filter-panel-heading"><b>Refine your search</b><button type="button" onClick={() => setShowFilters(false)} aria-label="Close filters"><X size={18} /></button></div>
      <div className="filter-field-grid">
        <label>Gender preference<select value={gender} onChange={event => setGender(event.target.value)}><option>Any</option><option>Boys</option><option>Girls</option><option>Unisex</option></select></label>
        <label>Room sharing<select value={roomType} onChange={event => setRoomType(event.target.value)}><option>Any</option>{roomTypes.map(item => <option key={item}>{item}</option>)}</select></label>
        <label>Furnishing<select value={furnishing} onChange={event => setFurnishing(event.target.value)}><option>Any</option><option>Furnished</option><option>Semi-furnished</option><option>Unfurnished</option></select></label>
        <label>Food<select value={food} onChange={event => setFood(event.target.value)}><option>Any</option><option>Included</option><option>Not included</option></select></label>
        <label>Minimum rent (₹)<input type="number" min="0" value={min} onChange={event => setMin(event.target.value)} /></label>
        <label>Maximum rent (₹)<input type="number" min="0" value={max} onChange={event => setMax(event.target.value)} /></label>
        <label>Minimum deposit (₹)<input type="number" min="0" value={minDeposit} onChange={event => setMinDeposit(event.target.value)} /></label>
        <label>Maximum deposit (₹)<input type="number" min="0" value={maxDeposit} onChange={event => setMaxDeposit(event.target.value)} /></label>
      </div>
      <b className="amenity-filter-title">Amenities</b>
      <div className="amenity-filter-list">{amenityOptions.map(item => <label key={item}><input type="checkbox" checked={amenities.includes(item)} onChange={() => toggleAmenity(item)} /> {item}</label>)}</div>
      <div className="filter-panel-actions"><button className="button button-small" onClick={() => setShowFilters(false)}>Show results</button><button className="text-button" onClick={resetFilters}>Clear all</button></div>
    </section>}
    <div className="results-toolbar"><p className="results-count">{loading ? 'Updating listings…' : `${filtered.length} homes found in Kolkata`}</p><span>All prices shown per month</span></div>
    <div className="explore-grid">{filtered.map(property => <article className="property-card" key={property.id}>
      <Link href={'/property/' + property.id} className="property-image"><Image src={property.image} alt={property.title} fill sizes="(max-width:700px) 50vw, 33vw" /></Link>
      <FavoriteButton propertyId={property.id} />
      <div className="property-info"><b>{property.title}</b><span className="muted"><MapPin size={13} /> {property.area}, Kolkata</span><span className="property-tags"><small>{property.type}</small><small>{property.genderPreference}</small><small>{property.availableRooms} available</small></span><span className="rating">{property.reviews > 0 ? <><Star size={13} fill="currentColor" /> {property.rating.toFixed(1)} <small>({property.reviews})</small></> : 'New listing'}</span><strong>₹{property.rent.toLocaleString('en-IN')} <small>/ month</small></strong>{property.verified ? <span className="verified"><ShieldCheck size={13} /> Owner verified</span> : <span className="muted">{property.preview ? 'Preview listing' : 'Verification pending'}</span>}</div>
      <Link className="explore-link" href={'/property/' + property.id}>View Details</Link>
    </article>)}</div>
    {filtered.length === 0 && <div className="empty"><Search size={26} /><b>No homes match those filters.</b><span>Try a different university, locality or budget.</span><button className="button button-small" onClick={resetFilters}>Clear filters</button></div>}
    <Footer />
  </main>;
}
