export type RoomStatus = 'available' | 'occupied' | 'unavailable';
export type RoomOption = {
  id: string;
  name: string;
  type: string;
  genderPreference: 'Boys' | 'Girls' | 'Unisex';
  rent: number;
  deposit: number;
  status: RoomStatus;
};

export type Property = {
  id: string;
  dbId?: string;
  title: string;
  type: string;
  room: string;
  city: 'Kolkata';
  area: string;
  college: string;
  distance?: string;
  rent: number;
  deposit: number;
  available: boolean;
  rating: number;
  reviews: number;
  image: string;
  images: string[];
  amenities: string[];
  description: string;
  address: string;
  owner: string;
  genderPreference: 'Boys' | 'Girls' | 'Unisex';
  furnishing: 'Furnished' | 'Semi-furnished' | 'Unfurnished';
  foodIncluded: boolean;
  verified: boolean;
  status: 'pending' | 'published' | 'rejected' | 'occupied';
  availableRooms: number;
  rooms: RoomOption[];
  preview: boolean;
  createdAt: string;
};

const room = (id: string, name: string, type: string, genderPreference: RoomOption['genderPreference'], rent: number, status: RoomStatus = 'available'): RoomOption => ({
  id, name, type, genderPreference, rent, deposit: rent, status,
});

