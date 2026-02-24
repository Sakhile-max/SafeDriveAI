export interface Driver {
  id: string;
  name: string;
  location: { lat: number; lng: number };
  status: 'online' | 'on-trip' | 'offline';
  trustScore: number;
  distance?: string;
}

export interface TripLog {
  id: string;
  date: Date;
  dateString?: string;
  pickup: string;
  destination: string;
  duration: number;
  distance: number;
  status: 'safe' | 'incident';
  audioUrl?: string;
}

export interface GuardianGroup {
  id: string;
  name: string;
  activeTrips: number;
  trustScore: number;
  totalMembers: number;
  membersOnline: number;
  tripsToday: number;
  unreadAlerts: number;
}

export interface GroupIncident {
  id: string;
  time: string;
  location: string;
  firstToRespond: string;
  firstToArrive: string;
  status: 'resolved' | 'active';
}

export interface TripStats {
  duration: number;
  distance: number;
  status: 'idle' | 'active' | 'emergency';
  startTime?: Date;
  totalTripsToday: number;
}

export interface UserProfile {
  personal: {
    profilePicture?: string;
    fullName: string;
    surname: string;
    phoneNumber: string;
    homeAddress: string;
  };
  vehicle: {
    registrationNumber: string;
    make: string;
    model: string;
  };
  emergency: {
    nextOfKinName: string;
    nextOfKinContact: string;
    trackingCompanyName: string;
    trackingPolicyNumber: string;
  };
}

export interface AppSettings {
  incidentRecording: boolean;
  nextOfKinAlert: boolean;
  trackingSync: boolean;
}
