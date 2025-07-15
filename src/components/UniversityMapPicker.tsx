import { useEffect, useRef, useState } from 'react';
import { Loader } from '@googlemaps/js-api-loader';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/hooks/use-toast';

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
  console.log('UniversityMapPicker component mounted');
  const mapRef = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<google.maps.Map | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [markers, setMarkers] = useState<google.maps.Marker[]>([]);
  const [placesService, setPlacesService] = useState<google.maps.places.PlacesService | null>(null);
  const { user } = useAuth();

  const clearMarkers = () => {
    markers.forEach(marker => marker.setMap(null));
    setMarkers([]);
  };

  const searchUniversities = (query: string, service: google.maps.places.PlacesService, mapInstance: google.maps.Map) => {
    console.log('Searching for:', query);
    
    const request = {
      query: query,
      fields: ['name', 'geometry', 'place_id', 'formatted_address'],
    };

    service.textSearch(request, (results, status) => {
      if (status === google.maps.places.PlacesServiceStatus.OK && results) {
        clearMarkers();
        
        const newMarkers: google.maps.Marker[] = [];
        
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

            newMarkers.push(marker);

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
        
        setMarkers(newMarkers);
      }
    });
  };

  const handleUniversitySelect = async (universityName: string) => {
    console.log('University selected:', universityName);
    
    if (user) {
      try {
        const { error } = await supabase
          .from('profiles')
          .update({ university: universityName })
          .eq('user_id', user.id);
        
        if (error) {
          console.error('Error updating profile:', error);
          toast({
            title: "Error",
            description: "Failed to save university selection",
            variant: "destructive"
          });
        } else {
          toast({
            title: "Success",
            description: `University set to ${universityName}`,
          });
        }
      } catch (error) {
        console.error('Error updating profile:', error);
        toast({
          title: "Error",
          description: "Failed to save university selection",
          variant: "destructive"
        });
      }
    }
    
    onUniversitySelect(universityName);
  };

  const handleSearch = () => {
    if (searchQuery.trim() && placesService && map) {
      searchUniversities(searchQuery, placesService, map);
    }
  };

  const fetchApiKeyAndInitialize = async () => {
    try {
      console.log('Starting to fetch API key...');
      setLoading(true);
      setError('');
      
      const { data, error: functionError } = await supabase.functions.invoke('get-maps-api-key');
      console.log('Function response:', { data, functionError });
      
      if (functionError) {
        console.error('Function error:', functionError);
        throw new Error(functionError.message);
      }
      
      if (!data?.apiKey) {
        console.error('No API key in response:', data);
        throw new Error('API key not available');
      }
      
      console.log('API key received, initializing map...');
      await initializeMap(data.apiKey);
    } catch (error) {
      console.error('Error fetching API key:', error);
      setError(`Failed to load map: ${error.message}`);
    } finally {
      console.log('Setting loading to false');
      setLoading(false);
    }
  };

  const initializeMap = async (key: string) => {
    console.log('initializeMap called with key:', key ? 'key provided' : 'no key');
    
    // Wait for mapRef to be available
    if (!mapRef.current) {
      console.log('MapRef not available yet, retrying in 100ms...');
      setTimeout(() => {
        if (mapRef.current) {
          initializeMap(key);
        } else {
          console.error('MapRef still not available after retry');
          setError('Failed to initialize map container');
        }
      }, 100);
      return;
    }
    
    if (!key) {
      console.error('No API key provided');
      return;
    }

    try {
      console.log('Creating Loader...');
      const loader = new Loader({
        apiKey: key,
        version: 'weekly',
        libraries: ['places']
      });

      console.log('Loading Google Maps API...');
      await loader.load();
      console.log('Google Maps API loaded successfully');

      console.log('Creating map instance...');
      const mapInstance = new google.maps.Map(mapRef.current, {
        center: { lat: -2.5, lng: 118 }, // Center of Indonesia
        zoom: 5,
        mapTypeId: 'roadmap',
      });
      console.log('Map instance created:', mapInstance);

      setMap(mapInstance);

      // Add Places service for university search
      const placesServiceInstance = new google.maps.places.PlacesService(mapInstance);
      setPlacesService(placesServiceInstance);
      
      // Search for universities in Indonesia initially
      searchUniversities('university Indonesia', placesServiceInstance, mapInstance);

      // Global function for info window button clicks
      (window as any).selectUniversity = (name: string) => {
        handleUniversitySelect(name);
      };

      setError('');
    } catch (err) {
      console.error('Error loading Google Maps:', err);
      setError('Failed to load Google Maps.');
    }
  };

  useEffect(() => {
    console.log('useEffect triggered in UniversityMapPicker');
    fetchApiKeyAndInitialize();
  }, []);

  console.log('Rendering UniversityMapPicker - loading:', loading, 'error:', error);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="w-full h-64 rounded-md border bg-muted flex items-center justify-center">
          <p className="text-muted-foreground">Loading map...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-4">
        <Alert variant="destructive">
          <AlertDescription>
            {error}
          </AlertDescription>
        </Alert>
        <Button onClick={fetchApiKeyAndInitialize}>
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <Input
          placeholder="nama jurusan nama fakultas nama universitas/institut/akademi/sekolah tinggi"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onKeyPress={(e) => {
            if (e.key === 'Enter') {
              handleSearch();
            }
          }}
          className="flex-1"
        />
        <Button onClick={handleSearch} disabled={!searchQuery.trim()}>
          Search
        </Button>
      </div>
      
      <div 
        ref={mapRef} 
        className="w-full h-64 border rounded-md"
        style={{ minHeight: '256px' }}
      />
      
      <p className="text-xs text-muted-foreground">
        Search for universities above or click on any university marker to select it. Blue markers represent universities.
      </p>
    </div>
  );
};

export default UniversityMapPicker;