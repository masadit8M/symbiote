import React, { useState, useRef, useEffect } from 'react';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Badge } from './ui/badge';
import { MapPin, Search, X } from 'lucide-react';
import { searchLocations, IndonesianLocation } from '../data/indonesianCities';

interface LocationSearchProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  label?: string;
  className?: string;
}

export default function LocationSearch({ 
  value, 
  onChange, 
  placeholder = "Search city or district...", 
  label = "Location",
  className = ""
}: LocationSearchProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredLocations, setFilteredLocations] = useState<IndonesianLocation[]>([]);
  const [selectedLocation, setSelectedLocation] = useState<IndonesianLocation | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (searchQuery.trim()) {
      const results = searchLocations(searchQuery);
      setFilteredLocations(results.slice(0, 10)); // Limit to 10 results
    } else {
      setFilteredLocations([]);
    }
  }, [searchQuery]);

  useEffect(() => {
    // Initialize selected location if value exists
    if (value && !selectedLocation) {
      const location = searchLocations(value).find(loc => loc.name === value);
      if (location) {
        setSelectedLocation(location);
      }
    }
  }, [value, selectedLocation]);

  const handleLocationSelect = (location: IndonesianLocation) => {
    setSelectedLocation(location);
    onChange(location.name);
    setSearchQuery('');
    setIsOpen(false);
  };

  const handleClear = () => {
    setSelectedLocation(null);
    onChange('');
    setSearchQuery('');
    setIsOpen(false);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    setSearchQuery(newValue);
    
    if (!newValue.trim()) {
      setSelectedLocation(null);
      onChange('');
    }
    
    setIsOpen(true);
  };

  const handleInputFocus = () => {
    if (searchQuery.trim()) {
      setIsOpen(true);
    }
  };

  const getLocationTypeColor = (type: string) => {
    switch (type) {
      case 'city':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'district':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'regency':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  return (
    <div className={`relative ${className}`} ref={containerRef}>
      {label && <Label className="mb-2 block">{label}</Label>}
      
      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <MapPin className="h-4 w-4 text-gray-400" />
        </div>
        
        <Input
          type="text"
          value={selectedLocation ? selectedLocation.name : searchQuery}
          onChange={handleInputChange}
          onFocus={handleInputFocus}
          placeholder={placeholder}
          className="pl-10 pr-10"
        />
        
        {selectedLocation && (
          <button
            onClick={handleClear}
            className="absolute inset-y-0 right-0 pr-3 flex items-center"
          >
            <X className="h-4 w-4 text-gray-400 hover:text-gray-600" />
          </button>
        )}
      </div>

      {/* Selected Location Display */}
      {selectedLocation && (
        <div className="mt-2 flex items-center space-x-2">
          <Badge className={getLocationTypeColor(selectedLocation.type)}>
            {selectedLocation.type}
          </Badge>
          <span className="text-sm text-gray-600">
            {selectedLocation.province}
          </span>
        </div>
      )}

      {/* Dropdown */}
      {isOpen && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-60 overflow-auto">
          {filteredLocations.length > 0 ? (
            <div className="py-1">
              {filteredLocations.map((location) => (
                <button
                  key={location.id}
                  onClick={() => handleLocationSelect(location)}
                  className="w-full px-4 py-2 text-left hover:bg-gray-50 focus:bg-gray-50 focus:outline-none"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-medium text-gray-900">
                        {location.name}
                      </div>
                      <div className="text-sm text-gray-500">
                        {location.province}
                      </div>
                    </div>
                    <Badge className={`text-xs ${getLocationTypeColor(location.type)}`}>
                      {location.type}
                    </Badge>
                  </div>
                </button>
              ))}
            </div>
          ) : searchQuery.trim() ? (
            <div className="px-4 py-2 text-sm text-gray-500">
              No locations found. Try a different search term.
            </div>
          ) : (
            <div className="px-4 py-2 text-sm text-gray-500">
              Start typing to search for cities and districts...
            </div>
          )}
        </div>
      )}

      {/* Popular Cities Quick Access */}
      {!isOpen && !selectedLocation && (
        <div className="mt-2">
          <div className="text-xs text-gray-500 mb-1">Popular cities:</div>
          <div className="flex flex-wrap gap-1">
            {['Jakarta', 'Bandung', 'Surabaya', 'Medan', 'Semarang', 'Yogyakarta'].map((city) => (
              <Badge
                key={city}
                variant="outline"
                className="cursor-pointer hover:bg-gray-50 text-xs"
                onClick={() => {
                  const location = searchLocations(city).find(loc => loc.name === city);
                  if (location) {
                    handleLocationSelect(location);
                  }
                }}
              >
                {city}
              </Badge>
            ))}
          </div>
        </div>
      )}
    </div>
  );
} 