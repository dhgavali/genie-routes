// To use Advanced Markers and 3D features, a Map ID is required from the Google Cloud Console.
// Using a valid Map ID enables the vector map rendering.
export const GOOGLE_MAPS_ID = '4504f8b37365c3d0'; // Example Public Demo Map ID. Replace with your own for production.

export const DEFAULT_CENTER = { lat: 20, lng: 0 };
export const DEFAULT_ZOOM = 12;

export const CATEGORY_COLORS: Record<string, { background: string; borderColor: string; glyphColor: string }> = {
  hotel: { background: '#6366f1', borderColor: '#4338ca', glyphColor: '#e0e7ff' },     // Indigo
  restaurant: { background: '#f97316', borderColor: '#c2410c', glyphColor: '#ffedd5' }, // Orange
  attraction: { background: '#ec4899', borderColor: '#be185d', glyphColor: '#fce7f3' }, // Pink
  park: { background: '#22c55e', borderColor: '#15803d', glyphColor: '#dcfce7' },      // Green
  shopping: { background: '#a855f7', borderColor: '#7e22ce', glyphColor: '#f3e8ff' },   // Purple
  other: { background: '#64748b', borderColor: '#334155', glyphColor: '#f1f5f9' },      // Slate
};
