import React, { createContext, useContext, useState, useEffect } from 'react';
import { io } from 'socket.io-client';

// ==========================================
// Types Definition
// ==========================================

export interface Hospital {
  id: string;
  name: string;
  distanceKm: number;
  baseEtaMinutes: number;
  trafficCondition: 'Light' | 'Moderate' | 'Heavy';
  icuBeds: {
    total: number;
    available: number;
    occupied: number;
    reserved: number;
  };
  ventilators: {
    total: number;
    available: number;
    occupied: number;
    reserved: number;
  };
  bloodBank: {
    [group: string]: number;
  };
  specialists: {
    available: number;
    list: {
      name: string;
      specialty: string;
      onDuty: boolean;
    }[];
  };
  operationTheatres: {
    total: number;
    available: number;
    occupied: number;
  };
  traumaCare: {
    available: boolean;
  };
  occupancy: number; // percentage
  status: 'available' | 'limited' | 'full';
  lastUpdated: string;
  predictions: {
    icu30m: number;
    icu1h: number;
    icu2h: number;
    vent30m: number;
    vent1h: number;
    vent2h: number;
  };
}

export interface Patient {
  condition: string;
  severity: 'critical' | 'high' | 'moderate';
  age: number;
  requirements: {
    icu: boolean;
    ventilator: boolean;
    bloodGroup: string; // "O-", "A+", etc.
    specialist: string; // "None", "Trauma Surgeon", "Cardiologist", "Neurosurgeon"
    ot: boolean;
    trauma: boolean;
  };
}

export interface Ambulance {
  id: string;
  location: string;
  status: 'idle' | 'searching' | 'en_route' | 'arrived';
  patient: Patient | null;
  destination: string | null; // hospital id
  eta: number | null; // remaining minutes
  routeProgress: number; // 0 to 100
  lastActivity: string;
}

export interface RecommendationBreakdown {
  hospitalId: string;
  matchScore: number;
  resourceCompatibility: number;
  requirementMatch: number;
  etaScore: number;
  predictedAvailabilityScore: number;
  trafficScore: number;
  explanation: string;
  eta: number;
  distance: number;
}

export interface AppNotification {
  id: string;
  type: 'info' | 'success' | 'warning' | 'alert' | 'route';
  message: string;
  timestamp: string;
  read: boolean;
}

export interface AppState {
  currentUser: {
    role: 'operator' | 'admin' | null;
    username: string | null;
    hospitalId: string | null;
    email: string | null;
    token: string | null;
  };
  currentPage: 'dashboard' | 'new_emergency' | 'hospitals' | 'recommendations' | 'active_route' | 'history' | 'resources' | 'incoming_emergencies' | 'forecast' | 'analytics' | 'alerts' | 'settings';
  hospitals: Hospital[];
  ambulance: Ambulance;
  notifications: AppNotification[];
  activeRecommendations: RecommendationBreakdown[];
  selectedRecommendation: RecommendationBreakdown | null;
  hospitalAlert: {
    active: boolean;
    ambulanceId: string | null;
    severity: 'critical' | 'high' | 'moderate' | null;
    eta: number | null;
    requirements: any;
    confirmed: boolean;
  } | null;
  auditLogs: any[];
}

