import { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { 
  MapPin, 
  Navigation, 
  Shield, 
  Users, 
  UserCircle,
  Settings, 
  LogOut, 
  ChevronDown, 
  AlertTriangle, 
  CheckCircle2,
  Clock,
  Route,
  Menu,
  Bell,
  Mic,
  MicOff,
  History,
  Star,
  ExternalLink,
  X,
  Maximize2,
  Minimize2,
  ArrowLeft,
  ChevronRight,
  Play,
  Pause,
  Share2,
  Volume2,
  Camera,
  Upload
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { analyzeTripSafety } from './services/geminiService';
import { TripStats, Driver, TripLog, GuardianGroup, UserProfile, AppSettings, GroupIncident } from './types';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --- Types ---
type ViewMode = 'overview' | 'community' | 'map' | 'dashboard' | 'profile' | 'settings';

// --- Mock Data ---

const MOCK_GROUPS: GuardianGroup[] = [
  { id: 'g1', name: 'Downtown Guardians', activeTrips: 75, trustScore: 4.9, totalMembers: 124, membersOnline: 42, tripsToday: 18, unreadAlerts: 2 },
  { id: 'g2', name: 'Airport Express', activeTrips: 42, trustScore: 4.8, totalMembers: 86, membersOnline: 15, tripsToday: 12, unreadAlerts: 0 },
  { id: 'g3', name: 'Westside Watch', activeTrips: 18, trustScore: 4.7, totalMembers: 45, membersOnline: 12, tripsToday: 5, unreadAlerts: 0 },
];

const MOCK_GROUP_INCIDENTS: GroupIncident[] = [
  { id: 'i1', time: '10:45 AM', location: 'Church St & Nelson Mandela Dr', firstToRespond: 'Lindiwe', firstToArrive: 'Johan', status: 'resolved' },
  { id: 'i2', time: '08:20 AM', location: 'Hatfield Plaza Entrance', firstToRespond: 'Sipho', firstToArrive: 'Thabo', status: 'resolved' },
  { id: 'i3', time: 'Yesterday', location: 'Brooklyn Mall Parking', firstToRespond: 'Zanele', firstToArrive: 'Andre', status: 'resolved' },
];

const MOCK_TRIP_LOGS: TripLog[] = [
  {
    id: 't1',
    date: new Date(2026, 8, 28),
    dateString: 'Thursday, 28 September 2026',
    pickup: 'Hatfield, Pretoria',
    destination: 'Menlyn Park Mall',
    duration: 1840,
    distance: 12.4,
    status: 'safe'
  },
  {
    id: 't2',
    date: new Date(2026, 8, 27),
    dateString: 'Wednesday, 27 September 2026',
    pickup: 'Brooklyn, Pretoria',
    destination: 'Union Buildings',
    duration: 1200,
    distance: 5.1,
    status: 'safe'
  }
];

const MOCK_DRIVERS: Driver[] = [
  { id: '1', name: 'Lindiwe', location: { lat: -25.7516, lng: 28.2078 }, status: 'online', trustScore: 4.9, distance: '2km' },
  { id: '2', name: 'Johan', location: { lat: -25.7500, lng: 28.2350 }, status: 'on-trip', trustScore: 4.8, distance: '5km' },
  { id: '3', name: 'Sipho', location: { lat: -25.7450, lng: 28.2150 }, status: 'online', trustScore: 4.7, distance: '5km' },
  { id: '4', name: 'Thabo', location: { lat: -25.7700, lng: 28.2350 }, status: 'online', trustScore: 4.9, distance: '5km' },
  { id: '5', name: 'Pieter', location: { lat: -25.7750, lng: 28.2550 }, status: 'on-trip', trustScore: 4.6, distance: '8km' },
  { id: '6', name: 'Zanele', location: { lat: -25.7850, lng: 28.2450 }, status: 'online', trustScore: 4.8, distance: '8km' },
  { id: '7', name: 'Andre', location: { lat: -25.7950, lng: 28.2950 }, status: 'online', trustScore: 4.7, distance: '10km' },
  { id: '8', name: 'Nomsa', location: { lat: -25.8450, lng: 28.2050 }, status: 'on-trip', trustScore: 4.9, distance: '10km' },
  { id: '9', name: 'Kobus', location: { lat: -25.7350, lng: 28.3050 }, status: 'online', trustScore: 4.5, distance: '10km' },
  { id: '10', name: 'Lerato', location: { lat: -25.9250, lng: 28.1450 }, status: 'online', trustScore: 4.8, distance: '20km' },
];

const SAPS_LOCATIONS = [
  { id: 'saps1', name: 'Pretoria Central SAPS', location: { lat: -25.7512, lng: 28.1887 } },
  { id: 'saps2', name: 'Sunnyside SAPS', location: { lat: -25.7523, lng: 28.2105 } },
  { id: 'saps3', name: 'Brooklyn SAPS', location: { lat: -25.7720, lng: 28.2365 } },
];

const SAFE_HAVENS = [
  { id: 'sh1', name: 'Union Buildings', location: { lat: -25.7402, lng: 28.2119 } },
  { id: 'sh2', name: 'Loftus Versfeld', location: { lat: -25.7521, lng: 28.2231 } },
  { id: 'sh3', name: 'Menlyn Park', location: { lat: -25.7821, lng: 28.2752 } },
  { id: 'sh4', name: 'Brooklyn Mall', location: { lat: -25.7714, lng: 28.2347 } },
];

// --- Components ---

const LoginScreen = ({ onLogin }: { onLogin: () => void }) => {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-dark-bg text-white">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-md space-y-8"
      >
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-24 h-24 rounded-3xl bg-emerald-500/10 border border-emerald-500/20 mb-6 neon-glow-emerald">
            <Shield size={48} className="text-emerald-500" />
          </div>
          <h1 className="text-5xl font-bold tracking-tighter mb-2 text-white">SafeDrive <span className="text-emerald-500">AI</span></h1>
          <p className="text-zinc-500 font-medium">Passive Guardian Network</p>
        </div>

        <div className="space-y-4 bg-zinc-900/50 p-8 rounded-3xl border border-white/5">
          <div className="space-y-2">
            <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Driver ID</label>
            <input 
              type="text" 
              placeholder="SD-AI-8829"
              className="w-full px-5 py-4 rounded-2xl bg-zinc-900 border border-zinc-800 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none transition-all text-white font-mono"
            />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Access Key</label>
            <input 
              type="password" 
              placeholder="••••••••"
              className="w-full px-5 py-4 rounded-2xl bg-zinc-900 border border-zinc-800 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none transition-all text-white"
            />
          </div>
          <button 
            onClick={onLogin}
            className="w-full py-5 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-black rounded-2xl transition-all shadow-xl shadow-emerald-500/10 active:scale-[0.98] uppercase tracking-widest mt-4"
          >
            Initialize Guardian
          </button>
        </div>
      </motion.div>
    </div>
  );
};

const MapView = ({ isFull, drivers, onDriverClick }: { isFull: boolean, drivers: Driver[], onDriverClick: (d: Driver) => void }) => {
  const center: [number, number] = [-25.7479, 28.2293];
  
  const sapsIcon = new L.DivIcon({
    className: 'custom-div-icon',
    html: `<div class="w-8 h-8 bg-orange-500 rounded-full flex items-center justify-center text-white border-2 border-white shadow-lg"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg></div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  });

  const driverIcon = (name: string, distance: string) => new L.DivIcon({
    className: 'custom-div-icon',
    html: `
      <div class="relative flex flex-col items-center">
        <div class="bg-zinc-900 border border-white/10 px-2 py-1 rounded-lg text-[10px] font-bold mb-1 whitespace-nowrap shadow-xl text-white">
          ${name} • ${distance}
        </div>
        <div class="w-6 h-6 rounded-full bg-emerald-500 border-2 border-white shadow-lg flex items-center justify-center relative">
          <div class="absolute inset-0 rounded-full bg-emerald-500 animate-ping opacity-50"></div>
          <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="white" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="3 11 22 2 13 21 11 13 3 11"/></svg>
        </div>
      </div>
    `,
    iconSize: [100, 60],
    iconAnchor: [50, 55],
  });

  const havenIcon = new L.DivIcon({
    className: 'custom-div-icon',
    html: `<div class="w-6 h-6 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-500 backdrop-blur-sm"><svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg></div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  });

  const handleNavigate = (lat: number, lng: number) => {
    window.open(`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`, '_blank');
  };

  return (
    <div id="map" className={cn(
      "relative bg-zinc-950 overflow-hidden transition-all duration-500 z-[1]",
      isFull ? "h-full w-full" : "h-full w-full rounded-2xl border border-white/5"
    )}>
      <MapContainer 
        center={center} 
        zoom={isFull ? 13 : 12} 
        scrollWheelZoom={isFull}
        zoomControl={false}
        attributionControl={false}
        className="h-full w-full"
      >
        <TileLayer
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        />
        
        {/* SAPS Locations */}
        {isFull && SAPS_LOCATIONS.map(saps => (
          <Marker 
            key={saps.id} 
            position={[saps.location.lat, saps.location.lng]} 
            icon={sapsIcon}
          >
            <Popup className="custom-popup">
              <div className="p-2 flex flex-col gap-2">
                <div className="font-bold text-sm uppercase tracking-widest text-white">
                  {saps.name}
                </div>
                <button 
                  onClick={() => handleNavigate(saps.location.lat, saps.location.lng)}
                  className="px-3 py-2 bg-orange-500 text-zinc-950 text-[10px] font-black uppercase tracking-widest rounded-lg hover:bg-orange-400 transition-colors"
                >
                  Navigate to {saps.name}
                </button>
              </div>
            </Popup>
          </Marker>
        ))}

        {/* Safe Havens */}
        {isFull && SAFE_HAVENS.map(haven => (
          <Marker 
            key={haven.id} 
            position={[haven.location.lat, haven.location.lng]} 
            icon={havenIcon}
          >
            <Popup className="custom-popup">
              <div className="p-1 font-bold text-xs uppercase tracking-widest text-zinc-900">
                Safe Haven: {haven.name}
              </div>
            </Popup>
          </Marker>
        ))}

        {/* Driver Markers */}
        {drivers.map(driver => (
          <Marker 
            key={driver.id} 
            position={[driver.location.lat, driver.location.lng]} 
            icon={driverIcon(driver.name, driver.distance)}
          >
            <Popup className="custom-popup">
              <div className="p-2 flex flex-col gap-2">
                <div className="font-bold text-sm uppercase tracking-widest text-white">
                  {driver.name}
                </div>
                <div className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest">
                  {driver.distance} Away • {driver.trustScore} Trust
                </div>
                <button 
                  onClick={() => handleNavigate(driver.location.lat, driver.location.lng)}
                  className="px-3 py-2 bg-emerald-500 text-zinc-950 text-[10px] font-black uppercase tracking-widest rounded-lg hover:bg-emerald-400 transition-colors"
                >
                  Navigate to {driver.name}
                </button>
              </div>
            </Popup>
          </Marker>
        ))}

        {/* User Center Marker */}
        <Marker position={center} icon={new L.DivIcon({
          className: 'custom-div-icon',
          html: `
            <div class="relative">
              <div class="absolute -inset-8 bg-blue-500/20 rounded-full blur-2xl animate-pulse"></div>
              <div class="w-10 h-10 bg-blue-500 rounded-full border-4 border-zinc-950 shadow-2xl flex items-center justify-center">
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="white" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="3 11 22 2 13 21 11 13 3 11"/></svg>
              </div>
            </div>
          `,
          iconSize: [40, 40],
          iconAnchor: [20, 20],
        })} />
      </MapContainer>

      {/* Pretoria Label */}
      <div className="absolute top-4 right-4 bg-zinc-900/80 backdrop-blur-md px-3 py-1.5 rounded-lg border border-white/5 text-[10px] font-black text-zinc-500 uppercase tracking-widest z-[1000]">
        Pretoria, GP
      </div>
    </div>
  );
};

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isTripActive, setIsTripActive] = useState(false);
  const [isEmergency, setIsEmergency] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('overview');
  const [selectedDriver, setSelectedDriver] = useState<Driver | null>(null);
  const [widgetState, setWidgetState] = useState<'idle' | 'starting' | 'active' | 'ending'>('idle');
  const [isLongPressing, setIsLongPressing] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [tripLogs, setTripLogs] = useState<TripLog[]>(() => {
    const saved = localStorage.getItem('safe_drive_trip_logs');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return parsed.map((log: any) => ({
          ...log,
          date: new Date(log.date)
        }));
      } catch (e) {
        console.error("Failed to parse saved logs", e);
        return MOCK_TRIP_LOGS;
      }
    }
    return MOCK_TRIP_LOGS;
  });

  const [userProfile, setUserProfile] = useState<UserProfile>(() => {
    const saved = localStorage.getItem('safe_drive_user_profile');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error("Failed to parse user profile", e);
      }
    }
    return {
      personal: { fullName: '', surname: '', phoneNumber: '', homeAddress: '' },
      vehicle: { registrationNumber: '', make: '', model: '' },
      emergency: { nextOfKinName: '', nextOfKinContact: '', trackingCompanyName: '', trackingPolicyNumber: '' }
    };
  });

  const [appSettings, setAppSettings] = useState<AppSettings>(() => {
    const saved = localStorage.getItem('safe_drive_app_settings');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error("Failed to parse app settings", e);
      }
    }
    return {
      incidentRecording: true,
      nextOfKinAlert: true,
      trackingSync: true
    };
  });

  const [joinedGroup, setJoinedGroup] = useState<GuardianGroup | null>(null);
  const [selectedTripForPlayback, setSelectedTripForPlayback] = useState<TripLog | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackProgress, setPlaybackProgress] = useState(0);
  const [stats, setStats] = useState<TripStats>({ 
    duration: 0, 
    distance: 0, 
    status: 'idle', 
    totalTripsToday: 0 // Will be derived from tripLogs
  });
  
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const longPressTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Persistence effect
  useEffect(() => {
    localStorage.setItem('safe_drive_trip_logs', JSON.stringify(tripLogs));
  }, [tripLogs]);

  useEffect(() => {
    localStorage.setItem('safe_drive_user_profile', JSON.stringify(userProfile));
  }, [userProfile]);

  useEffect(() => {
    localStorage.setItem('safe_drive_app_settings', JSON.stringify(appSettings));
  }, [appSettings]);

  useEffect(() => {
    if (widgetState === 'active' || widgetState === 'ending') {
      if (!timerRef.current) {
        timerRef.current = setInterval(() => {
          setStats(prev => ({
            ...prev,
            duration: prev.duration + 1,
            distance: prev.distance + 0.012
          }));
        }, 1000);
      }
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [widgetState]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isPlaying && selectedTripForPlayback) {
      interval = setInterval(() => {
        setPlaybackProgress(prev => {
          if (prev >= 100) {
            setIsPlaying(false);
            return 100;
          }
          return prev + (100 / (selectedTripForPlayback.duration || 60));
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isPlaying, selectedTripForPlayback]);

  const handleShare = async (log: TripLog) => {
    const shareData = {
      title: `SafeDrive Trip Evidence - ${log.id}`,
      text: `Trip evidence from ${log.pickup} to ${log.destination}. Duration: ${Math.floor(log.duration / 60)}m. Status: Safe.`,
      url: window.location.href
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        alert("Sharing not supported on this browser. Copying link to clipboard.");
        await navigator.clipboard.writeText(window.location.href);
      }
    } catch (err) {
      console.error("Error sharing:", err);
    }
  };

  const handleWidgetTap = () => {
    if (isEmergency) {
      // Show feedback that long press is required
      return;
    }
    
    if (widgetState === 'idle') {
      setWidgetState('starting');
    } else if (widgetState === 'active') {
      setWidgetState('ending');
    } else if (widgetState === 'starting') {
      setWidgetState('idle');
    } else if (widgetState === 'ending') {
      setWidgetState('active');
    }
  };

  const startLongPress = () => {
    if (!isEmergency) return;
    setIsLongPressing(true);
    longPressTimerRef.current = setTimeout(() => {
      handleCancelEmergency();
      setIsLongPressing(false);
    }, 2000);
  };

  const stopLongPress = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    setIsLongPressing(false);
  };

  const handleStartTrip = () => {
    setWidgetState('active');
    setIsTripActive(true);
    setStats(prev => ({ 
      ...prev, 
      duration: 0, 
      distance: 0, 
      status: 'active',
      startTime: new Date()
    }));
  };

  const handleEndTrip = () => {
    const endTime = new Date();
    const duration = stats.duration;
    const distance = parseFloat(stats.distance.toFixed(2));
    
    // Format date: Thursday, 28 September 2026
    const options: Intl.DateTimeFormatOptions = { 
      weekday: 'long', 
      day: 'numeric', 
      month: 'long', 
      year: 'numeric' 
    };
    const dateString = endTime.toLocaleDateString('en-GB', options);

    const newLog: TripLog = {
      id: `t-${Date.now()}`,
      date: endTime,
      dateString,
      pickup: 'Current Location', // In a real app, this would be the actual pickup address
      destination: 'Final Destination', // In a real app, this would be the actual destination
      duration,
      distance,
      status: isEmergency ? 'incident' : 'safe',
      audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3' // Mock audio link
    };

    setTripLogs(prev => [newLog, ...prev]);
    setWidgetState('idle');
    setIsTripActive(false);
    setIsEmergency(false);
    setStats(prev => ({ ...prev, status: 'idle' }));
  };

  const handleEmergency = () => {
    setIsEmergency(true);
    setWidgetState('active');
    setIsTripActive(true);
    setStats(prev => ({ ...prev, status: 'emergency' }));
    
    // Logic for Settings: Incident Recording
    if (appSettings.incidentRecording) {
      console.log("SOS Triggered: Slicing 10s audio recording for broadcast...");
      // In a real implementation, we would capture the last 10s of audio buffer here
    }

    if (appSettings.nextOfKinAlert) {
      console.log(`SOS Triggered: Notifying Next of Kin (${userProfile.emergency.nextOfKinName}: ${userProfile.emergency.nextOfKinContact})...`);
    }

    if (appSettings.trackingSync && userProfile.emergency.trackingCompanyName) {
      console.log(`SOS Triggered: Sharing ${userProfile.emergency.trackingCompanyName} details (Policy: ${userProfile.emergency.trackingPolicyNumber}) with Guardians...`);
    }

    console.log("SOS Triggered: Alerting Guardian Circle...");
  };

  const handleCancelEmergency = () => {
    setIsEmergency(false);
    setStats(prev => ({ ...prev, status: 'active' }));
    console.log("Situation Resolved / False Alarm packet sent to Guardian Circle API");
  };

  const SideMenu = () => (
    <AnimatePresence>
      {isMenuOpen && (
        <>
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsMenuOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[9998]"
          />
          <motion.div 
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed top-0 left-0 bottom-0 w-4/5 max-w-xs bg-zinc-900 border-r border-white/10 z-[9999] p-8 flex flex-col"
          >
            <div className="flex items-center justify-between mb-12">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-emerald-500 rounded-xl flex items-center justify-center text-zinc-950">
                  <Shield size={20} />
                </div>
                <span className="font-black tracking-tighter text-xl">SafeDrive</span>
              </div>
              <button onClick={() => setIsMenuOpen(false)} className="p-2 text-zinc-500 hover:text-white transition-colors">
                <X size={24} />
              </button>
            </div>

            <div className="flex flex-col gap-2">
              <button 
                onClick={() => { setViewMode('profile'); setIsMenuOpen(false); }}
                className="flex items-center gap-4 p-4 rounded-2xl hover:bg-white/5 transition-all text-left group"
              >
                <div className="w-10 h-10 rounded-xl bg-zinc-800 flex items-center justify-center text-zinc-400 group-hover:text-emerald-500 transition-colors">
                  <UserCircle size={20} />
                </div>
                <div className="flex flex-col">
                  <span className="font-bold text-sm">Profile</span>
                  <span className="text-[10px] text-zinc-500 uppercase font-black tracking-widest">User Data</span>
                </div>
              </button>

              <button 
                onClick={() => { setViewMode('dashboard'); setIsMenuOpen(false); }}
                className="flex items-center gap-4 p-4 rounded-2xl hover:bg-white/5 transition-all text-left group"
              >
                <div className="w-10 h-10 rounded-xl bg-zinc-800 flex items-center justify-center text-zinc-400 group-hover:text-emerald-500 transition-colors">
                  <History size={20} />
                </div>
                <div className="flex flex-col">
                  <span className="font-bold text-sm">History</span>
                  <span className="text-[10px] text-zinc-500 uppercase font-black tracking-widest">Trip Logs</span>
                </div>
              </button>

              <button 
                onClick={() => { setViewMode('settings'); setIsMenuOpen(false); }}
                className="flex items-center gap-4 p-4 rounded-2xl hover:bg-white/5 transition-all text-left group"
              >
                <div className="w-10 h-10 rounded-xl bg-zinc-800 flex items-center justify-center text-zinc-400 group-hover:text-emerald-500 transition-colors">
                  <Settings size={20} />
                </div>
                <div className="flex flex-col">
                  <span className="font-bold text-sm">Settings</span>
                  <span className="text-[10px] text-zinc-500 uppercase font-black tracking-widest">Preferences</span>
                </div>
              </button>
            </div>

            <div className="mt-auto">
              <button 
                onClick={() => setIsLoggedIn(false)}
                className="w-full flex items-center gap-4 p-4 rounded-2xl bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white transition-all group"
              >
                <LogOut size={20} />
                <span className="font-bold text-sm">Logout</span>
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );

  const renderBackButton = () => (
    <button 
      onClick={() => setViewMode('overview')}
      className="absolute top-6 left-6 z-[100] p-3 bg-zinc-900/80 backdrop-blur-md border border-white/10 rounded-2xl text-white shadow-2xl hover:bg-zinc-800 transition-all flex items-center gap-2 font-bold text-sm"
    >
      <ArrowLeft size={20} />
      Back
    </button>
  );

  if (!isLoggedIn) {
    return <LoginScreen onLogin={() => setIsLoggedIn(true)} />;
  }

  return (
    <div className="relative h-screen w-full bg-dark-bg text-zinc-100 overflow-hidden font-sans select-none">
      <SideMenu />
      {/* Background Glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-1/2 bg-emerald-500/5 blur-[120px] pointer-events-none" />

      {/* Main Container */}
      <div className="relative h-full flex flex-col p-4">
        
        <AnimatePresence mode="wait">
          {viewMode === 'overview' ? (
            <motion.div 
              key="overview"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.02 }}
              className="h-full flex flex-col gap-4"
            >
              {/* Header with Hamburger */}
              <div className="flex items-center justify-between mb-2 px-2">
                <button 
                  onClick={() => setIsMenuOpen(true)}
                  className="p-3 bg-zinc-900/50 border border-white/5 rounded-2xl text-zinc-400 hover:text-white transition-colors"
                >
                  <Menu size={24} />
                </button>
                <div className="text-right">
                  <div className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">SafeDrive AI</div>
                  <div className="text-xs font-bold text-emerald-500">System Online</div>
                </div>
              </div>

              {/* Section 1: Community Hub */}
              <button 
                onClick={() => setViewMode('community')}
                className="group relative flex flex-col p-6 bg-zinc-900/50 border border-white/5 rounded-[2.5rem] text-left hover:bg-zinc-900/80 transition-all overflow-hidden"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex flex-col">
                    <div className="flex items-center gap-2 text-emerald-500 font-black text-[10px] uppercase tracking-[0.2em]">
                      <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      Community Hub
                    </div>
                    <div className="text-3xl font-black tracking-tighter mt-1">
                      124 <span className="text-zinc-600 text-lg">Drivers Active</span>
                    </div>
                  </div>
                  <div className="w-12 h-12 bg-emerald-500/10 rounded-2xl flex items-center justify-center text-emerald-500 group-hover:scale-110 transition-transform">
                    <Users size={24} />
                  </div>
                </div>
                <div className="flex items-center gap-2 text-zinc-500 text-xs font-bold">
                  <Shield size={14} />
                  <span>Join local "Driver Bubbles"</span>
                  <ChevronRight size={14} className="ml-auto opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              </button>

              {/* Section 2: Interactive Map */}
              <div 
                onClick={() => setViewMode('map')}
                className="relative flex-1 bg-zinc-950 rounded-[2.5rem] border border-white/5 overflow-hidden cursor-pointer group"
              >
                <MapView 
                  isFull={false} 
                  drivers={MOCK_DRIVERS} 
                  onDriverClick={() => setViewMode('map')}
                />
                <div className="absolute top-6 left-6 bg-zinc-900/90 backdrop-blur-md px-4 py-2 rounded-xl border border-white/10 text-[10px] font-black uppercase tracking-widest flex items-center gap-2">
                  <Navigation size={12} className="text-emerald-500" />
                  Live Map View
                </div>
                <div className="absolute bottom-6 right-6 p-3 bg-white/10 backdrop-blur-md rounded-xl text-white opacity-0 group-hover:opacity-100 transition-opacity">
                  <Maximize2 size={20} />
                </div>
              </div>

              {/* Section 3: Dashboard & Archive */}
              <button 
                onClick={() => setViewMode('dashboard')}
                className="group flex flex-col p-6 bg-zinc-900/50 border border-white/5 rounded-[2.5rem] text-left hover:bg-zinc-900/80 transition-all"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex flex-col">
                    <div className="flex items-center gap-2 text-zinc-500 font-black text-[10px] uppercase tracking-[0.2em]">
                      Dashboard & Archive
                    </div>
                    <div className="text-3xl font-black tracking-tighter mt-1">
                      {tripLogs.length} <span className="text-zinc-600 text-lg">Trips Total</span>
                    </div>
                  </div>
                  <div className="w-12 h-12 bg-zinc-800 rounded-2xl flex items-center justify-center text-zinc-400 group-hover:scale-110 transition-transform">
                    <History size={24} />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4 w-full">
                  <div className="flex items-center gap-2 text-zinc-500 text-xs font-bold">
                    <Clock size={14} />
                    <span>{Math.floor(stats.duration / 60)}m {stats.duration % 60}s Active</span>
                  </div>
                  <div className="flex items-center gap-2 text-zinc-500 text-xs font-bold justify-end">
                    <span>View Logs</span>
                    <ChevronRight size={14} />
                  </div>
                </div>
              </button>
            </motion.div>
          ) : (
            <motion.div 
              key="detail"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="h-full w-full relative flex flex-col"
            >
              {renderBackButton()}

              {/* Detail Content Switcher */}
              <div className="flex-1 mt-20 overflow-hidden flex flex-col">
                {viewMode === 'community' && (
                  <div className="flex-1 flex flex-col min-h-0">
                    {/* Header Bubble - Always Visible */}
                    <div className="px-2 mb-8">
                      <h2 className="text-4xl font-black tracking-tighter">Community Hub</h2>
                      <div className="flex items-center gap-2 text-emerald-500 font-black text-[10px] uppercase tracking-[0.2em] mt-2">
                        <Users size={12} />
                        124 Active Guardians within 5km
                      </div>
                    </div>

                    <div className="flex-1 overflow-hidden relative">
                      <AnimatePresence mode="wait">
                        {joinedGroup === null ? (
                          <motion.div
                            key="discovery"
                            initial={{ x: 20, opacity: 0 }}
                            animate={{ x: 0, opacity: 1 }}
                            exit={{ x: -20, opacity: 0 }}
                            className="h-full flex flex-col"
                          >
                            <div className="space-y-6 overflow-y-auto custom-scrollbar pr-2 pb-20">
                              <div className="space-y-4">
                                <h3 className="text-xs font-black text-zinc-500 uppercase tracking-[0.2em] px-2">Join a Community</h3>
                                {MOCK_GROUPS.map(group => (
                                  <div key={group.id} className="bg-zinc-900 border border-white/5 p-6 rounded-[2.5rem] space-y-4 shadow-xl">
                                    <div className="flex items-center justify-between">
                                      <div className="flex items-center gap-4">
                                        <div className="w-14 h-14 bg-emerald-500/10 rounded-2xl flex items-center justify-center">
                                          <Shield size={28} className="text-emerald-500" />
                                        </div>
                                        <div>
                                          <h4 className="font-bold text-xl">{group.name}</h4>
                                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] font-black uppercase tracking-widest text-zinc-500 mt-1">
                                            <div className="flex items-center gap-1">
                                              <Star size={10} className="text-yellow-500 fill-current" />
                                              {group.trustScore} Trust
                                            </div>
                                            <span>•</span>
                                            <span>{group.totalMembers} Members</span>
                                            <span>•</span>
                                            <span className="text-emerald-500">{group.tripsToday} Trips Today</span>
                                          </div>
                                        </div>
                                      </div>
                                      <button 
                                        onClick={() => setJoinedGroup(group)}
                                        className="px-6 py-3 bg-zinc-800 hover:bg-emerald-500 hover:text-zinc-950 transition-all rounded-xl text-xs font-black uppercase tracking-widest"
                                      >
                                        Join
                                      </button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </motion.div>
                        ) : (
                          <motion.div
                            key="active"
                            initial={{ x: 20, opacity: 0 }}
                            animate={{ x: 0, opacity: 1 }}
                            exit={{ x: -20, opacity: 0 }}
                            className="h-full flex flex-col"
                          >
                            <div className="flex-1 overflow-y-auto custom-scrollbar pr-2 pb-20 space-y-8">
                              {/* Current Community Section */}
                              <div className="bg-emerald-500/5 border border-emerald-500/10 p-8 rounded-[3rem] relative overflow-hidden">
                                <div className="absolute top-0 right-0 p-6">
                                  <div className="relative">
                                    <Bell size={24} className="text-emerald-500" />
                                    {joinedGroup.unreadAlerts > 0 && (
                                      <div className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full border-2 border-zinc-950 flex items-center justify-center text-[8px] font-black text-white">
                                        {joinedGroup.unreadAlerts}
                                      </div>
                                    )}
                                  </div>
                                </div>
                                
                                <div className="space-y-4">
                                  <div className="text-[10px] font-black text-emerald-500 uppercase tracking-[0.2em]">Current Community</div>
                                  <h3 className="text-4xl font-black tracking-tighter">{joinedGroup.name}</h3>
                                  
                                  <div className="flex items-center gap-6 pt-2">
                                    <div className="space-y-1">
                                      <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Live Stats</div>
                                      <div className="text-sm font-black">
                                        {joinedGroup.totalMembers} Members <span className="text-zinc-600 mx-1">|</span> <span className="text-emerald-500">{joinedGroup.membersOnline} Online</span>
                                      </div>
                                    </div>
                                    <button 
                                      onClick={() => setJoinedGroup(null)}
                                      className="text-[10px] font-black text-zinc-600 uppercase tracking-widest hover:text-red-500 transition-colors"
                                    >
                                      Leave Group
                                    </button>
                                  </div>
                                </div>
                              </div>

                              {/* Incident Feed */}
                              <div className="space-y-4">
                                <div className="flex items-center justify-between px-2">
                                  <h3 className="text-xs font-black text-zinc-500 uppercase tracking-[0.2em]">Incident History</h3>
                                  <div className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest">Last 24 Hours</div>
                                </div>
                                
                                <div className="space-y-4">
                                  {MOCK_GROUP_INCIDENTS.map(incident => (
                                    <div key={incident.id} className="bg-zinc-900/50 border border-white/5 p-6 rounded-[2.5rem] space-y-4">
                                      <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                          <div className="w-10 h-10 bg-red-500/10 rounded-xl flex items-center justify-center text-red-500">
                                            <AlertTriangle size={20} />
                                          </div>
                                          <div>
                                            <div className="text-sm font-bold">{incident.location}</div>
                                            <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">{incident.time}</div>
                                          </div>
                                        </div>
                                        <div className="px-3 py-1 bg-emerald-500/10 text-emerald-500 rounded-full text-[8px] font-black uppercase tracking-widest">
                                          Resolved
                                        </div>
                                      </div>
                                      
                                      <div className="grid grid-cols-2 gap-4 pt-2 border-t border-white/5">
                                        <div className="space-y-1">
                                          <div className="text-[8px] font-black text-zinc-600 uppercase tracking-widest">First to Respond</div>
                                          <div className="text-[10px] font-bold text-zinc-300">{incident.firstToRespond}</div>
                                        </div>
                                        <div className="space-y-1">
                                          <div className="text-[8px] font-black text-zinc-600 uppercase tracking-widest">First to Arrive</div>
                                          <div className="text-[10px] font-bold text-zinc-300">{incident.firstToArrive}</div>
                                        </div>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>
                )}

                {viewMode === 'map' && (
                  <div className="flex-1 relative rounded-[3rem] overflow-hidden border border-white/5 shadow-2xl">
                    <MapView 
                      isFull={true} 
                      drivers={MOCK_DRIVERS} 
                      onDriverClick={(d) => setSelectedDriver(d)}
                    />
                    
                    {/* Driver Info Pop-up */}
                    <AnimatePresence>
                      {selectedDriver && (
                        <motion.div 
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: 20 }}
                          className="absolute bottom-6 left-6 right-6 bg-zinc-900/95 backdrop-blur-xl border border-white/10 rounded-[2rem] p-6 shadow-2xl z-50"
                        >
                          <div className="flex items-center justify-between mb-6">
                            <div className="flex items-center gap-4">
                              <div className="w-14 h-14 bg-emerald-500/10 rounded-2xl flex items-center justify-center">
                                <Navigation size={28} className="text-emerald-500" />
                              </div>
                              <div>
                                <h4 className="font-bold text-xl">{selectedDriver.name}</h4>
                                <div className="flex items-center gap-3 text-zinc-500 text-xs font-bold uppercase mt-1">
                                  <div className="flex items-center gap-1">
                                    <Star size={12} className="text-yellow-500 fill-current" />
                                    {selectedDriver.trustScore} Trust
                                  </div>
                                  <span>•</span>
                                  <div className="flex items-center gap-1 text-emerald-500">
                                    <MapPin size={12} />
                                    {selectedDriver.distance} Away
                                  </div>
                                </div>
                              </div>
                            </div>
                            <button onClick={() => setSelectedDriver(null)} className="p-2 text-zinc-500 hover:text-white transition-colors">
                              <X size={24} />
                            </button>
                          </div>
                          <button className="w-full py-4 bg-emerald-500 text-zinc-950 font-black rounded-2xl flex items-center justify-center gap-3 uppercase tracking-widest text-sm shadow-lg shadow-emerald-500/20">
                            <ExternalLink size={18} />
                            Navigate to Driver
                          </button>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )}

                {viewMode === 'dashboard' && (
                  <div className="flex-1 flex flex-col min-h-0">
                    <h2 className="text-4xl font-black tracking-tighter mb-8 px-2">Dashboard</h2>
                    
                    <div className="grid grid-cols-2 gap-4 mb-8">
                      <div className="bg-zinc-900/50 border border-white/5 p-6 rounded-[2rem] space-y-2">
                        <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Total Trips</div>
                        <div className="text-4xl font-black">{tripLogs.length}</div>
                      </div>
                      <div className="bg-zinc-900/50 border border-white/5 p-6 rounded-[2rem] space-y-2">
                        <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">AI Status</div>
                        <div className={cn(
                          "text-lg font-black uppercase tracking-widest flex items-center gap-2",
                          isTripActive ? "text-emerald-500" : "text-zinc-600"
                        )}>
                          <div className={cn("w-2 h-2 rounded-full", isTripActive ? "bg-emerald-500 animate-pulse" : "bg-zinc-700")} />
                          {isTripActive ? "Active" : "Ready"}
                        </div>
                      </div>
                    </div>

                    <div className="flex-1 flex flex-col min-h-0">
                      <div className="flex items-center justify-between mb-4 px-2">
                        <h3 className="text-xs font-black uppercase tracking-[0.2em] text-zinc-500">Trip Recording List</h3>
                        <History size={16} className="text-zinc-700" />
                      </div>
                      
                      <div className="flex-1 overflow-y-auto custom-scrollbar space-y-4 pr-2">
                        {tripLogs.length === 0 ? (
                          <div className="flex flex-col items-center justify-center py-12 text-zinc-600">
                            <History size={48} className="mb-4 opacity-20" />
                            <p className="font-bold uppercase tracking-widest text-xs">No trips recorded yet</p>
                          </div>
                        ) : (
                          <div className="space-y-6">
                            {Array.from(new Set(tripLogs.map(log => log.dateString || log.date.toLocaleDateString()))).map(dateStr => (
                              <div key={dateStr} className="space-y-3">
                                <div className="text-xs font-bold text-emerald-500/50 uppercase tracking-widest sticky top-0 bg-dark-bg/80 backdrop-blur-md py-2 px-2 z-10">
                                  {dateStr}
                                </div>
                                {tripLogs.filter(log => (log.dateString || log.date.toLocaleDateString()) === dateStr).map(log => (
                            <div 
                              key={log.id} 
                              onClick={() => {
                                setSelectedTripForPlayback(log);
                                setPlaybackProgress(0);
                                setIsPlaying(true);
                              }}
                              className={cn(
                                "bg-zinc-900/30 border border-white/5 p-6 rounded-[2rem] space-y-4 cursor-pointer transition-all hover:bg-zinc-900/50",
                                selectedTripForPlayback?.id === log.id && "border-emerald-500/30 bg-zinc-900/60"
                              )}
                            >
                              <div className="flex justify-between items-start">
                                <div className="space-y-4 flex-1">
                                  <div className="flex gap-4">
                                    <div className="flex flex-col items-center gap-1 mt-1">
                                      <div className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                                      <div className="w-px h-10 bg-zinc-800" />
                                      <div className="w-2.5 h-2.5 rounded-full border border-zinc-600" />
                                    </div>
                                    <div className="space-y-3">
                                      <div>
                                        <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest leading-none mb-1">Pickup</div>
                                        <div className="text-sm font-medium text-zinc-300">{log.pickup}</div>
                                      </div>
                                      <div>
                                        <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest leading-none mb-1">Destination</div>
                                        <div className="text-sm font-medium text-zinc-300">{log.destination}</div>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                                <div className="text-right">
                                  <div className={cn(
                                    "text-xs font-black uppercase tracking-widest",
                                    log.status === 'safe' ? "text-emerald-500" : "text-red-500"
                                  )}>
                                    {log.status === 'safe' ? 'Safe End' : 'SOS Alert'}
                                  </div>
                                  <div className="text-[10px] font-bold text-zinc-600 mt-2">{log.distance}km • {Math.floor(log.duration / 60)}m</div>
                                </div>
                              </div>

                              {/* Expansion Player Panel */}
                              <AnimatePresence>
                                {selectedTripForPlayback?.id === log.id && (
                                  <motion.div 
                                    initial={{ height: 0, opacity: 0 }}
                                    animate={{ height: 'auto', opacity: 1 }}
                                    exit={{ height: 0, opacity: 0 }}
                                    className="overflow-hidden"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <div className="pt-4 mt-4 border-t border-white/5 space-y-4">
                                      <div className="flex items-center gap-4">
                                        <button 
                                          onClick={() => setIsPlaying(!isPlaying)}
                                          className="w-10 h-10 rounded-full bg-emerald-500 text-zinc-950 flex items-center justify-center shadow-lg shadow-emerald-500/20"
                                        >
                                          {isPlaying ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" className="ml-0.5" />}
                                        </button>
                                        
                                        <div className="flex-1 space-y-1">
                                          <div className="h-1.5 w-full bg-zinc-800 rounded-full overflow-hidden relative">
                                            <motion.div 
                                              className="absolute inset-y-0 left-0 bg-emerald-500"
                                              style={{ width: `${playbackProgress}%` }}
                                            />
                                            <input 
                                              type="range" 
                                              min="0" 
                                              max="100" 
                                              value={playbackProgress}
                                              onChange={(e) => setPlaybackProgress(Number(e.target.value))}
                                              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                                            />
                                          </div>
                                          <div className="flex justify-between text-[10px] font-bold text-zinc-500 uppercase tracking-widest">
                                            <span>{Math.floor((playbackProgress / 100) * log.duration)}s</span>
                                            <span>{log.duration}s</span>
                                          </div>
                                        </div>

                                        <button 
                                          onClick={() => handleShare(log)}
                                          className="w-10 h-10 rounded-full bg-zinc-800 text-zinc-400 flex items-center justify-center hover:text-white transition-colors"
                                        >
                                          <Share2 size={18} />
                                        </button>
                                      </div>
                                      
                                      <div className="flex items-center gap-2 px-2 py-2 bg-emerald-500/5 rounded-xl border border-emerald-500/10">
                                        <Volume2 size={12} className="text-emerald-500" />
                                        <span className="text-[10px] font-bold text-emerald-500/80 uppercase tracking-widest">Audio Evidence Verified • AI Analyzed</span>
                                      </div>
                                    </div>
                                  </motion.div>
                                )}
                              </AnimatePresence>
                                </div>
                              ))}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {viewMode === 'profile' && (
                <div className="flex-1 flex flex-col min-h-0 overflow-y-auto custom-scrollbar pr-2 pb-20">
                  <h2 className="text-4xl font-black tracking-tighter mb-8 px-2">Profile</h2>
                  
                  <div className="space-y-8">
                    {/* Personal Info */}
                    <div className="bg-zinc-900/50 border border-white/5 p-8 rounded-[2.5rem] space-y-6">
                      <div className="flex items-center gap-6">
                        <div className="relative group cursor-pointer">
                          <div className="w-24 h-24 bg-zinc-800 rounded-[2rem] border-2 border-white/10 flex items-center justify-center text-zinc-500 overflow-hidden">
                            {userProfile.personal.profilePicture ? (
                              <img src={userProfile.personal.profilePicture} className="w-full h-full object-cover" alt="Profile" />
                            ) : (
                              <UserCircle size={48} />
                            )}
                          </div>
                          <div className="absolute -bottom-2 -right-2 w-10 h-10 bg-emerald-500 rounded-2xl flex items-center justify-center text-zinc-950 shadow-xl border-4 border-zinc-900 group-hover:scale-110 transition-transform">
                            <Camera size={18} />
                          </div>
                        </div>
                        <div className="flex-1">
                          <h3 className="text-xs font-black text-emerald-500 uppercase tracking-[0.2em] mb-2">Personal Information</h3>
                          <p className="text-zinc-500 text-xs font-bold leading-relaxed">Your data is encrypted and only shared with responders during an active SOS.</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest ml-2">Full Name</label>
                          <input 
                            type="text" 
                            value={userProfile.personal.fullName}
                            onChange={(e) => setUserProfile(prev => ({ ...prev, personal: { ...prev.personal, fullName: e.target.value } }))}
                            className="w-full bg-zinc-950 border border-white/5 rounded-2xl px-4 py-3 text-sm focus:border-emerald-500/50 outline-none transition-all"
                            placeholder="e.g. John"
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest ml-2">Surname</label>
                          <input 
                            type="text" 
                            value={userProfile.personal.surname}
                            onChange={(e) => setUserProfile(prev => ({ ...prev, personal: { ...prev.personal, surname: e.target.value } }))}
                            className="w-full bg-zinc-950 border border-white/5 rounded-2xl px-4 py-3 text-sm focus:border-emerald-500/50 outline-none transition-all"
                            placeholder="e.g. Doe"
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest ml-2">Phone Number</label>
                        <input 
                          type="tel" 
                          value={userProfile.personal.phoneNumber}
                          onChange={(e) => setUserProfile(prev => ({ ...prev, personal: { ...prev.personal, phoneNumber: e.target.value } }))}
                          className="w-full bg-zinc-950 border border-white/5 rounded-2xl px-4 py-3 text-sm focus:border-emerald-500/50 outline-none transition-all"
                          placeholder="+27 82 123 4567"
                        />
                      </div>

                      <div className="space-y-2">
                        <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest ml-2">Home Address</label>
                        <textarea 
                          value={userProfile.personal.homeAddress}
                          onChange={(e) => setUserProfile(prev => ({ ...prev, personal: { ...prev.personal, homeAddress: e.target.value } }))}
                          className="w-full bg-zinc-950 border border-white/5 rounded-2xl px-4 py-3 text-sm focus:border-emerald-500/50 outline-none transition-all min-h-[80px]"
                          placeholder="123 Safety Street, Pretoria"
                        />
                      </div>
                    </div>

                    {/* Vehicle Info */}
                    <div className="bg-zinc-900/50 border border-white/5 p-8 rounded-[2.5rem] space-y-6">
                      <h3 className="text-xs font-black text-emerald-500 uppercase tracking-[0.2em]">Vehicle Information</h3>
                      
                      <div className="space-y-2">
                        <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest ml-2">Registration Number</label>
                        <input 
                          type="text" 
                          value={userProfile.vehicle.registrationNumber}
                          onChange={(e) => setUserProfile(prev => ({ ...prev, vehicle: { ...prev.vehicle, registrationNumber: e.target.value } }))}
                          className="w-full bg-zinc-950 border border-white/5 rounded-2xl px-4 py-3 text-sm focus:border-emerald-500/50 outline-none transition-all"
                          placeholder="ABC 123 GP"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest ml-2">Make</label>
                          <input 
                            type="text" 
                            value={userProfile.vehicle.make}
                            onChange={(e) => setUserProfile(prev => ({ ...prev, vehicle: { ...prev.vehicle, make: e.target.value } }))}
                            className="w-full bg-zinc-950 border border-white/5 rounded-2xl px-4 py-3 text-sm focus:border-emerald-500/50 outline-none transition-all"
                            placeholder="e.g. Toyota"
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest ml-2">Model</label>
                          <input 
                            type="text" 
                            value={userProfile.vehicle.model}
                            onChange={(e) => setUserProfile(prev => ({ ...prev, vehicle: { ...prev.vehicle, model: e.target.value } }))}
                            className="w-full bg-zinc-950 border border-white/5 rounded-2xl px-4 py-3 text-sm focus:border-emerald-500/50 outline-none transition-all"
                            placeholder="e.g. Corolla"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Emergency Info */}
                    <div className="bg-zinc-900/50 border border-white/5 p-8 rounded-[2.5rem] space-y-6">
                      <h3 className="text-xs font-black text-emerald-500 uppercase tracking-[0.2em]">Emergency Contacts</h3>
                      
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest ml-2">Next of Kin Name</label>
                          <input 
                            type="text" 
                            value={userProfile.emergency.nextOfKinName}
                            onChange={(e) => setUserProfile(prev => ({ ...prev, emergency: { ...prev.emergency, nextOfKinName: e.target.value } }))}
                            className="w-full bg-zinc-950 border border-white/5 rounded-2xl px-4 py-3 text-sm focus:border-emerald-500/50 outline-none transition-all"
                            placeholder="Name"
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest ml-2">Contact Number</label>
                          <input 
                            type="tel" 
                            value={userProfile.emergency.nextOfKinContact}
                            onChange={(e) => setUserProfile(prev => ({ ...prev, emergency: { ...prev.emergency, nextOfKinContact: e.target.value } }))}
                            className="w-full bg-zinc-950 border border-white/5 rounded-2xl px-4 py-3 text-sm focus:border-emerald-500/50 outline-none transition-all"
                            placeholder="Phone"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest ml-2">Tracking Company</label>
                          <input 
                            type="text" 
                            value={userProfile.emergency.trackingCompanyName}
                            onChange={(e) => setUserProfile(prev => ({ ...prev, emergency: { ...prev.emergency, trackingCompanyName: e.target.value } }))}
                            className="w-full bg-zinc-950 border border-white/5 rounded-2xl px-4 py-3 text-sm focus:border-emerald-500/50 outline-none transition-all"
                            placeholder="e.g. Tracker"
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest ml-2">Policy Number</label>
                          <input 
                            type="text" 
                            value={userProfile.emergency.trackingPolicyNumber}
                            onChange={(e) => setUserProfile(prev => ({ ...prev, emergency: { ...prev.emergency, trackingPolicyNumber: e.target.value } }))}
                            className="w-full bg-zinc-950 border border-white/5 rounded-2xl px-4 py-3 text-sm focus:border-emerald-500/50 outline-none transition-all"
                            placeholder="Policy #"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {viewMode === 'settings' && (
                <div className="flex-1 flex flex-col min-h-0">
                  <h2 className="text-4xl font-black tracking-tighter mb-8 px-2">Settings</h2>
                  
                  <div className="bg-zinc-900/50 border border-white/5 p-8 rounded-[2.5rem] space-y-8">
                    <div className="flex items-center justify-between group">
                      <div className="flex-1 pr-8">
                        <h4 className="font-bold text-lg mb-1">Incident Recording</h4>
                        <p className="text-zinc-500 text-xs font-bold leading-relaxed">Send 10-second audio recording to Guardians/Active Responders upon SOS trigger.</p>
                      </div>
                      <button 
                        onClick={() => setAppSettings(prev => ({ ...prev, incidentRecording: !prev.incidentRecording }))}
                        className={cn(
                          "w-14 h-8 rounded-full transition-all relative flex items-center px-1",
                          appSettings.incidentRecording ? "bg-emerald-500" : "bg-zinc-800"
                        )}
                      >
                        <motion.div 
                          animate={{ x: appSettings.incidentRecording ? 24 : 0 }}
                          className="w-6 h-6 bg-white rounded-full shadow-lg"
                        />
                      </button>
                    </div>

                    <div className="w-full h-px bg-white/5" />

                    <div className="flex items-center justify-between group">
                      <div className="flex-1 pr-8">
                        <h4 className="font-bold text-lg mb-1">Next of Kin Alert</h4>
                        <p className="text-zinc-500 text-xs font-bold leading-relaxed">Automatically notify Next of Kin when an SOS is triggered.</p>
                      </div>
                      <button 
                        onClick={() => setAppSettings(prev => ({ ...prev, nextOfKinAlert: !prev.nextOfKinAlert }))}
                        className={cn(
                          "w-14 h-8 rounded-full transition-all relative flex items-center px-1",
                          appSettings.nextOfKinAlert ? "bg-emerald-500" : "bg-zinc-800"
                        )}
                      >
                        <motion.div 
                          animate={{ x: appSettings.nextOfKinAlert ? 24 : 0 }}
                          className="w-6 h-6 bg-white rounded-full shadow-lg"
                        />
                      </button>
                    </div>

                    <div className="w-full h-px bg-white/5" />

                    <div className="flex items-center justify-between group">
                      <div className="flex-1 pr-8">
                        <h4 className="font-bold text-lg mb-1">Tracking Sync</h4>
                        <p className="text-zinc-500 text-xs font-bold leading-relaxed">Share Tracking Company details with nearby Guardians during an active alert.</p>
                      </div>
                      <button 
                        onClick={() => setAppSettings(prev => ({ ...prev, trackingSync: !prev.trackingSync }))}
                        className={cn(
                          "w-14 h-8 rounded-full transition-all relative flex items-center px-1",
                          appSettings.trackingSync ? "bg-emerald-500" : "bg-zinc-800"
                        )}
                      >
                        <motion.div 
                          animate={{ x: appSettings.trackingSync ? 24 : 0 }}
                          className="w-6 h-6 bg-white rounded-full shadow-lg"
                        />
                      </button>
                    </div>
                  </div>

                  <div className="mt-8 p-6 bg-emerald-500/5 border border-emerald-500/10 rounded-[2rem] flex items-center gap-4">
                    <div className="w-12 h-12 bg-emerald-500/10 rounded-2xl flex items-center justify-center text-emerald-500">
                      <Shield size={24} />
                    </div>
                    <div>
                      <div className="text-[10px] font-black text-emerald-500 uppercase tracking-widest mb-1">Privacy First</div>
                      <p className="text-zinc-500 text-[10px] font-bold leading-relaxed">Your data is only shared when you are in danger. We never sell or share your personal information.</p>
                    </div>
                  </div>
                </div>
              )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Persistent Floating Overlay Widget */}
        <motion.div 
          drag
          dragMomentum={false}
          dragConstraints={{ left: -150, right: 150, top: -500, bottom: 50 }}
          initial={{ x: 0, y: 0 }}
          style={{ 
            position: 'fixed',
            bottom: '3rem',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 10000
          }}
          className="cursor-grab active:cursor-grabbing"
        >
          <div className="relative flex flex-col items-center">
            
            {/* Start Button Pop-up */}
            <AnimatePresence>
              {widgetState === 'starting' && (
                <motion.button
                  initial={{ opacity: 0, y: 10, scale: 0.8 }}
                  animate={{ opacity: 1, y: -10, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.8 }}
                  onClick={handleStartTrip}
                  className="absolute -top-16 px-6 py-2 bg-emerald-500 text-zinc-950 font-black rounded-full shadow-2xl uppercase tracking-widest text-xs neon-glow-emerald whitespace-nowrap"
                >
                  Start Trip
                </motion.button>
              )}
            </AnimatePresence>

            {/* Main Widget Icon */}
            <div className="relative">
              {/* Pulse Background for Active/Emergency */}
              <AnimatePresence>
                {(widgetState === 'active' || widgetState === 'ending' || isEmergency) && (
                  <motion.div 
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1.5, opacity: 0.3 }}
                    exit={{ scale: 0.8, opacity: 0 }}
                    transition={{ duration: 1.5, repeat: Infinity }}
                    className={cn(
                      "absolute inset-0 rounded-full blur-2xl",
                      isEmergency ? "bg-red-500" : "bg-emerald-500"
                    )}
                  />
                )}
              </AnimatePresence>

              <motion.button
                whileTap={{ scale: 0.9 }}
                onClick={handleWidgetTap}
                onPointerDown={startLongPress}
                onPointerUp={stopLongPress}
                onPointerLeave={stopLongPress}
                className={cn(
                  "w-16 h-16 rounded-full flex flex-col items-center justify-center transition-all duration-500 shadow-2xl border-2 relative overflow-hidden",
                  widgetState === 'idle' ? "bg-zinc-900/40 backdrop-blur-md border-white/10 text-zinc-500" : 
                  isEmergency ? "bg-red-500 border-white/20 text-white neon-glow-red" : 
                  "bg-emerald-500 border-white/20 text-white neon-glow-emerald"
                )}
              >
                {/* Long Press Progress Overlay */}
                <AnimatePresence>
                  {isLongPressing && isEmergency && (
                    <motion.div 
                      initial={{ height: 0 }}
                      animate={{ height: '100%' }}
                      exit={{ height: 0 }}
                      transition={{ duration: 2, ease: "linear" }}
                      className="absolute bottom-0 left-0 right-0 bg-white/20 pointer-events-none"
                    />
                  )}
                </AnimatePresence>

                <div className="text-[8px] font-black uppercase tracking-widest mb-0.5 opacity-80 z-10">
                  {isEmergency ? (isLongPressing ? "Hold..." : "SOS") : (widgetState === 'active' || widgetState === 'ending') ? "Live" : "Idle"}
                </div>
                {(widgetState === 'active' || widgetState === 'ending' || isEmergency) ? (
                  <Mic size={20} className={cn("fill-current z-10", !isEmergency && "animate-pulse")} />
                ) : (
                  <MicOff size={20} className="opacity-50 z-10" />
                )}
              </motion.button>
            </div>

            {/* End Button Pop-up */}
            <AnimatePresence>
              {widgetState === 'ending' && (
                <motion.button
                  initial={{ opacity: 0, y: -10, scale: 0.8 }}
                  animate={{ opacity: 1, y: 10, scale: 1 }}
                  exit={{ opacity: 0, y: -10, scale: 0.8 }}
                  onClick={handleEndTrip}
                  className="absolute -bottom-16 px-6 py-2 bg-zinc-800 text-white border border-white/10 font-black rounded-full shadow-2xl uppercase tracking-widest text-xs whitespace-nowrap"
                >
                  End Trip
                </motion.button>
              )}
            </AnimatePresence>

            {/* Emergency Trigger (Only when active) */}
            <AnimatePresence>
              {widgetState === 'active' && !isEmergency && (
                <motion.button
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 50 }}
                  exit={{ opacity: 0, x: 20 }}
                  onClick={handleEmergency}
                  className="absolute left-full ml-4 w-12 h-12 rounded-full bg-red-500/20 border border-red-500/30 flex items-center justify-center text-red-500 hover:bg-red-500 hover:text-white transition-all shadow-xl"
                >
                  <AlertTriangle size={20} />
                </motion.button>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
