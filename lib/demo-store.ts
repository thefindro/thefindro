import { properties as seedProperties, type Property, type RoomOption } from '@/lib/data';

const PROPERTY_KEY = 'findro-demo-properties-v2';
const REPORT_KEY = 'findro-demo-reports-v1';

export function readProperties(): Property[] {
  if (typeof window === 'undefined') return seedProperties;
  try {
    const raw = localStorage.getItem(PROPERTY_KEY);
    if (!raw) return seedProperties;
    const saved = JSON.parse(raw) as Property[];
    return Array.isArray(saved) ? [...saved, ...seedProperties] : seedProperties;
  } catch {
    return seedProperties;
  }
}

export function writeProperty(property: Property) {
  if (typeof window === 'undefined') return;
  const existing = readProperties().filter(item => item.id !== property.id);
  const customOnly = existing.filter(item => !seedProperties.some(seed => seed.id === item.id));
  localStorage.setItem(PROPERTY_KEY, JSON.stringify([property, ...customOnly]));
}

export function updateProperty(id: string, updates: Partial<Property>) {
  const all = readProperties();
  const current = all.find(item => item.id === id);
  if (!current) return;
  writeProperty({ ...current, ...updates, preview: true });
}

export function removeProperty(id: string) {
  if (typeof window === 'undefined') return;
  const keep = readProperties().filter(item => item.id !== id && !seedProperties.some(seed => seed.id === item.id));
  localStorage.setItem(PROPERTY_KEY, JSON.stringify(keep));
}

export function buildDemoProperty(input: {
  title: string; type: string; locality: string; university: string; rent: number; deposit: number;
  description: string; amenities: string[]; genderPreference: Property['genderPreference'];
  furnishing: Property['furnishing']; foodIncluded: boolean; images: string[]; rooms: RoomOption[];
}): Property {
  const slug = `${input.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-${Date.now().toString(36)}`;
  const fallback = 'https://images.unsplash.com/photo-1611892440504-42a792e24d32?w=1000';
  return {
    id: slug, title: input.title, type: input.type, room: input.rooms[0]?.type || 'Single sharing', city: 'Kolkata',
    area: input.locality, college: input.university || 'Kolkata', rent: input.rent, deposit: input.deposit,
    available: input.rooms.some(room => room.status === 'available'), rating: 0, reviews: 0,
    image: input.images[0] || fallback, images: input.images.length ? input.images : [fallback],
    amenities: input.amenities, description: input.description,
    address: `${input.locality}, Kolkata, West Bengal`, owner: 'Preview landlord', genderPreference: input.genderPreference,
    furnishing: input.furnishing, foodIncluded: input.foodIncluded, verified: false, status: 'pending',
    availableRooms: input.rooms.filter(room => room.status === 'available').length,
    rooms: input.rooms.map((room, index) => ({ ...room, id: `${slug}-room-${index + 1}` })),
    preview: true, createdAt: new Date().toISOString(),
  };
}

export function readReports(): Array<{ id: string; propertyId: string; reason: string; details: string; createdAt: string; status: string }> {
  if (typeof window === 'undefined') return [];
  try { return JSON.parse(localStorage.getItem(REPORT_KEY) || '[]'); } catch { return []; }
}

export function saveReport(report: { propertyId: string; reason: string; details: string }) {
  if (typeof window === 'undefined') return;
  const reports = readReports();
  reports.unshift({ ...report, id: `report-${Date.now()}`, createdAt: new Date().toISOString(), status: 'open' });
  localStorage.setItem(REPORT_KEY, JSON.stringify(reports));
}

export function updateReportStatus(id: string, status: string) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(REPORT_KEY, JSON.stringify(readReports().map(report => report.id === id ? { ...report, status } : report)));
}

export function readOwnerProperties(): Property[] {
  if (typeof window === 'undefined') return [];
  try {
    const saved = JSON.parse(localStorage.getItem(PROPERTY_KEY) || '[]') as Property[];
    return Array.isArray(saved) ? saved : [];
  } catch { return []; }
}
