import React, { useState, useEffect } from 'react';
import { APIProvider, Map, AdvancedMarker, Pin, InfoWindow, useMap } from '@vis.gl/react-google-maps';
import { Place, Coordinates } from '../types';
import { GOOGLE_MAPS_ID, CATEGORY_COLORS, DEFAULT_ZOOM } from '../constants';
import { ExternalLink, Star } from 'lucide-react';

interface MapProps {
  center: Coordinates;
  places: Place[];
  selectedPlaceId?: string;
}

// Component to handle programmatic camera updates when "center" prop changes
const CameraHandler = ({ center }: { center: Coordinates }) => {
  const map = useMap();

  useEffect(() => {
    if (map) {
      map.panTo(center);
      map.setZoom(DEFAULT_ZOOM);
      // Optional: Add a slight tilt for 3D effect if supported by the Map ID
      map.setHeading(0);
      map.setTilt(45);
    }
  }, [map, center]);

  return null;
};

export const MapComponent: React.FC<MapProps> = ({ center, places, selectedPlaceId }) => {
  const [activePlace, setActivePlace] = useState<Place | null>(null);

  // Close InfoWindow if clicking on map
  const handleMapClick = () => {
    setActivePlace(null);
  };

  return (
    <div className="h-full w-full relative z-0 text-gray-900">
      <APIProvider apiKey={process.env.API_KEY || ''}>
        <Map
          defaultCenter={center}
          defaultZoom={DEFAULT_ZOOM}
          mapId={GOOGLE_MAPS_ID} // Required for Advanced Markers
          style={{ width: '100%', height: '100%' }}
          gestureHandling={'greedy'}
          disableDefaultUI={false}
          onClick={handleMapClick}
          options={{
             tilt: 45, // Enable 3D buildings where available
             heading: 0
          }}
        >
          <CameraHandler center={center} />

          {places.map((place) => {
            const colors = CATEGORY_COLORS[place.category] || CATEGORY_COLORS.other;
            
            // Generate fallback coordinates if missing (jittered slightly from center for demo)
            const position = place.coordinates || {
               lat: center.lat + (Math.random() - 0.5) * 0.05,
               lng: center.lng + (Math.random() - 0.5) * 0.05
            };

            return (
              <AdvancedMarker
                key={place.id}
                position={position}
                onClick={() => setActivePlace(place)}
                title={place.name}
              >
                <Pin
                  background={colors.background}
                  borderColor={colors.borderColor}
                  glyphColor={colors.glyphColor}
                />
              </AdvancedMarker>
            );
          })}

          {activePlace && (
            <InfoWindow
              position={activePlace.coordinates || { lat: center.lat, lng: center.lng }} // Fallback for position logic
              onCloseClick={() => setActivePlace(null)}
              minWidth={200}
              pixelOffset={[0, -30]}
            >
              <div className="p-1">
                <div className="flex justify-between items-start mb-2">
                   <h3 className="font-bold text-lg leading-tight mr-4">{activePlace.name}</h3>
                   <span className="text-xs font-bold uppercase tracking-wider text-white bg-gray-800 px-2 py-0.5 rounded">
                     {activePlace.category}
                   </span>
                </div>
                
                <p className="text-sm text-gray-600 mb-2">{activePlace.description}</p>
                
                {activePlace.rating && (
                  <div className="flex items-center gap-1 text-yellow-600 text-sm font-medium mb-3">
                    <Star size={14} fill="currentColor" />
                    <span>{activePlace.rating}</span>
                  </div>
                )}

                <a 
                  href={activePlace.googleMapsUri}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-sm text-blue-600 hover:text-blue-800 font-medium hover:underline"
                >
                  View on Google Maps <ExternalLink size={14}/>
                </a>
              </div>
            </InfoWindow>
          )}
        </Map>
      </APIProvider>
    </div>
  );
};
