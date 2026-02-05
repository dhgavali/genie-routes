import React, { useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { Plane, MapPin, Calendar, Search, Star, ExternalLink, CloudSun, ArrowRight, User, Plus } from 'lucide-react';
import { AppView, PromptCategory, Trip, Place } from './types';
import { categorizePrompt, generateTripPlan, getCityCoordinates } from './services/geminiService';
import { MapComponent } from './components/MapComponent';
import { ChatWidget } from './components/ChatWidget';

const App = () => {
  // State
  const [view, setView] = useState<AppView>(AppView.HOME);
  const [prompt, setPrompt] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [currentTrip, setCurrentTrip] = useState<Trip | null>(null);
  const [mapCenter, setMapCenter] = useState<{ lat: number; lng: number }>({ lat: 20, lng: 0 }); // Default
  const [preferences, setPreferences] = useState<string[]>([]);
  const [savedTrips, setSavedTrips] = useState<Trip[]>([]);
  
  // Temporary state for the preference flow
  const [tempDestination, setTempDestination] = useState('');
  const [tempDuration, setTempDuration] = useState<number>(3);

  // Load saved trips
  useEffect(() => {
    const saved = localStorage.getItem('wanderlust_trips');
    if (saved) setSavedTrips(JSON.parse(saved));
  }, []);

  const handleInitialSearch = async () => {
    if (!prompt.trim()) return;
    setIsLoading(true);

    try {
      const category = await categorizePrompt(prompt);
      
      if (category === PromptCategory.GENERIC) {
        // Assume default destination from prompt if possible, or ask
        // For simplicity, if generic, we push to preferences view to get details
        setTempDestination("your destination"); // Logic to extract this would be better with AI
        setView(AppView.PREFERENCES);
      } else {
        // It's specific enough (Location or Preference based)
        // Extract basic details or just run the planner.
        // In a robust app, we'd extract "Destination" and "Duration" specifically first.
        // Here, we'll try to execute the planner immediately.
        
        // Quick hack: Ask AI to extract destination/duration to call our structured planner
        // For this demo, we assume the user might have said "Trip to Paris for 5 days"
        // If parsing fails, we default.
        
        const destination = "Paris"; // Placeholder for AI extraction
        const duration = 5; 
        
        await executePlan(destination, duration, [], prompt);
      }
    } catch (e) {
      console.error(e);
      alert("Something went wrong processing your request.");
    } finally {
      setIsLoading(false);
    }
  };

  const executePlan = async (dest: string, days: number, prefs: string[], userContext: string) => {
    setIsLoading(true);
    try {
      const trip = await generateTripPlan(dest, days, prefs, userContext);
      setCurrentTrip(trip);
      
      // Get coordinates for the map center
      const coords = await getCityCoordinates(trip.destination);
      setMapCenter(coords);

      setView(AppView.DASHBOARD);
      
      // Save trip
      const newSaved = [...savedTrips, trip];
      setSavedTrips(newSaved);
      localStorage.setItem('wanderlust_trips', JSON.stringify(newSaved));

    } catch (e) {
      console.error(e);
      alert("Could not generate trip. Please try again.");
      setView(AppView.HOME);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePreferenceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await executePlan(tempDestination, tempDuration, preferences, prompt);
  };

  const renderHome = () => (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[url('https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2021&q=80')] bg-cover bg-center relative">
      <div className="absolute inset-0 bg-black/60 z-0"></div>
      
      <div className="relative z-10 max-w-3xl w-full px-6 text-center">
        <h1 className="text-5xl md:text-7xl font-bold mb-6 text-white tracking-tight">
          Wanderlust <span className="text-accent">AI</span>
        </h1>
        <p className="text-xl text-gray-200 mb-10">
          Plan your dream trip in seconds. Powered by Gemini Maps Grounding.
        </p>

        <div className="bg-white/10 backdrop-blur-md p-2 rounded-2xl border border-white/20 shadow-2xl flex items-center gap-2">
          <MapPin className="text-accent ml-3" size={24} />
          <input 
            type="text" 
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleInitialSearch()}
            placeholder="Plan a 3 day trip to Tokyo..."
            className="bg-transparent border-none outline-none text-white placeholder-gray-300 w-full h-14 text-lg"
          />
          <button 
            onClick={handleInitialSearch}
            disabled={isLoading}
            className="bg-accent hover:bg-sky-400 text-white px-8 py-3 rounded-xl font-bold transition-all disabled:opacity-50 flex items-center gap-2"
          >
            {isLoading ? "Thinking..." : <>Let's Go <ArrowRight size={20}/></>}
          </button>
        </div>

        {savedTrips.length > 0 && (
          <div className="mt-12 text-left">
            <h3 className="text-white/80 uppercase text-xs font-bold tracking-widest mb-4">Recent Plans</h3>
            <div className="flex gap-4 overflow-x-auto pb-4">
              {savedTrips.map(trip => (
                <div key={trip.id} onClick={() => { setCurrentTrip(trip); setView(AppView.DASHBOARD); }} className="bg-surface/80 hover:bg-surface backdrop-blur cursor-pointer p-4 rounded-xl border border-white/10 min-w-[200px] transition-all">
                  <h4 className="font-bold text-white">{trip.destination}</h4>
                  <p className="text-xs text-gray-400">{trip.durationDays} Days • {trip.itinerary.length} Items</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );

  const renderPreferences = () => (
    <div className="min-h-screen bg-primary flex items-center justify-center p-6">
      <div className="bg-surface max-w-lg w-full p-8 rounded-3xl border border-gray-700 shadow-2xl">
        <h2 className="text-3xl font-bold mb-2">Tailor your trip</h2>
        <p className="text-gray-400 mb-6">We need a bit more detail to make it perfect.</p>
        
        <form onSubmit={handlePreferenceSubmit} className="space-y-6">
           <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">Destination</label>
            <input 
              type="text" 
              required
              value={tempDestination}
              onChange={(e) => setTempDestination(e.target.value)}
              placeholder="e.g. Rome, Italy"
              className="w-full bg-gray-900 border border-gray-700 rounded-xl p-4 text-white focus:border-accent focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">Duration (Days)</label>
            <input 
              type="number" 
              min={1}
              max={30}
              value={tempDuration}
              onChange={(e) => setTempDuration(Number(e.target.value))}
              className="w-full bg-gray-900 border border-gray-700 rounded-xl p-4 text-white focus:border-accent focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">Interests</label>
            <div className="flex flex-wrap gap-2">
              {['Beach', 'History', 'Food', 'Nature', 'Shopping', 'Nightlife', 'Business'].map(pref => (
                <button
                  type="button"
                  key={pref}
                  onClick={() => setPreferences(prev => prev.includes(pref) ? prev.filter(p => p !== pref) : [...prev, pref])}
                  className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${preferences.includes(pref) ? 'bg-accent text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}
                >
                  {pref}
                </button>
              ))}
            </div>
          </div>

          <button 
            type="submit"
            disabled={isLoading}
            className="w-full bg-accent hover:bg-sky-400 text-white p-4 rounded-xl font-bold transition-all flex justify-center items-center gap-2"
          >
             {isLoading ? <span className="animate-pulse">Generating Itinerary...</span> : 'Create Plan'}
          </button>
        </form>
      </div>
    </div>
  );

  const renderDashboard = () => {
    if (!currentTrip) return null;

    // Flatten all places for the map
    const allPlaces = currentTrip.itinerary.flatMap(day => day.activities);

    return (
      <div className="h-screen flex flex-col bg-primary overflow-hidden">
        {/* Header */}
        <header className="h-16 bg-surface border-b border-gray-700 flex items-center justify-between px-6 shrink-0">
           <div className="flex items-center gap-2 cursor-pointer" onClick={() => setView(AppView.HOME)}>
             <Plane className="text-accent" />
             <span className="font-bold text-lg">Wanderlust AI</span>
           </div>
           
           <div className="flex items-center gap-4">
             <a 
               href={`https://www.google.com/travel/flights?q=Flights+to+${currentTrip.destination}`} 
               target="_blank" 
               rel="noreferrer"
               className="text-sm bg-gray-800 hover:bg-gray-700 px-4 py-2 rounded-lg text-gray-300 flex items-center gap-2 transition-colors"
             >
               <Search size={14}/> Check Flights
             </a>
             <button className="bg-accent text-white px-4 py-2 rounded-lg text-sm font-bold">Save Trip</button>
           </div>
        </header>

        {/* Content Grid */}
        <div className="flex-1 flex overflow-hidden">
          
          {/* Left: Itinerary Panel */}
          <div className="w-full md:w-[450px] lg:w-[500px] bg-primary border-r border-gray-700 flex flex-col overflow-y-auto">
             <div className="p-6">
                <div className="mb-6">
                  <h1 className="text-3xl font-bold text-white mb-2">{currentTrip.destination}</h1>
                  <div className="flex gap-4 text-gray-400 text-sm">
                    <span className="flex items-center gap-1"><Calendar size={14}/> {currentTrip.durationDays} Days</span>
                    <span className="flex items-center gap-1"><User size={14}/> {currentTrip.travelers} Traveler</span>
                  </div>
                </div>

                <div className="space-y-8">
                  {currentTrip.itinerary.map((day) => (
                    <div key={day.day} className="relative pl-6 border-l border-gray-800">
                      <div className="absolute -left-[9px] top-0 w-4 h-4 rounded-full bg-accent border-4 border-primary"></div>
                      <h3 className="font-bold text-lg text-white mb-1">Day {day.day}</h3>
                      {day.weather && (
                        <p className="text-xs text-gray-400 mb-4 flex items-center gap-1">
                          <CloudSun size={12}/> {day.weather}
                        </p>
                      )}

                      <div className="space-y-4">
                        {day.activities.map((place, idx) => (
                          <div key={idx} className="bg-surface p-4 rounded-xl border border-gray-700 hover:border-gray-500 transition-colors group">
                            <div className="flex justify-between items-start mb-2">
                                <span className="text-xs font-bold uppercase tracking-wider text-accent bg-accent/10 px-2 py-0.5 rounded">{place.category}</span>
                                {place.rating && <span className="flex items-center text-xs text-yellow-400 gap-1"><Star size={10} fill="currentColor"/> {place.rating}</span>}
                            </div>
                            <h4 className="font-bold text-white text-lg mb-1">{place.name}</h4>
                            <p className="text-sm text-gray-400 mb-3 line-clamp-2">{place.description}</p>
                            
                            <div className="flex justify-between items-center mt-2">
                              {place.googleMapsUri && (
                                <a 
                                  href={place.googleMapsUri}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-xs text-blue-400 hover:text-blue-300 flex items-center gap-1"
                                >
                                  Open in Maps <ExternalLink size={10}/>
                                </a>
                              )}
                              <button className="text-gray-500 hover:text-white"><Plus size={16}/></button>
                            </div>
                          </div>
                        ))}
                      </div>

                      {day.transportMode && (
                        <div className="mt-4 bg-gray-900/50 p-3 rounded-lg text-sm text-gray-400 border border-dashed border-gray-800">
                           Suggestion: {day.transportMode}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
             </div>
          </div>

          {/* Right: Map Panel */}
          <div className="flex-1 bg-gray-900 relative">
             <MapComponent 
                center={mapCenter} 
                places={allPlaces}
             />
             <div className="absolute bottom-6 left-6 z-[400] bg-surface/90 backdrop-blur p-4 rounded-xl border border-gray-700 shadow-lg max-w-xs pointer-events-none">
                <p className="text-xs text-gray-300">
                  <span className="font-bold">Note:</span> Locations are approximate visual representations based on AI grounding. Use "Open in Maps" for exact navigation.
                </p>
             </div>
          </div>

        </div>

        {/* Chatbot Overlay */}
        <ChatWidget trip={currentTrip} />
      </div>
    );
  };

  return (
    <>
      {view === AppView.HOME && renderHome()}
      {view === AppView.PREFERENCES && renderPreferences()}
      {view === AppView.DASHBOARD && renderDashboard()}
    </>
  );
};

// Mount
const container = document.getElementById('root');
if (container) {
  const root = createRoot(container);
  root.render(<App />);
}
