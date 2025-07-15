import { useEffect, useRef, useState } from 'react';
import { Loader } from '@googlemaps/js-api-loader';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';

declare global {
  interface Window {
    selectUniversity: (name: string) => void;
  }
}

interface UniversityMapPickerProps {
  selectedUniversity: string;
  onUniversitySelect: (universityName: string) => void;
}

const UniversityMapPicker: React.FC<UniversityMapPickerProps> = ({
  selectedUniversity,
  onUniversitySelect,
}) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const [apiKey, setApiKey] = useState('');
  const [map, setMap] = useState<google.maps.Map | null>(null);
  const [needsApiKey, setNeedsApiKey] = useState(true);
  const [error, setError] = useState('');

  const initializeMap = async (key: string) => {
    if (!mapRef.current || !key) return;

    try {
      const loader = new Loader({
        apiKey: key,
        version: 'weekly',
        libraries: ['places']
      });

      await loader.load();

      const mapInstance = new google.maps.Map(mapRef.current, {
        center: { lat: -2.5, lng: 118 }, // Center of Indonesia
        zoom: 5,
        mapTypeId: 'roadmap',
      });

      setMap(mapInstance);

      // Add Places service for university search
      const placesService = new google.maps.places.PlacesService(mapInstance);
      
      // Search for universities in Indonesia
      const request = {
        query: 'university Indonesia',
        fields: ['name', 'geometry', 'place_id', 'formatted_address'],
      };

      placesService.textSearch(request, (results, status) => {
        if (status === google.maps.places.PlacesServiceStatus.OK && results) {
          results.forEach((place) => {
            if (place.geometry?.location && place.name) {
              const marker = new google.maps.Marker({
                position: place.geometry.location,
                map: mapInstance,
                title: place.name,
                icon: {
                  url: 'https://maps.google.com/mapfiles/ms/icons/blue-dot.png',
                  scaledSize: new google.maps.Size(32, 32),
                }
              });

              marker.addListener('click', () => {
                onUniversitySelect(place.name || '');
              });

              // Add info window
              const infoWindow = new google.maps.InfoWindow({
                content: `
                  <div style="padding: 8px;">
                    <h4 style="margin: 0 0 4px 0; font-weight: bold;">${place.name}</h4>
                    <p style="margin: 0; font-size: 12px; color: #666;">${place.formatted_address || ''}</p>
                    <button 
                      onclick="window.selectUniversity('${place.name}')" 
                      style="margin-top: 8px; padding: 4px 8px; background: #007bff; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 12px;">
                      Select This University
                    </button>
                  </div>
                `
              });

              marker.addListener('click', () => {
                infoWindow.open(mapInstance, marker);
              });
            }
          });
        }
      });

      // Global function for info window button clicks
      (window as any).selectUniversity = (name: string) => {
        onUniversitySelect(name);
      };

      setNeedsApiKey(false);
      setError('');
    } catch (err) {
      console.error('Error loading Google Maps:', err);
      setError('Failed to load Google Maps. Please check your API key.');
    }
  };

  const handleApiKeySubmit = () => {
    if (apiKey.trim()) {
      initializeMap(apiKey.trim());
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleApiKeySubmit();
    }
  };

  if (needsApiKey) {
    return (
      <div className="space-y-4">
        <Alert>
          <AlertDescription>
            To use the university map picker, please enter your Google Maps API key below. 
            You can get one from{' '}
            <a 
              href="https://developers.google.com/maps/documentation/javascript/get-api-key" 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-primary underline"
            >
              Google Cloud Console
            </a>
            .
          </AlertDescription>
        </Alert>
        
        <div className="flex space-x-2">
          <Input
            type="password"
            placeholder="Enter Google Maps API Key"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            onKeyDown={handleKeyPress}
          />
          <Button onClick={handleApiKeySubmit} disabled={!apiKey.trim()}>
            Load Map
          </Button>
        </div>
        
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div 
        ref={mapRef} 
        className="w-full h-64 border rounded-md"
        style={{ minHeight: '256px' }}
      />
      <p className="text-xs text-muted-foreground">
        Click on any university marker to select it. Blue markers represent universities.
      </p>
    </div>
  );
};

export default UniversityMapPicker;