interface AppContextProps {
  state: AppState;
  login: (email: string, password: string, selectedRole: 'operator' | 'admin', selectedHospitalId: string | null) => Promise<{ success: boolean; error?: string }>;
  register: (name: string, email: string, password: string, role: 'operator' | 'admin', hospitalId: string | null, phone: string, otp?: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  setPage: (page: AppState['currentPage']) => void;
  updateHospitalResources: (hospitalId: string, updates: Partial<Hospital>) => Promise<void>;
  submitPatientRequirements: (patient: Patient) => Promise<void>;
  runAIRecommendation: () => Promise<RecommendationBreakdown[]>;
  acceptRecommendation: (rec: RecommendationBreakdown) => Promise<void>;
  acceptAndPrepareHospital: () => Promise<void>;
  cancelEmergency: () => Promise<void>;
  addNotification: (type: AppNotification['type'], message: string) => void;
  clearNotifications: () => void;
  runFullDemoSimulation: () => void;
  isSimulating: boolean;
  simStep: string;
  requestRegisterOtp: (email: string, hospitalId: string | null, role: 'operator' | 'admin') => Promise<{ success: boolean; error?: string }>;
  fetchAuditLogs: () => Promise<void>;
}

export const seedHospitalsList: Hospital[] = [
  {
    id: 'city-hospital',
    name: 'CityCare Medical Center',
    distanceKm: 7.1,
    baseEtaMinutes: 10,
    trafficCondition: 'Moderate',
    icuBeds: { total: 12, available: 8, occupied: 4, reserved: 0 },
    ventilators: { total: 8, available: 5, occupied: 3, reserved: 0 },
    bloodBank: { 'O-': 8, 'A+': 24, 'B+': 18, 'AB+': 12, 'O+': 20, 'A-': 10, 'B-': 8, 'AB-': 6 },
    specialists: {
      available: 3,
      list: [
        { name: 'Dr. Sarah Jenkins', specialty: 'Trauma Surgeon', onDuty: true },
        { name: 'Dr. David Carter', specialty: 'Cardiologist', onDuty: true },
        { name: 'Dr. Elena Rostova', specialty: 'Emergency Physician', onDuty: true }
      ]
    },
    operationTheatres: { total: 4, available: 2, occupied: 2 },
    traumaCare: { available: true },
    occupancy: 33,
    status: 'available',
    lastUpdated: '10:00 AM',
    predictions: { icu30m: 7, icu1h: 6, icu2h: 5, vent30m: 4, vent1h: 4, vent2h: 3 }
  },
  {
    id: 'metro-care',
    name: 'Metro General Hospital',
    distanceKm: 4.2,
    baseEtaMinutes: 6,
    trafficCondition: 'Light',
    icuBeds: { total: 10, available: 3, occupied: 7, reserved: 0 },
    ventilators: { total: 8, available: 0, occupied: 8, reserved: 0 },
    bloodBank: { 'O-': 0, 'A+': 8, 'B+': 10, 'AB+': 4, 'O+': 8, 'A-': 2, 'B-': 3, 'AB-': 1 },
    specialists: {
      available: 1,
      list: [
        { name: 'Dr. Alan Mercer', specialty: 'Emergency Physician', onDuty: true }
      ]
    },
    operationTheatres: { total: 2, available: 0, occupied: 2 },
    traumaCare: { available: false },
    occupancy: 70,
    status: 'limited',
    lastUpdated: '10:00 AM',
    predictions: { icu30m: 2, icu1h: 1, icu2h: 2, vent30m: 0, vent1h: 0, vent2h: 0 }
  },
  {
    id: 'sunrise-hospital',
    name: 'Sunrise Multispeciality Hospital',
    distanceKm: 9.3,
    baseEtaMinutes: 15,
    trafficCondition: 'Heavy',
    icuBeds: { total: 20, available: 10, occupied: 10, reserved: 0 },
    ventilators: { total: 15, available: 4, occupied: 11, reserved: 0 },
    bloodBank: { 'O-': 5, 'A+': 32, 'B+': 28, 'AB+': 14, 'O+': 25, 'A-': 12, 'B-': 10, 'AB-': 8 },
    specialists: {
      available: 5,
      list: [
        { name: 'Dr. Marcus Vance', specialty: 'Trauma Surgeon', onDuty: true },
        { name: 'Dr. Lisa Wong', specialty: 'Neurosurgeon', onDuty: true },
        { name: 'Dr. Raj Patel', specialty: 'Cardiologist', onDuty: true }
      ]
    },
    operationTheatres: { total: 6, available: 3, occupied: 3 },
    traumaCare: { available: true },
    occupancy: 50,
    status: 'available',
    lastUpdated: '10:00 AM',
    predictions: { icu30m: 9, icu1h: 9, icu2h: 10, vent30m: 4, vent1h: 3, vent2h: 4 }
  },
  {
    id: 'lifeline-health',
    name: 'LifeLine Emergency Hospital',
    distanceKm: 6.0,
    baseEtaMinutes: 9,
    trafficCondition: 'Moderate',
    icuBeds: { total: 12, available: 2, occupied: 10, reserved: 0 },
    ventilators: { total: 8, available: 1, occupied: 7, reserved: 0 },
    bloodBank: { 'O-': 2, 'A+': 15, 'B+': 12, 'AB+': 8, 'O+': 18, 'A-': 4, 'B-': 5, 'AB-': 2 },
    specialists: {
      available: 2,
      list: [
        { name: 'Dr. John Doe', specialty: 'Cardiologist', onDuty: true },
        { name: 'Dr. Jane Smith', specialty: 'Emergency Physician', onDuty: true }
      ]
    },
    operationTheatres: { total: 3, available: 1, occupied: 2 },
    traumaCare: { available: true },
    occupancy: 83,
    status: 'limited',
    lastUpdated: '10:00 AM',
    predictions: { icu30m: 1, icu1h: 1, icu2h: 2, vent30m: 1, vent1h: 0, vent2h: 1 }
  },
  {
    id: 'green-valley',
    name: 'Green Valley Medical Center',
    distanceKm: 11.2,
    baseEtaMinutes: 18,
    trafficCondition: 'Light',
    icuBeds: { total: 15, available: 8, occupied: 7, reserved: 0 },
    ventilators: { total: 10, available: 4, occupied: 6, reserved: 0 },
    bloodBank: { 'O-': 4, 'A+': 18, 'B+': 15, 'AB+': 10, 'O+': 22, 'A-': 6, 'B-': 5, 'AB-': 4 },
    specialists: {
      available: 2,
      list: [
        { name: 'Dr. Sarah Smith', specialty: 'Anesthesiologist', onDuty: true },
        { name: 'Dr. Elena Rostova', specialty: 'Emergency Physician', onDuty: true }
      ]
    },
    operationTheatres: { total: 4, available: 2, occupied: 2 },
    traumaCare: { available: false },
    occupancy: 46,
    status: 'available',
    lastUpdated: '10:00 AM',
    predictions: { icu30m: 7, icu1h: 6, icu2h: 8, vent30m: 3, vent1h: 2, vent2h: 3 }
  }
];

const AppContext = createContext<AppContextProps | undefined>(undefined);
const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
export const socket = io(API_URL || undefined);

export const calculateScores = (hospitalsList: Hospital[], patient: Patient): RecommendationBreakdown[] => {
  return hospitalsList.map(hospital => {
    // 1. Compatibility (35%)
    let resourcePenalties = 0;
    let totalRequirementsChecked = 0;
    let matchedRequirements = 0;
    const req = patient.requirements;
    
    if (req.icu) {
      totalRequirementsChecked++;
      if (hospital.icuBeds.available > 0) matchedRequirements++;
      else resourcePenalties += 35;
    }
    if (req.ventilator) {
      totalRequirementsChecked++;
      if (hospital.ventilators.available > 0) matchedRequirements++;
      else resourcePenalties += 35;
    }
    if (req.bloodGroup && req.bloodGroup !== 'Not Required') {
      totalRequirementsChecked++;
      const availableUnits = hospital.bloodBank[req.bloodGroup] || 0;
      if (availableUnits > 0) matchedRequirements++;
      else resourcePenalties += 15;
    }
    if (req.specialist && req.specialist !== 'None') {
      totalRequirementsChecked++;
      const specialistOnDuty = hospital.specialists.list.some(
        s => s.specialty === req.specialist && s.onDuty
      );
      if (specialistOnDuty) matchedRequirements++;
      else resourcePenalties += 20;
    }
    if (req.ot) {
      totalRequirementsChecked++;
      if (hospital.operationTheatres.available > 0) matchedRequirements++;
      else resourcePenalties += 15;
    }
    if (req.trauma) {
      totalRequirementsChecked++;
      if (hospital.traumaCare.available) matchedRequirements++;
      else resourcePenalties += 20;
    }

    const resourceCompatibilityScore = Math.max(100 - resourcePenalties, 0);

    // 2. Resource Availability (25%)
    let availabilityScore = 100;
    let checkedResources = 0;
    let resourceSum = 0;
    if (req.icu) {
      checkedResources++;
      const ratio = hospital.icuBeds.total > 0 ? hospital.icuBeds.available / hospital.icuBeds.total : 0;
      resourceSum += ratio * 100;
    }
    if (req.ventilator) {
      checkedResources++;
      const ratio = hospital.ventilators.total > 0 ? hospital.ventilators.available / hospital.ventilators.total : 0;
      resourceSum += ratio * 100;
    }
    if (req.ot) {
      checkedResources++;
      const ratio = hospital.operationTheatres.total > 0 ? hospital.operationTheatres.available / hospital.operationTheatres.total : 0;
      resourceSum += ratio * 100;
    }
    if (req.bloodGroup && req.bloodGroup !== 'Not Required') {
      checkedResources++;
      const units = hospital.bloodBank[req.bloodGroup] || 0;
      const ratio = units > 0 ? Math.min(units / 5, 1.0) : 0;
      resourceSum += ratio * 100;
    }
    if (req.specialist && req.specialist !== 'None') {
      checkedResources++;
      const count = hospital.specialists.list.filter(s => s.specialty === req.specialist && s.onDuty).length;
      const ratio = count > 0 ? Math.min(count / 2, 1.0) : 0;
      resourceSum += ratio * 100;
    }
    if (req.trauma) {
      checkedResources++;
      resourceSum += hospital.traumaCare.available ? 100 : 0;
    }
    if (checkedResources > 0) {
      availabilityScore = Math.round(resourceSum / checkedResources);
    }

    // 3. Predicted Availability (15%)
    let predictedScore = 100;
    let checkedPredictions = 0;
    let predSum = 0;
    if (req.icu) {
      checkedPredictions++;
      const ratio = hospital.icuBeds.total > 0 ? Math.max(hospital.predictions.icu30m, 0) / hospital.icuBeds.total : 0;
      predSum += Math.min(ratio, 1.0) * 100;
    }
    if (req.ventilator) {
      checkedPredictions++;
      const ratio = hospital.ventilators.total > 0 ? Math.max(hospital.predictions.vent30m, 0) / hospital.ventilators.total : 0;
      predSum += Math.min(ratio, 1.0) * 100;
    }
    if (checkedPredictions > 0) {
      predictedScore = Math.round(predSum / checkedPredictions);
    }

    // 4. ETA Score (10%)
    const trafficMultiplier = 
      hospital.trafficCondition === 'Light' ? 1.0 :
      hospital.trafficCondition === 'Moderate' ? 1.25 : 1.6;
    const eta = Math.round(hospital.baseEtaMinutes * trafficMultiplier);
    const etaScore = Math.max(Math.round(100 - (eta * 2.5)), 0);

    // 5. Distance Score (5%)
    const distance = hospital.distanceKm;
    const distanceScore = Math.max(Math.round(100 - (distance * 3)), 0);

    // 6. Traffic Score (5%)
    const trafficScore = 
      hospital.trafficCondition === 'Light' ? 100 :
      hospital.trafficCondition === 'Moderate' ? 80 : 40;

    // 7. Hospital Readiness Status Score (5%)
    const readinessScore = 
      hospital.status === 'available' ? 100 :
      hospital.status === 'limited' ? 70 : 30;

    const matchScore = Math.round(
      (resourceCompatibilityScore * 0.35) + 
      (availabilityScore * 0.25) + 
      (predictedScore * 0.15) + 
      (etaScore * 0.10) + 
      (distanceScore * 0.05) + 
      (trafficScore * 0.05) + 
      (readinessScore * 0.05)
    );

    let explanation = '';
    if (matchScore >= 90) {
      explanation = `AI recommends ${hospital.name} because it has a high compatibility match score (${matchScore}%) matching the patient's critical requirements.`;
    } else if (matchScore >= 75) {
      explanation = `Sub-optimal. Minor resource bottlenecks detected or traffic congestion along the route.`;
    } else {
      explanation = `Not recommended. Severe resource deficits (missing ICU beds or ventilators) or traffic delays.`;
    }

    return {
      hospitalId: hospital.id,
      matchScore,
      resourceCompatibility: resourceCompatibilityScore,
      requirementMatch: totalRequirementsChecked > 0 ? Math.round((matchedRequirements / totalRequirementsChecked) * 100) : 100,
      etaScore,
      predictedAvailabilityScore: predictedScore,
      trafficScore,
      explanation,
      eta,
      distance
    };
  }).sort((a, b) => {
    if (b.matchScore !== a.matchScore) {
      return b.matchScore - a.matchScore;
    }
    if (a.eta !== b.eta) {
      return a.eta - b.eta;
    }
    return a.distance - b.distance;
  });
};

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AppState>(() => {
    const saved = localStorage.getItem('smart_ambulance_state_fullstack');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (!parsed.hospitals || parsed.hospitals.length === 0) {
          parsed.hospitals = seedHospitalsList;
        }
        if (!parsed.auditLogs) {
          parsed.auditLogs = [];
        }
        return parsed;
      } catch (e) {
        console.error('Error parsing saved state', e);
      }
    }
    return {
      currentUser: { role: null, username: null, hospitalId: null, email: null, token: null },
      currentPage: 'dashboard',
      hospitals: seedHospitalsList,
      ambulance: {
        id: 'TN-38-AB-1234',
        location: 'Grid Sector 4B Standby',
        status: 'idle',
        patient: null,
        destination: null,
        eta: null,
        routeProgress: 0,
        lastActivity: 'Available on standby'
      },
      notifications: [],
      activeRecommendations: [],
      selectedRecommendation: null,
      hospitalAlert: null,
      auditLogs: []
    };
  });

  const [isSimulating, setIsSimulating] = useState(false);
  const [simStep, setSimStep] = useState('');

  // Persist state changes
  useEffect(() => {
    localStorage.setItem('smart_ambulance_state_fullstack', JSON.stringify(state));
  }, [state]);

  // Synchronize database states via REST APIs polling
  const syncWithDatabase = async () => {
    try {
      // 1. Fetch hospitals
      const resH = await fetch(`${API_URL}/api/hospitals`);
      let fetchedHospitals: Hospital[] = [];
      if (resH.ok) {
        fetchedHospitals = await resH.json();
        setState(prev => ({ ...prev, hospitals: fetchedHospitals }));
      }

      // 2. Fetch emergencies
      const resE = await fetch(`${API_URL}/api/emergencies`);
      if (resE.ok) {
        const emergencies = await resE.json();
        const active = emergencies.find((e: any) => e.status !== 'idle');
        if (active) {
          setState(prev => ({
            ...prev,
            ambulance: {
              ...prev.ambulance,
              status: active.status,
              patient: active.patient,
              destination: active.destination,
              eta: active.eta,
              routeProgress: active.routeProgress,
              lastActivity: active.lastActivity
            }
          }));
        } else {
          setState(prev => ({
            ...prev,
            ambulance: {
              ...prev.ambulance,
              status: 'idle',
              patient: null,
              destination: null,
              eta: null,
              routeProgress: 0,
              lastActivity: 'Available on standby'
            },
            activeRecommendations: []
          }));
        }
      }

      // 3. Fetch alert state
      const resAlert = await fetch(`${API_URL}/api/emergencies/alert`);
      if (resAlert.ok) {
        const alertData = await resAlert.json();
        setState(prev => ({ ...prev, hospitalAlert: alertData }));
      }

      // 4. Fetch notifications
      const role = state.currentUser.role;
      const hospId = state.currentUser.hospitalId;
      if (role) {
        const resN = await fetch(`${API_URL}/api/notifications?role=${role}${hospId ? `&hospitalId=${hospId}` : ''}`);
        if (resN.ok) {
          const notifications = await resN.json();
          setState(prev => ({ ...prev, notifications }));
        }
      }

      // 5. Fetch Audit Logs
      const token = state.currentUser.token;
      if (role && token) {
        const resA = await fetch(`${API_URL}/api/audit-logs?role=${role}${hospId ? `&hospitalId=${hospId}` : ''}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (resA.ok) {
          const auditLogs = await resA.json();
          setState(prev => ({ ...prev, auditLogs }));
        }
      }
    } catch (err) {
      console.warn('Backend API connection offline. Falling back to local frontend emulation.');
    }
  };

  // Poll database every 3 seconds for updates
  useEffect(() => {
    syncWithDatabase();
    const interval = setInterval(syncWithDatabase, 3000);
    return () => clearInterval(interval);
  }, [state.currentUser.role, state.currentUser.hospitalId, state.currentUser.token]);

  // Automatically recalculate AI recommendations when hospitals list or patient requirements change during active search
  useEffect(() => {
    if (state.ambulance.status === 'searching' && state.ambulance.patient) {
      const recs = calculateScores(state.hospitals, state.ambulance.patient);
      setState(prev => {
        const isDifferent = prev.activeRecommendations.length !== recs.length ||
          prev.activeRecommendations.some((r, i) => r.hospitalId !== recs[i].hospitalId || r.matchScore !== recs[i].matchScore);
        if (isDifferent) {
          return {
            ...prev,
            activeRecommendations: recs,
            selectedRecommendation: recs[0]
          };
        }
        return prev;
      });
    }
  }, [state.hospitals, state.ambulance.status, state.ambulance.patient]);

  // Establish Socket.IO Client listeners
  useEffect(() => {
    socket.on('connect', () => {
      console.log('Socket.IO Client connected successfully.');
    });

    socket.on('hospital_resources_updated', (data: { hospitalId: string; hospital: Hospital }) => {
      setState(prev => {
        const updatedList = prev.hospitals.map(h => h.id === data.hospitalId ? data.hospital : h);
        return { ...prev, hospitals: updatedList };
      });
      addNotification('info', `Real-time resource update for ${data.hospital.name}.`);
    });

    socket.on('emergency_updated', () => {
      syncWithDatabase();
    });

    socket.on('notification_created', (notif: AppNotification) => {
      setState(prev => {
        if (prev.notifications.some(n => n.id === notif.id)) return prev;
        return {
          ...prev,
          notifications: [notif, ...prev.notifications].slice(0, 30)
        };
      });
    });

    return () => {
      socket.off('connect');
      socket.off('hospital_resources_updated');
      socket.off('emergency_updated');
      socket.off('notification_created');
    };
  }, [state.currentUser.role, state.currentUser.hospitalId, state.currentUser.token]);

  // Route Tick Dispatcher (called only when ambulance is en route)
  useEffect(() => {
    let tickInterval: any;
    if (state.ambulance.status === 'en_route') {
      tickInterval = setInterval(async () => {
        try {
          const res = await fetch(`${API_URL}/api/emergencies/tick`, { method: 'POST' });
          if (res.ok) {
            const data = await res.json();
            if (data.active) {
              setState(prev => ({
                ...prev,
                ambulance: {
                  ...prev.ambulance,
                  status: data.emergency.status,
                  routeProgress: data.emergency.routeProgress,
                  eta: data.emergency.eta,
                  lastActivity: data.emergency.lastActivity
                }
              }));
              if (data.emergency.status === 'arrived') {
                clearInterval(tickInterval);
                syncWithDatabase();
              }
            }
          }
        } catch (err) {
          // Fallback manual tick if backend fails
          setState(prev => {
            const progress = Math.min(prev.ambulance.routeProgress + 20, 100);
            return {
              ...prev,
              ambulance: {
                ...prev.ambulance,
                routeProgress: progress,
                status: progress === 100 ? 'arrived' : 'en_route',
                eta: Math.max(Math.round((prev.ambulance.eta || 12) * (1 - progress / 100)), 0),
                lastActivity: progress === 100 ? 'Arrived. Handover complete.' : `En route (${progress}%)`
              }
            };
          });
        }
      }, 3000);
    }
    return () => clearInterval(tickInterval);
  }, [state.ambulance.status]);

  // ==========================================
  // Core Workflows
  // ==========================================

  const loginOffline = (
    email: string,
    _password: string,
    selectedRole: 'operator' | 'admin',
    selectedHospitalId: string | null
  ): { success: boolean } => {
    let username = 'Demo Operator';
    if (selectedRole === 'admin' && selectedHospitalId) {
      const h = state.hospitals.find(hp => hp.id === selectedHospitalId) || seedHospitalsList.find(hp => hp.id === selectedHospitalId);
      username = h ? `${h.name} Admin` : 'Hospital Admin';
    } else if (selectedRole === 'operator') {
      username = 'Ambulance Unit TN-38';
    }

    setState(prev => ({
      ...prev,
      currentUser: {
        role: selectedRole,
        username: username,
        hospitalId: selectedRole === 'admin' ? selectedHospitalId : null,
        email,
        token: null
      },
      currentPage: 'dashboard',
      hospitals: prev.hospitals.length > 0 ? prev.hospitals : seedHospitalsList
    }));
    addNotification('success', `Welcome back, ${username} (Demo Offline Mode).`);
    return { success: true };
  };

  const login = async (
    email: string, 
    password: string, 
    selectedRole: 'operator' | 'admin', 
    selectedHospitalId: string | null
  ): Promise<{ success: boolean; error?: string }> => {
    try {
      const res = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const data = await res.json();
      if (!res.ok) {
        if (password === 'demo123' && (data.dbOffline || res.status === 503 || data.error?.includes('database') || data.error?.includes('Database'))) {
          return loginOffline(email, password, selectedRole, selectedHospitalId);
        }
        return { success: false, error: data.error || 'Login failed.' };
      }

      setState(prev => {
        let username = data.user.name;
        if (selectedRole === 'admin' && selectedHospitalId) {
          const h = prev.hospitals.find(hp => hp.id === selectedHospitalId);
          username = h ? `${h.name} Admin` : username;
        } else if (selectedRole === 'operator') {
          username = 'Ambulance Unit TN-38';
        }

        return {
          ...prev,
          currentUser: {
            role: selectedRole,
            username: username,
            hospitalId: selectedRole === 'admin' ? selectedHospitalId : null,
            email: data.user.email,
            token: data.token
          },
          currentPage: 'dashboard'
        };
      });

      addNotification('success', `Welcome back, ${data.user.name}.`);
      return { success: true };
    } catch (err) {
      // Local fallback for offline presentations
      if (password === 'demo123') {
        return loginOffline(email, password, selectedRole, selectedHospitalId);
      }
      return { success: false, error: 'Database connection failed. Check if local backend is active.' };
    }
  };

  const requestRegisterOtp = async (
    email: string,
    hospitalId: string | null,
    role: 'operator' | 'admin'
  ): Promise<{ success: boolean; error?: string }> => {
    try {
      const res = await fetch(`${API_URL}/api/auth/register-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, hospitalId, role })
      });
      const data = await res.json();
      if (!res.ok) {
        return { success: false, error: data.error || 'Failed to request OTP.' };
      }
      return { success: true };
    } catch (err) {
      return { success: false, error: 'Server offline. Cannot request verification OTP.' };
    }
  };

  const register = async (
    name: string, 
    email: string, 
    password: string, 
    role: 'operator' | 'admin', 
    hospitalId: string | null, 
    phone: string,
    otp?: string
  ): Promise<{ success: boolean; error?: string }> => {
    try {
      const res = await fetch(`${API_URL}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, role, hospitalId, phone, otp })
      });

      const data = await res.json();
      if (!res.ok) {
        return { success: false, error: data.error || 'Registration failed.' };
      }
      return { success: true };
    } catch (err) {
      return { success: false, error: 'Server connection failed. Registration requires the backend server.' };
    }
  };

  const logout = async () => {
    const token = state.currentUser.token;
    if (token) {
      try {
        await fetch(`${API_URL}/api/auth/logout`, {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${token}` }
        });
      } catch (err) {
        console.warn('Backend offline. Logged out locally.');
      }
    }
    setState(prev => ({
      ...prev,
      currentUser: { role: null, username: null, hospitalId: null, email: null, token: null },
      currentPage: 'dashboard',
      selectedRecommendation: null,
      activeRecommendations: [],
      auditLogs: []
    }));
  };

  const fetchAuditLogs = async () => {
    const role = state.currentUser.role;
    const hospId = state.currentUser.hospitalId;
    const token = state.currentUser.token;
    if (role && token) {
      try {
        const res = await fetch(`${API_URL}/api/audit-logs?role=${role}${hospId ? `&hospitalId=${hospId}` : ''}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const auditLogs = await res.json();
          setState(prev => ({ ...prev, auditLogs }));
        }
      } catch (err) {
        console.warn('Failed to fetch audit logs.');
      }
    }
  };

  const setPage = (page: AppState['currentPage']) => {
    setState(prev => ({ ...prev, currentPage: page }));
  };

  const updateHospitalResources = async (hospitalId: string, updates: Partial<Hospital>) => {
    const token = state.currentUser.token;
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      const res = await fetch(`${API_URL}/api/hospitals/${hospitalId}/resources`, {
        method: 'PUT',
        headers,
        body: JSON.stringify(updates)
      });
      if (res.ok) {
        await syncWithDatabase();
      }
    } catch (err) {
      // Local fallback
      setState(prev => {
        const list = prev.hospitals.map(h => {
          if (h.id === hospitalId) {
            const merged = { ...h, ...updates };
            if (updates.icuBeds) {
              merged.icuBeds.available = Math.max(updates.icuBeds.total - updates.icuBeds.occupied - updates.icuBeds.reserved, 0);
              merged.occupancy = Math.round((updates.icuBeds.occupied / updates.icuBeds.total) * 100);
              merged.status = merged.icuBeds.available === 0 ? 'full' : merged.icuBeds.available < 3 ? 'limited' : 'available';
            }
            if (updates.ventilators) {
              merged.ventilators.available = Math.max(updates.ventilators.total - updates.ventilators.occupied - updates.ventilators.reserved, 0);
            }
            merged.lastUpdated = new Date().toLocaleTimeString();
            return merged;
          }
          return h;
        });
        return { ...prev, hospitals: list };
      });
    }
  };

  const submitPatientRequirements = async (patient: Patient) => {
    try {
      const res = await fetch(`${API_URL}/api/emergencies/create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ patient })
      });
      if (res.ok) {
        await syncWithDatabase();
      }
    } catch (err) {
      setState(prev => ({
        ...prev,
        ambulance: {
          ...prev.ambulance,
          patient,
          status: 'searching',
          lastActivity: 'AI matching ranks calculated...'
        }
      }));
    }
  };

  const runAIRecommendation = async (): Promise<RecommendationBreakdown[]> => {
    return new Promise((resolve) => {
      setTimeout(() => {
        setState(prev => {
          const patient = prev.ambulance.patient;
          if (!patient) return prev;

          const recs = calculateScores(prev.hospitals, patient);

          resolve(recs);
          addNotification('success', `AI recommendation complete. ${recs.length} hospitals ranked.`);
          
          return {
            ...prev,
            activeRecommendations: recs,
            selectedRecommendation: recs[0]
          };
        });
      }, 100);
    });
  };

  const acceptRecommendation = async (rec: RecommendationBreakdown) => {
    try {
      const res = await fetch(`${API_URL}/api/emergencies/accept`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hospitalId: rec.hospitalId,
          eta: rec.eta,
          distance: rec.distance
        })
      });
      if (res.ok) {
        await syncWithDatabase();
      }
    } catch (err) {
      // Local fallback
      setState(prev => ({
        ...prev,
        ambulance: {
          ...prev.ambulance,
          status: 'en_route',
          destination: rec.hospitalId,
          eta: rec.eta,
          routeProgress: 0,
          lastActivity: `En route - ETA: ${rec.eta} mins`
        },
        selectedRecommendation: rec,
        hospitalAlert: {
          active: true,
          ambulanceId: prev.ambulance.id,
          severity: prev.ambulance.patient?.severity || 'critical',
          eta: rec.eta,
          requirements: prev.ambulance.patient?.requirements || {},
          confirmed: false
        }
      }));
    }
  };

  const acceptAndPrepareHospital = async () => {
    try {
      const res = await fetch(`${API_URL}/api/emergencies/prepare`, { method: 'POST' });
      if (res.ok) {
        await syncWithDatabase();
      }
    } catch (err) {
      // Local fallback
      setState(prev => {
        if (!prev.hospitalAlert || !prev.selectedRecommendation) return prev;
        const hospitalId = prev.currentUser.hospitalId || prev.selectedRecommendation.hospitalId;
        
        const list = prev.hospitals.map(h => {
          if (h.id === hospitalId) {
            const updatedH = { ...h };
            const req = prev.ambulance.patient?.requirements;
            if (req) {
              if (req.icu && updatedH.icuBeds.available > 0) {
                updatedH.icuBeds.available -= 1;
                updatedH.icuBeds.reserved += 1;
              }
              if (req.ventilator && updatedH.ventilators.available > 0) {
                updatedH.ventilators.available -= 1;
                updatedH.ventilators.reserved += 1;
              }
            }
            return updatedH;
          }
          return h;
        });

        return {
          ...prev,
          hospitals: list,
          hospitalAlert: prev.hospitalAlert ? { ...prev.hospitalAlert, confirmed: true } : null
        };
      });
    }
  };

  const cancelEmergency = async () => {
    try {
      const res = await fetch(`${API_URL}/api/emergencies/cancel`, { method: 'POST' });
      if (res.ok) {
        await syncWithDatabase();
      }
    } catch (err) {
      // Local fallback
      setState(prev => ({
        ...prev,
        ambulance: {
          id: 'TN-38-AB-1234',
          location: 'Grid Sector 4B Standby',
          status: 'idle',
          patient: null,
          destination: null,
          eta: null,
          routeProgress: 0,
          lastActivity: 'Available on standby'
        },
        selectedRecommendation: null,
        activeRecommendations: [],
        hospitalAlert: null
      }));
    }
  };

  const addNotification = (type: AppNotification['type'], message: string) => {
    const newNotif: AppNotification = {
      id: Math.random().toString(36).substring(7),
      type,
      message,
      timestamp: new Date().toLocaleTimeString(),
      read: false
    };
    setState(prev => ({
      ...prev,
      notifications: [newNotif, ...prev.notifications].slice(0, 30)
    }));
  };

  const clearNotifications = async () => {
    try {
      const role = state.currentUser.role;
      const hospitalId = state.currentUser.hospitalId;
      await fetch(`${API_URL}/api/notifications/clear`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role, hospitalId })
      });
      await syncWithDatabase();
    } catch (err) {
      setState(prev => ({ ...prev, notifications: [] }));
    }
  };

  const runFullDemoSimulation = async () => {
    if (isSimulating) return;
    setIsSimulating(true);
    const delay = (ms: number) => new Promise(res => setTimeout(res, ms));

    try {
      setSimStep('Resetting system databases...');
      await cancelEmergency();
      await delay(1200);

      setSimStep('Ambulance log logged (Critical Trauma)...');
      const mockPatient: Patient = {
        condition: 'Severe Trauma - Motorbike crash, internal chest injuries.',
        severity: 'critical',
        age: 34,
        requirements: {
          icu: true,
          ventilator: true,
          bloodGroup: 'O-',
          specialist: 'Trauma Surgeon',
          ot: true,
          trauma: true
        }
      };
      await submitPatientRequirements(mockPatient);
      await delay(1500);

      setSimStep('Running AI scoring engine for 5 hospitals...');
      const recs = await runAIRecommendation();
      await delay(1500);

      const topRec = recs[0];
      setSimStep(`Selecting Recommended Hospital: ${state.hospitals.find((h: Hospital) => h.id === topRec.hospitalId)?.name || 'CityCare Center'}`);
      await delay(1505);

      setSimStep('Dispatched: route navigation started...');
      await acceptRecommendation(topRec);
      await delay(2000);

      setSimStep('Simulating hospital resource preparation request...');
      await acceptAndPrepareHospital();
      await delay(2000);

      setSimStep('Ambulance transit in progress...');
      for (let i = 25; i <= 100; i += 25) {
        await delay(1200);
        setSimStep(`Routing telemetry progress: ${i}%...`);
      }
      setSimStep('Patient Arrived. Emergency Resources Confirmed Ready!');
      await delay(3000);

    } catch (err) {
      console.error('Demo simulation error', err);
    } finally {
      setIsSimulating(false);
      setSimStep('');
    }
  };

  return (
    <AppContext.Provider value={{
      state,
      login,
      register,
      logout,
      setPage,
      updateHospitalResources,
      submitPatientRequirements,
      runAIRecommendation,
      acceptRecommendation,
      acceptAndPrepareHospital,
      cancelEmergency,
      addNotification,
      clearNotifications,
      runFullDemoSimulation,
      isSimulating,
      simStep,
      requestRegisterOtp,
      fetchAuditLogs
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (context === undefined) {
    
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
