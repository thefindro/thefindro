import type { Property, RoomOption } from '@/lib/data';
import { supabase } from '@/lib/supabase';

export function mapDatabaseProperty(row: any): Property {
  const imageRows = [...(row.property_images || [])].sort((a: any, b: any) => a.sort_order - b.sort_order);
  const urls = imageRows.map((item: any) => {
    const path = String(item.storage_path || '');
    return path.startsWith('http') ? path : (supabase?.storage.from('property-images').getPublicUrl(path).data.publicUrl || '');
  }).filter(Boolean);
  const fallback = 'https://images.unsplash.com/photo-1611892440504-42a792e24d32?w=1000';
  const mappedRooms: RoomOption[] = (row.property_rooms || []).map((r: any) => ({
    id: r.id, name: r.room_name, type: r.room_type, genderPreference: r.gender_preference,
    rent: Number(r.monthly_rent), deposit: Number(r.security_deposit || 0), status: r.status,
  }));
  const availableRooms = mappedRooms.length ? mappedRooms.filter(r => r.status === 'available').length : Number(row.available_rooms ?? 0);
  return {
    id: row.slug, dbId: row.id, title: row.title, type: row.property_type, room: row.room_type, city: 'Kolkata', area: row.locality,
    college: row.university || 'Kolkata university', rent: Number(row.monthly_rent), deposit: Number(row.security_deposit || 0),
    available: row.status === 'published' && availableRooms > 0, rating: Number(row.average_rating || 0), reviews: Number(row.review_count || 0),
    image: urls[0] || fallback, images: urls.length ? urls : [fallback], amenities: row.amenities || [], description: row.description || '',
    address: row.address || `${row.locality}, Kolkata`, owner: row.owner_name || 'Property owner', genderPreference: row.gender_preference || 'Unisex',
    furnishing: row.furnishing || 'Unfurnished', foodIncluded: Boolean(row.food_included), verified: Boolean(row.owner_verified),
    status: row.status, availableRooms, rooms: mappedRooms, preview: false, createdAt: row.created_at || new Date().toISOString(),
  };
}