// Clearly labelled preview records for the frontend when Supabase is not configured.
// Replace these with approved owner-submitted listings before launch.
export const properties: Property[] = [
  {
    id: 'preview-salt-lake-pg', title: 'Student PG in Salt Lake', type: 'PG accommodation', room: 'Single / Double sharing', city: 'Kolkata', area: 'Salt Lake', college: 'Techno India University', rent: 6500, deposit: 6500, available: true,
    rating: 0, reviews: 0, image: 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=1000', images: ['https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=1200','https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?w=1200','https://images.unsplash.com/photo-1615874694520-474822394e73?w=1200'], amenities: ['Wi-Fi','AC','CCTV','Water supply','Laundry','Attached bathroom'], description: 'A comfortable student accommodation preview in Salt Lake with furnished rooms and everyday essentials nearby.', address: 'Salt Lake, Kolkata, West Bengal', owner: 'Findro preview owner', genderPreference: 'Unisex', furnishing: 'Furnished', foodIncluded: false, verified: false, status: 'published', availableRooms: 2, rooms: [room('sl-101','Room 101','Single sharing','Girls',6500),room('sl-102','Room 102','Double sharing','Unisex',5200)], preview: true, createdAt: '2026-11-20',
  },
  {
    id: 'preview-jadavpur-shared', title: 'Shared Apartment near Jadavpur', type: 'Shared apartment', room: 'Double / Triple sharing', city: 'Kolkata', area: 'Jadavpur', college: 'Jadavpur University', rent: 5200, deposit: 8000, available: true,
    rating: 0, reviews: 0, image: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=1000', images: ['https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=1200','https://images.unsplash.com/photo-1560185008-b033106af5c3?w=1200'], amenities: ['Wi-Fi','Water supply','Kitchen access','Parking'], description: 'A shared apartment preview for students who prefer a practical and budget-conscious stay.', address: 'Jadavpur, Kolkata, West Bengal', owner: 'Findro preview owner', genderPreference: 'Boys', furnishing: 'Semi-furnished', foodIncluded: false, verified: false, status: 'published', availableRooms: 1, rooms: [room('jd-201','Room 201','Double sharing','Boys',5200),room('jd-202','Room 202','Triple sharing','Boys',4300,'occupied')], preview: true, createdAt: '2026-11-18',
  },
  {
    id: 'preview-new-town-studio', title: 'Private Studio Apartment', type: 'Studio apartment', room: 'Private room', city: 'Kolkata', area: 'New Town', college: 'Amity University Kolkata', rent: 11500, deposit: 15000, available: true,
    rating: 0, reviews: 0, image: 'https://images.unsplash.com/photo-1493809842364-78817add7ffb?w=1000', images: ['https://images.unsplash.com/photo-1493809842364-78817add7ffb?w=1200','https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=1200'], amenities: ['AC','Wi-Fi','CCTV','Water supply','Parking','Kitchen access'], description: 'A compact studio-style accommodation preview with a private living space.', address: 'New Town, Kolkata, West Bengal', owner: 'Findro preview owner', genderPreference: 'Unisex', furnishing: 'Furnished', foodIncluded: false, verified: false, status: 'published', availableRooms: 1, rooms: [room('nt-301','Studio 301','Private room','Unisex',11500)], preview: true, createdAt: '2026-11-16',
  },
  {
    id: 'preview-ballygunge-hostel', title: 'Private Hostel near Ballygunge', type: 'Private hostel', room: 'Single / Double sharing', city: 'Kolkata', area: 'Ballygunge', college: 'University of Calcutta', rent: 7800, deposit: 7800, available: true,
    rating: 0, reviews: 0, image: 'https://images.unsplash.com/photo-1560185008-b033106af5c3?w=1000', images: ['https://images.unsplash.com/photo-1560185008-b033106af5c3?w=1200','https://images.unsplash.com/photo-1611892440504-42a792e24d32?w=1200'], amenities: ['Wi-Fi','CCTV','Water supply','Laundry','Food included'], description: 'A private-hostel preview with shared facilities and an option for meals.', address: 'Ballygunge, Kolkata, West Bengal', owner: 'Findro preview owner', genderPreference: 'Girls', furnishing: 'Furnished', foodIncluded: true, verified: false, status: 'published', availableRooms: 2, rooms: [room('bg-401','Room 401','Single sharing','Girls',7800),room('bg-402','Room 402','Double sharing','Girls',6200)], preview: true, createdAt: '2026-11-12',
  },
  {
    id: 'preview-college-street-private-room', title: 'Private Student Room in College Street', type: 'Private room', room: 'Private room', city: 'Kolkata', area: 'Shyambazar', college: 'Presidency University', rent: 7200, deposit: 7200, available: true,
    rating: 0, reviews: 0, image: 'https://images.unsplash.com/photo-1615874694520-474822394e73?w=1000', images: ['https://images.unsplash.com/photo-1615874694520-474822394e73?w=1200'], amenities: ['Wi-Fi','Water supply','Attached bathroom'], description: 'A private-room listing preview for students who prefer their own room.', address: 'Shyambazar, Kolkata, West Bengal', owner: 'Findro preview owner', genderPreference: 'Unisex', furnishing: 'Furnished', foodIncluded: false, verified: false, status: 'published', availableRooms: 1, rooms: [room('cs-101','Room 101','Private room','Unisex',7200)], preview: true, createdAt: '2026-11-10',
  },
  {
    id: 'preview-new-town-flat', title: '1 BHK Student-Friendly Flat', type: '1 BHK / 2 BHK flats', room: 'Private room', city: 'Kolkata', area: 'New Town', college: 'Amity University Kolkata', rent: 14500, deposit: 20000, available: true,
    rating: 0, reviews: 0, image: 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=1000', images: ['https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=1200'], amenities: ['AC','Water supply','Parking','Kitchen access'], description: 'A compact flat preview for students who prefer a complete independent living space.', address: 'New Town, Kolkata, West Bengal', owner: 'Findro preview owner', genderPreference: 'Unisex', furnishing: 'Semi-furnished', foodIncluded: false, verified: false, status: 'published', availableRooms: 1, rooms: [room('fl-1a','Bedroom 1','Private room','Unisex',14500)], preview: true, createdAt: '2026-11-08',
  },
  {
    id: 'preview-rajarhat-coliving', title: 'Co-living Home in Rajarhat', type: 'Co-living spaces', room: 'Double / Triple sharing', city: 'Kolkata', area: 'Rajarhat', college: 'University of Engineering and Management', rent: 6800, deposit: 6800, available: true,
    rating: 0, reviews: 0, image: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=1000', images: ['https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=1200'], amenities: ['Wi-Fi','CCTV','Water supply','Laundry','Housekeeping'], description: 'A co-living preview with shared common areas and managed facilities.', address: 'Rajarhat, Kolkata, West Bengal', owner: 'Findro preview owner', genderPreference: 'Unisex', furnishing: 'Furnished', foodIncluded: false, verified: false, status: 'published', availableRooms: 1, rooms: [room('ra-1','Room 1','Double sharing','Unisex',6800)], preview: true, createdAt: '2026-11-06',
  },
];

export const universities = [
  'Amity University Kolkata', 'Jadavpur University', 'Presidency University', 'Techno India University',
  'University of Calcutta', 'University of Engineering and Management', 'St. Xavier’s University Kolkata',
];

export const propertyTypes = [
  'PG accommodation', 'Private hostel', 'Shared apartment', 'Private room',
  'Studio apartment', '1 BHK / 2 BHK flats', 'Co-living spaces',
];

export const roomTypes = ['Single sharing', 'Double sharing', 'Triple sharing', 'Private room'];
export const genderPreferences = ['Boys', 'Girls', 'Unisex'] as const;
export const amenityOptions = ['AC','Wi-Fi','CCTV','Water supply','Laundry','Parking','Food included','Attached bathroom','Power backup','Housekeeping','Kitchen access','Refrigerator'];
