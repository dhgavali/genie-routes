export enum AppView {
  HOME = 'HOME',
  PREFERENCES = 'PREFERENCES',
  DASHBOARD = 'DASHBOARD',
}

export enum PromptCategory {
  GENERIC = 'GENERIC',
  LOCATION_BASED = 'LOCATION_BASED',
  PREFERENCE_BASED = 'PREFERENCE_BASED',
}

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface Place {
  id: string;
  name: string;
  description: string;
  coordinates?: Coordinates;
  rating?: number;
  userReviewCount?: number;
  address?: string;
  googleMapsUri?: string;
  category: 'hotel' | 'restaurant' | 'attraction' | 'park' | 'shopping' | 'other';
  imageUrl?: string;
}

export interface DayPlan {
  day: number;
  date?: string;
  weather?: string;
  activities: Place[];
  transportMode?: string;
  routeInfo?: string;
}

export interface Trip {
  id: string;
  destination: string;
  startDate?: string;
  durationDays: number;
  travelers: number;
  budget?: string;
  preferences: string[];
  itinerary: DayPlan[];
  createdAt: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: number;
}
