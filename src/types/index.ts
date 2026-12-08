export type OrderStatus =
  | 'Booking Received'
  | 'Under Review'
  | 'Confirmed'
  | 'In Progress'
  | 'Preview Ready'
  | 'Revision Requested'
  | 'Completed'
  | 'Rejected';

export const ORDER_STATUSES: OrderStatus[] = [
  'Booking Received',
  'Under Review',
  'Confirmed',
  'In Progress',
  'Preview Ready',
  'Revision Requested',
  'Completed',
];

export type FileCategory =
  | 'Reference Videos'
  | 'Photographs'
  | 'Inspiration Images'
  | 'Audio References'
  | 'Project Documents'
  | 'Raw Footage'
  | 'Preview Videos'
  | 'Final Edited Videos'
  | 'Project Assets';

export const CLIENT_REFERENCE_CATEGORIES: FileCategory[] = [
  'Reference Videos',
  'Photographs',
  'Inspiration Images',
  'Audio References',
  'Project Documents',
];

export const ADMIN_UPLOAD_CATEGORIES: FileCategory[] = [
  'Reference Videos',
  'Raw Footage',
  'Preview Videos',
  'Final Edited Videos',
  'Project Assets',
];

export type PortfolioCategory =
  | 'Photography'
  | 'Video Editing'
  | 'Event Shoots'
  | 'Cinematic Videos'
  | 'Wedding Films'
  | 'Social Media Reels'
  | 'Commercial Projects';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  phone?: string;
  company?: string;
  photoURL?: string;
  role: 'client';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BookingOrder {
  id: string;
  bookingCode: string;
  clientUid: string;
  clientName: string;
  clientEmail: string;
  whatsapp: string;
  serviceName: string;
  projectTitle: string;
  preferredDate: string;
  deadline?: string;
  location: string;
  budget: string;
  description: string;
  assignedTeamMember?: string;
  revisionNote?: string;
  status: OrderStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ProjectFileRecord {
  id: string;
  bookingId: string;
  clientUid: string;
  uploadedByUid: string;
  uploaderRole: 'client' | 'admin';
  category: FileCategory;
  title: string;
  description?: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  storageKey: string;
  isPublished: boolean;
  allowDownload: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PortfolioItem {
  id: string;
  title: string;
  category: PortfolioCategory;
  clientLabel: string;
  year: string;
  summary: string;
  details?: string;
  mediaUrl: string;
  mediaType: 'image' | 'video';
  aspect?: 'wide' | 'standard' | 'tall';
  featured?: boolean;
  createdAt?: unknown;
}

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  bio: string;
  photoUrl?: string;
  socialUrl?: string;
  orderIndex: number;
  createdAt?: unknown;
}

export interface NotificationItem {
  id: string;
  recipientRole: 'client' | 'admin';
  recipientUid: string;
  title: string;
  message: string;
  type: string;
  bookingId?: string;
  read: boolean;
  createdAt?: unknown;
}

export interface GuestBookingItem {
  bookingCode: string;
  clientName: string;
  clientEmail: string;
  whatsapp: string;
  serviceName: string;
  projectTitle: string;
  preferredDate: string;
  location: string;
  budget: string;
  description: string;
  status: string;
  createdAt: string;
}
