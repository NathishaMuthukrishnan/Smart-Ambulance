import React, { useState, useEffect } from 'react';
import { useApp, type Patient, type Hospital } from '../context/AppContext';
import { ShieldAlert, CheckCircle, Clock, Heart, PlusCircle, AlertCircle, Navigation, Compass, Building, MapPin } from 'lucide-react';
import { MapSimulator } from './MapSimulator';

export const AmbulanceDashboard: React.FC = () => {
  const { 
    state, 
    submitPatientRequirements, 
    runAIRecommendation, 
    acceptRecommendation, 
    cancelEmergency,
    setPage
  } = useApp();
  const { ambulance, hospitals, activeRecommendations, selectedRecommendation, currentPage } = state;

  const isEnRoute = ambulance.status === 'en_route' || ambulance.status === 'arrived';

  // Local Form states (initialized with standard emergency values)
  const [condition, setCondition] = useState('');
  const [severity, setSeverity] = useState<'critical' | 'high' | 'moderate'>('critical');
  const [age, setAge] = useState<number>(35);
  const [icu, setIcu] = useState(true);
  const [ventilator, setVentilator] = useState(true);
  const [bloodGroup, setBloodGroup] = useState('O-');
  const [specialist, setSpecialist] = useState('Trauma Surgeon');
  const [ot, setOt] = useState(true);
  const [trauma, setTrauma] = useState(true);

  // States
  const [selectedHospDetail, setSelectedHospDetail] = useState<Hospital | null>(null);
  const [formError, setFormError] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingStep, setProcessingStep] = useState(0);

  // Time clock
  const [time, setTime] = useState(new Date().toLocaleTimeString());
  useEffect(() => {
    const timer = setInterval(() => setTime(new Date().toLocaleTimeString()), 1000);
    return () => clearInterval(timer);
  }, []);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!condition.trim()) {
      setFormError('Please describe the patient condition/incident details.');
      return;
    }
    if (age <= 0 || age > 120) {
      setFormError('Please enter a valid age between 1 and 120.');
      return;
    }

    const patientData: Patient = {
      condition,
      severity,
      age,
      requirements: {
        icu,
        ventilator,
        bloodGroup,
        specialist,
        ot,
        trauma
      }
    };

    submitPatientRequirements(patientData);
    
    setIsProcessing(true);
    setProcessingStep(0);
    
    const steps = [
      'Patient requirements analyzed',
      'Hospital resources checked',
      'Distance calculated',
      'Traffic analyzed',
      'Future resource availability predicted',
      'Hospital compatibility match scores calculated'
    ];

    for (let i = 0; i < steps.length; i++) {
      await new Promise(resolve => setTimeout(resolve, 300));
      setProcessingStep(i + 1);
    }

    await runAIRecommendation();
    setIsProcessing(false);
    setPage('dashboard');
  };

  const handleQuickFill = (type: 'trauma' | 'cardiac' | 'stroke') => {
    if (type === 'trauma') {
      setCondition('Motor vehicle crash. Flail chest, severe blood loss.');
      setSeverity('critical');
      setAge(34);
      setIcu(true);
      setVentilator(true);
      setBloodGroup('O-');
      setSpecialist('Trauma Surgeon');
      setOt(true);
      setTrauma(true);
    } else if (type === 'cardiac') {
      setCondition('Acute myocardial infarction. EKG showing STEMI.');
      setSeverity('critical');
      setAge(62);
      setIcu(true);
      setVentilator(false);
      setBloodGroup('A+');
      setSpecialist('Cardiologist');
      setOt(true);
      setTrauma(false);
    } else if (type === 'stroke') {
      setCondition('Sudden hemiparesis and speech slurring.');
      setSeverity('high');
      setAge(71);
      setIcu(true);
      setVentilator(false);
      setBloodGroup('O+');
      setSpecialist('Neurosurgeon');
      setOt(false);
      setTrauma(true);
    }
  };

  // Nearest vs Best calculations based on dynamic database state
  const nearestHospital = hospitals.length > 0 ? hospitals.reduce((prev, curr) => 
    prev.distanceKm < curr.distanceKm ? prev : curr
  ) : null;

  const nearestRec = nearestHospital ? activeRecommendations.find(r => r.hospitalId === nearestHospital.id) : null;
  const recommendedRec = activeRecommendations.length > 0 ? activeRecommendations[0] : null;
  const bestHospital = recommendedRec ? hospitals.find(h => h.id === recommendedRec.hospitalId) : null;

  const getRequirementChecks = (hosp: Hospital, patient: Patient) => {
    const checks: { label: string; met: boolean }[] = [];
    const req = patient.requirements;
    
    if (req.icu) {
      checks.push({ label: 'ICU Bed', met: hosp.icuBeds.available > 0 });
    }
    if (req.ventilator) {
      checks.push({ label: 'Ventilator', met: hosp.ventilators.available > 0 });
    }
    if (req.bloodGroup && req.bloodGroup !== 'Not Required') {
      const avail = hosp.bloodBank[req.bloodGroup] || 0;
      checks.push({ label: `Blood ${req.bloodGroup}`, met: avail > 0 });
    }
    if (req.specialist && req.specialist !== 'None') {
      const spec = hosp.specialists.list.find((s: any) => s.specialty === req.specialist && s.onDuty);
      checks.push({ label: `${req.specialist}`, met: !!spec });
    }
    if (req.ot) {
      checks.push({ label: 'Surgery Room', met: hosp.operationTheatres.available > 0 });
    }
    if (req.trauma) {
      checks.push({ label: 'Trauma Care', met: hosp.traumaCare.available });
    }
    return checks;
  };

  return (
    <div className="space-y-6">
      
      {/* ========================================================
          LEVEL 1: CURRENT EMERGENCY / CRITICAL ALERT & TELEMETRY
          ======================================================== */}
      {ambulance.patient ? (
        <div className="bg-red-50 border-2 border-red-500 rounded-xl p-5 shadow-xs grid grid-cols-1 md:grid-cols-2 gap-6 relative overflow-hidden">
          <div className="absolute top-0 right-0 bg-red-650 text-white font-extrabold px-3 py-1 text-[9px] uppercase tracking-wider rounded-bl-lg">
            Active Emergency Dispatch
          </div>
          
          {/* Left panel: Patient details */}
          <div className="space-y-2">
            <div className="text-[10px] font-bold text-red-550 uppercase tracking-wider">Current Patient Condition</div>
            <div className="text-sm font-extrabold text-slate-900 leading-tight">
              {ambulance.patient.condition}
            </div>
            <div className="flex items-center space-x-3 mt-1.5">
              <span className={`text-[10px] font-black px-2 py-0.5 rounded ${
                ambulance.patient.severity === 'critical' ? 'bg-red-200 text-red-800' :
                ambulance.patient.severity === 'high' ? 'bg-amber-100 text-amber-800' :
                'bg-emerald-100 text-emerald-800'
              }`}>
                {ambulance.patient.severity.toUpperCase()}
              </span>
              <span className="text-xs text-slate-500 font-semibold">Age: {ambulance.patient.age}</span>
            </div>
            
            {/* Required Resources List */}
            <div className="flex flex-wrap gap-1.5 pt-2">
              {ambulance.patient.requirements.icu && <span className="bg-slate-200/60 text-slate-800 px-2 py-0.5 rounded text-[10px] font-bold">ICU Bed</span>}
              {ambulance.patient.requirements.ventilator && <span className="bg-slate-200/60 text-slate-800 px-2 py-0.5 rounded text-[10px] font-bold">Ventilator</span>}
              {ambulance.patient.requirements.ot && <span className="bg-slate-200/60 text-slate-800 px-2 py-0.5 rounded text-[10px] font-bold">Surgery Room</span>}
              {ambulance.patient.requirements.trauma && <span className="bg-slate-200/60 text-slate-800 px-2 py-0.5 rounded text-[10px] font-bold">Trauma Desk</span>}
              {ambulance.patient.requirements.specialist !== 'None' && (
                <span className="bg-indigo-50 text-indigo-700 border border-indigo-100 px-2 py-0.5 rounded text-[10px] font-bold">
                  Specialist: {ambulance.patient.requirements.specialist}
                </span>
              )}
              {ambulance.patient.requirements.bloodGroup !== 'Not Required' && (
                <span className="bg-red-50 text-red-750 border border-red-100 px-2 py-0.5 rounded text-[10px] font-bold">
                  Blood Group: {ambulance.patient.requirements.bloodGroup}
                </span>
              )}
            </div>
          </div>

          {/* Right panel: Ambulance telemetry */}
          <div className="space-y-3 border-t md:border-t-0 md:border-l border-red-200 pt-3 md:pt-0 md:pl-6 flex flex-col justify-between">
            <div className="space-y-2">
              <div className="text-[10px] font-bold text-slate-450 uppercase tracking-wider">Ambulance Telemetry</div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-slate-400">Ambulance ID:</span>
                  <div className="font-bold text-slate-800">{ambulance.id}</div>
                </div>
                <div>
                  <span className="text-slate-400">Position Status:</span>
                  <div className="font-bold text-slate-800 flex items-center space-x-1">
                    <span className="h-2 w-2 rounded-full bg-red-500 animate-ping"></span>
                    <span className="text-red-650 font-bold uppercase">{ambulance.status.replace('_', ' ')}</span>
                  </div>
                </div>
                <div className="col-span-2">
                  <span className="text-slate-400">GPS Location:</span>
                  <div className="font-semibold text-slate-700 flex items-center space-x-1">
                    <MapPin className="w-3.5 h-3.5 text-red-500" />
                    <span className="truncate">{ambulance.location}</span>
                  </div>
                </div>
              </div>
            </div>

            {selectedRecommendation && (
              <div className="bg-white/80 p-2.5 rounded-lg border border-red-100 flex justify-between items-center text-xs mt-2">
                <div>
                  <span className="text-slate-400 text-[10px] uppercase">Destination:</span>
                  <div className="font-extrabold text-slate-800">
                    {hospitals.find(h => h.id === selectedRecommendation.hospitalId)?.name}
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-slate-400 text-[10px] uppercase">Hospital Status:</span>
                  <div>
                    {state.hospitalAlert?.confirmed ? (
                      <span className="text-emerald-600 font-extrabold text-[11px]">🟢 HOSPITAL CONFIRMED</span>
                    ) : (
                      <span className="text-amber-600 font-bold text-[10px] animate-pulse">AWAITING CONFIRMATION</span>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="bg-slate-900 text-white rounded-xl p-5 shadow-md flex flex-wrap gap-4 items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-indigo-600 rounded-lg text-white">
              <Compass className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Smart Ambulance Operator</div>
              <div className="text-sm font-extrabold flex items-center space-x-2">
                <span>Ambulance ID: {ambulance.id}</span>
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400"></span>
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-6 text-xs text-slate-350">
            <div>
              <span className="text-slate-400">Position coordinates:</span>
              <div className="font-semibold text-white">Grid Sector 4B Standby</div>
            </div>
            <div>
              <span className="text-slate-400">Status Check:</span>
              <div className="font-semibold text-emerald-400">🟢 Standby - System Ready</div>
            </div>
            <div>
              <span className="text-slate-400">Live Clock:</span>
              <div className="font-semibold text-white">{time}</div>
            </div>
          </div>

          <button
            onClick={() => setPage('new_emergency')}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-4 py-2 rounded-lg text-xs transition cursor-pointer flex items-center space-x-1.5 shadow-lg shadow-indigo-900/15"
          >
            <PlusCircle className="w-4 h-4" />
            <span>+ LOG INCIDENT</span>
          </button>
        </div>
      )}

      {/* ========================================================
          LEVEL 2: IMPORTANT KPIs STRIP
          ======================================================== */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-xs flex flex-col justify-between">
          <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">AI Recommended</span>
          <div className="text-sm font-extrabold text-slate-800 mt-1 truncate">
            {ambulance.patient && selectedRecommendation 
              ? hospitals.find(h => h.id === selectedRecommendation.hospitalId)?.name 
              : 'Awaiting Intake'}
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-xs flex flex-col justify-between">
          <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">AI Match score</span>
          <div className="text-lg font-black text-indigo-650 mt-1">
            {ambulance.patient && selectedRecommendation ? `${selectedRecommendation.matchScore}%` : '—'}
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-xs flex flex-col justify-between">
          <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">Transit distance</span>
          <div className="text-sm font-black text-slate-850 mt-1">
            {ambulance.patient && selectedRecommendation ? `${selectedRecommendation.distance} km` : '—'}
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-xs flex flex-col justify-between">
          <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">Calculated Live ETA</span>
          <div className="text-sm font-black text-red-650 flex items-center space-x-1 mt-1">
            {ambulance.patient && selectedRecommendation ? (
              <>
                <Clock className="w-4 h-4 text-red-500 animate-pulse" />
                <span className="font-mono text-red-650 font-black">{ambulance.eta}</span>
                <span className="text-[10px] text-slate-400">mins</span>
              </>
            ) : '—'}
          </div>
        </div>
      </div>

      {/* ========================================================
          LEVEL 3: MAIN ACTION / WORKFLOW SWITCH
          ======================================================== */}
      {currentPage === 'dashboard' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          <div className="lg:col-span-8 space-y-6">
            
            {/* Case 1: Ambulance Standby */}
            {ambulance.status === 'idle' && (
              <div className="bg-white rounded-xl shadow-xs border border-slate-100 p-8 text-center space-y-4">
                <Compass className="w-12 h-12 text-slate-300 mx-auto" />
                <div className="max-w-md mx-auto space-y-2">
                  <h3 className="text-base font-extrabold text-slate-800">Ready for Emergency Dispatches</h3>
                  <p className="text-xs text-slate-450 leading-relaxed">
                    Log critical trauma or cardiac requirements. The AI platform will calculate dynamic compatibility scores for all network hospitals.
                  </p>
                </div>
                <button
                  onClick={() => setPage('new_emergency')}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-6 py-2.5 rounded-lg text-xs transition cursor-pointer inline-flex items-center space-x-2 shadow-lg shadow-indigo-900/10"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>+ NEW EMERGENCY</span>
                </button>
              </div>
            )}

            {/* Case 2: AI recommendations ranking page */}
            {ambulance.status === 'searching' && activeRecommendations.length > 0 && (
              <div className="space-y-6">
                
                {/* Visual Banner */}
                <div className="bg-indigo-50 border-l-4 border-indigo-600 p-4 rounded-r-xl">
                  <div className="flex items-start space-x-3">
                    <ShieldAlert className="w-5 h-5 text-indigo-650 mt-0.5 flex-shrink-0" />
                    <div>
                      <h4 className="font-extrabold text-indigo-950 text-sm">AI Routing Decision Recommendations</h4>
                      <p className="text-xs text-indigo-900 leading-relaxed mt-0.5">
                        Matches are calculated from dynamic ventilator readiness forecasts, surgeon shift schedules, and traffic ETA indices.
                      </p>
                    </div>
                  </div>
                </div>
                            {/* VISUAL FEATURE: NEAREST VS BEST COMPARISON CARD */}
                {nearestHospital && recommendedRec && bestHospital && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    
                    {/* Nearest (Metro General) */}
                    <div className="bg-slate-900 border-2 border-red-500 rounded-xl p-5 shadow-lg relative overflow-hidden flex flex-col justify-between text-slate-200">
                      <div className="absolute top-0 right-0 bg-red-650 text-white font-extrabold px-3 py-1 rounded-bl-lg text-[9px] uppercase tracking-wide">
                        Nearest Hospital
                      </div>
                      <div className="space-y-3">
                        <h3 className="text-red-400 font-extrabold text-[10px] uppercase tracking-wider">NEAREST HOSPITAL</h3>
                        <h4 className="font-black text-white text-sm truncate">
                          {nearestHospital.name}
                        </h4>
                        
                        <div className="space-y-2 text-xs border-t border-slate-800 pt-3">
                          <div className="flex justify-between">
                            <span className="text-slate-400">Distance:</span>
                            <span className="font-extrabold text-white">{nearestHospital.distanceKm} km</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-400">ETA:</span>
                            <span className="font-extrabold text-white">{nearestRec ? `${nearestRec.eta} min` : `${nearestHospital.baseEtaMinutes} min`}</span>
                          </div>
                          <div className="border-t border-slate-800 my-2 pt-2 text-[11px] space-y-1">
                            <div className="text-slate-400 font-bold mb-1">Requirement Analysis:</div>
                            {ambulance.patient && getRequirementChecks(nearestHospital, ambulance.patient).map((check, idx) => (
                              <div key={idx} className={check.met ? "text-emerald-400 font-bold flex items-center space-x-1.5" : "text-red-450 font-bold flex items-center space-x-1.5"}>
                                <span>{check.met ? '✓' : '❌'}</span>
                                <span className="text-[10px]">{check.label} {check.met ? 'Available' : 'Unavailable'}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between">
                        <span className="text-[10px] text-slate-400 font-bold uppercase">AI Match</span>
                        <span className="text-xl font-black text-red-500">{nearestRec ? `${nearestRec.matchScore}%` : '—'}</span>
                      </div>
                    </div>

                    {/* Best (CityCare Medical Center) */}
                    <div className="bg-slate-900 border-2 border-indigo-500 rounded-xl p-5 shadow-lg relative overflow-hidden flex flex-col justify-between text-slate-200">
                      <div className="absolute top-0 right-0 bg-indigo-650 text-white font-extrabold px-3 py-1 rounded-bl-lg text-[9px] uppercase tracking-wide">
                        AI Recommended
                      </div>
                      <div className="space-y-3">
                        <h3 className="text-indigo-400 font-extrabold text-[10px] uppercase tracking-wider">🧠 AI RECOMMENDED HOSPITAL</h3>
                        <h4 className="font-black text-white text-sm truncate">
                          {bestHospital.name}
                        </h4>
                        
                        <div className="space-y-2 text-xs border-t border-slate-800 pt-3">
                          <div className="flex justify-between">
                            <span className="text-slate-400">Distance:</span>
                            <span className="font-extrabold text-white">{recommendedRec.distance} km</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-400">ETA:</span>
                            <span className="font-extrabold text-white">{recommendedRec.eta} min</span>
                          </div>
                          <div className="border-t border-slate-800 my-2 pt-2 text-[11px] space-y-1">
                            <div className="text-slate-400 font-bold mb-1">Requirement Analysis:</div>
                            {ambulance.patient && getRequirementChecks(bestHospital, ambulance.patient).map((check, idx) => (
                              <div key={idx} className={check.met ? "text-emerald-400 font-bold flex items-center space-x-1.5" : "text-red-450 font-bold flex items-center space-x-1.5"}>
                                <span>{check.met ? '✓' : '❌'}</span>
                                <span className="text-[10px]">{check.label} {check.met ? 'Available' : 'Unavailable'}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between">
                        <span className="text-[10px] text-slate-400 font-bold uppercase">AI Match</span>
                        <span className="text-2xl font-black text-indigo-400">{recommendedRec.matchScore}%</span>
                      </div>
                    </div>

                  </div>
                )}

                {/* Explanation block */}
                {bestHospital && nearestHospital && recommendedRec && (
                  <div className="bg-indigo-950/40 text-indigo-200 p-4 rounded-xl border border-indigo-800/50 text-xs font-semibold leading-relaxed">
                    💡 <strong>Decision Logic:</strong> The nearest hospital is not always the best hospital. AI selected <strong>{bestHospital.name}</strong> over <strong>{nearestHospital.name}</strong> because it has a higher compatiblity match score ({recommendedRec.matchScore}% vs {nearestRec?.matchScore || '—'}%) matching the patient's critical requirements.
                  </div>
                )}

                {/* Match Lists Ranks */}
                <div className="bg-slate-900 rounded-xl border border-slate-850 p-4 space-y-3">
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">HOSPITAL NETWORK MATCH RANKINGS</div>
                  <div className="space-y-2">
                    {activeRecommendations.map((rec, idx) => (
                      <div key={rec.hospitalId} className="flex justify-between items-center p-2.5 bg-slate-950 border border-slate-850 rounded-lg text-xs">
                        <div className="flex items-center space-x-2">
                          <span className="bg-slate-800 text-slate-300 font-bold px-1.5 py-0.5 rounded text-[10px]">Rank {idx + 1}</span>
                          <span className="font-bold text-white">{hospitals.find(h => h.id === rec.hospitalId)?.name}</span>
                        </div>
                        <div className="flex items-center space-x-4">
                          <span className="text-slate-400">{rec.distance} km • {rec.eta} mins</span>
                          <span className="font-black text-indigo-400">{rec.matchScore}% match</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Actions row */}
                <div className="flex justify-end space-x-3">
                  <button 
                    onClick={cancelEmergency}
                    className="px-4 py-2 border border-slate-250 hover:bg-slate-50 text-slate-650 font-bold rounded-lg text-xs cursor-pointer transition"
                  >
                    Abort Dispatch
                  </button>
                  {recommendedRec && (
                    <button
                      onClick={() => acceptRecommendation(recommendedRec)}
                      className="bg-indigo-650 hover:bg-indigo-700 text-white font-extrabold px-6 py-2 rounded-lg text-xs cursor-pointer transition shadow-md"
                    >
                      Accept AI Recommendation & Get Route
                    </button>
                  )}
                </div>

              </div>
            )}

            {/* Case 3: Navigation En Route / Arrived */}
            {isEnRoute && selectedRecommendation && (
              <div className="bg-white rounded-xl border border-slate-100 p-6 space-y-6 shadow-xs">
                
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <div>
                    <h3 className="font-extrabold text-slate-850 text-sm uppercase">
                      {ambulance.status === 'arrived' ? 'Patient Arrived — Admission Handover' : 'ACTIVE EMERGENCY'}
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">Ambulance transit coordination console</p>
                  </div>
                  
                  {state.hospitalAlert?.confirmed ? (
                    <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-100 rounded-full text-[10px] font-extrabold animate-pulse">
                      🟢 HOSPITAL CONFIRMED
                    </span>
                  ) : (
                    <span className="px-2.5 py-1 bg-amber-50 text-amber-700 border border-amber-100 rounded-full text-[10px] font-bold">
                      Awaiting Hospital Acceptance...
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-100 text-xs">
                  <div>
                    <span className="text-slate-400">Patient Status:</span>
                    <div className="font-bold text-red-650 uppercase">{ambulance.patient?.severity} emergency</div>
                  </div>
                  <div>
                    <span className="text-slate-400">Destination:</span>
                    <div className="font-bold text-slate-750">{hospitals.find(h => h.id === ambulance.destination)?.name}</div>
                  </div>
                  <div>
                    <span className="text-slate-400">Distance Remaining:</span>
                    <div className="font-bold text-slate-750">{selectedRecommendation.distance} km</div>
                  </div>
                  <div>
                    <span className="text-slate-400">Live ETA:</span>
                    <div className="font-bold text-slate-750 font-mono">{ambulance.eta} mins</div>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="space-y-1 bg-slate-50 p-4 rounded-xl border border-slate-100">
                  <div className="flex justify-between text-xs text-slate-450 font-semibold">
                    <span>Grid Sector 4B Standby</span>
                    <span>{hospitals.find(h => h.id === ambulance.destination)?.name}</span>
                  </div>
                  <div className="w-full bg-slate-200 h-3 rounded-full overflow-hidden mt-1">
                    <div 
                      className="bg-indigo-650 h-full rounded-full transition-all duration-1000 ease-out"
                      style={{ width: `${ambulance.routeProgress}%` }}
                    ></div>
                  </div>
                  <div className="flex justify-between text-[9px] text-slate-400 font-bold mt-1 uppercase">
                    <span>Dispatched</span>
                    <span>{ambulance.routeProgress}% Completed</span>
                    <span>Arrived</span>
                  </div>
                </div>

                {ambulance.status === 'arrived' ? (
                  <div className="bg-emerald-50 border border-emerald-100 p-5 rounded-xl text-center space-y-3">
                    <CheckCircle className="w-10 h-10 text-emerald-500 mx-auto" />
                    <h4 className="font-black text-emerald-950 text-sm"># PATIENT ARRIVED</h4>
                    <h5 className="font-bold text-emerald-800 text-xs"># EMERGENCY RESOURCES READY</h5>
                    <p className="text-xs text-emerald-700 max-w-md mx-auto">
                      All reserved local ICU beds, ventilators, surgical rooms, and specialists are confirmed in position. Roster handover completed.
                    </p>
                    <button
                      onClick={cancelEmergency}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2 px-6 rounded-lg text-xs transition cursor-pointer"
                    >
                      Clear Incident & Return Standby
                    </button>
                  </div>
                ) : (
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-400 font-bold uppercase">Status: <span className="text-amber-600">🟠 EN ROUTE ({ambulance.routeProgress}%)</span></span>
                    <div className="space-x-2">
                      <button
                        onClick={() => alert('Recalculating alternative routes with traffic conditions...')}
                        className="px-3.5 py-2 border border-slate-250 hover:bg-slate-50 text-slate-650 font-bold rounded-lg text-xs cursor-pointer transition"
                      >
                        RECALCULATE
                      </button>
                      <button
                        onClick={cancelEmergency}
                        className="bg-red-50 hover:bg-red-100 text-red-650 border border-red-100 font-bold px-4 py-2 rounded-lg text-xs cursor-pointer transition"
                      >
                        CANCEL
                      </button>
                    </div>
                  </div>
                )}

              </div>
            )}

          </div>

          {/* Level 4: Map Simulator Panel */}
          <div className="lg:col-span-4 space-y-6">
            <MapSimulator />
          </div>

        </div>
      )}

      {/* VIEW: CREATE NEW EMERGENCY (Intake form / AI loading checklist) */}
      {currentPage === 'new_emergency' && (
        <div className="bg-white rounded-xl shadow-xs border border-slate-100 p-6 max-w-3xl">
          {isProcessing ? (
            <div className="text-center space-y-6 py-6 animate-pulse">
              <div className="flex flex-col items-center justify-center">
                <div className="relative">
                  <div className="w-16 h-16 rounded-full border-4 border-indigo-105 border-t-indigo-650 animate-spin"></div>
                  <Heart className="w-6 h-6 text-red-505 absolute inset-0 m-auto animate-pulse" />
                </div>
                <h3 className="font-extrabold text-slate-800 text-base mt-5">AI DECISION ENGINE</h3>
                <p className="text-slate-450 text-xs mt-1">Executing multi-variable compatibility calculations...</p>
              </div>

              {/* Progress Checklist */}
              <div className="max-w-md mx-auto text-left bg-slate-50 border border-slate-105 p-4 rounded-xl space-y-2.5">
                {[
                  'Patient requirements analyzed',
                  'Hospital resources checked',
                  'Distance calculated',
                  'Traffic analyzed',
                  'Future resource availability predicted',
                  'Hospital compatibility match scores calculated'
                ].map((step, idx) => (
                  <div key={idx} className="flex items-center space-x-2.5 text-xs">
                    {processingStep > idx ? (
                      <CheckCircle className="w-4.5 h-4.5 text-emerald-500 flex-shrink-0" />
                    ) : (
                      <div className="w-4.5 h-4.5 rounded-full border-2 border-slate-205 flex-shrink-0"></div>
                    )}
                    <span className={processingStep > idx ? 'text-slate-700 font-semibold' : 'text-slate-400'}>
                      {processingStep > idx ? '✓ ' : '• '}{step}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-5">
                <div>
                  <h3 className="font-extrabold text-slate-800 text-sm flex items-center space-x-2">
                    <PlusCircle className="w-5 h-5 text-indigo-600" />
                    <span>Smart Emergency Intake</span>
                  </h3>
                  <p className="text-xs text-slate-400">Configure case symptoms and required equipment parameters</p>
                </div>
                
                <div className="flex space-x-1.5">
                  <button 
                    type="button"
                    onClick={() => handleQuickFill('trauma')} 
                    className="px-2.5 py-1 bg-red-50 text-red-700 border border-red-100 rounded-lg text-[10px] font-bold hover:bg-red-100 transition cursor-pointer"
                  >
                    + Trauma Case
                  </button>
                  <button 
                    type="button"
                    onClick={() => handleQuickFill('cardiac')} 
                    className="px-2.5 py-1 bg-amber-50 text-amber-700 border border-amber-100 rounded-lg text-[10px] font-bold hover:bg-amber-100 transition cursor-pointer"
                  >
                    + STEMI Case
                  </button>
                  <button 
                    type="button"
                    onClick={() => handleQuickFill('stroke')} 
                    className="px-2.5 py-1 bg-blue-50 text-blue-700 border border-blue-100 rounded-lg text-[10px] font-bold hover:bg-blue-100 transition cursor-pointer"
                  >
                    + Stroke Case
                  </button>
                </div>
              </div>

              {formError && (
                <div className="bg-red-50 border border-red-100 text-red-650 p-3 rounded-lg text-xs font-bold mb-4 flex items-center space-x-2">
                  <AlertCircle className="w-4.5 h-4.5 flex-shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <form onSubmit={handleSearch} className="space-y-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-450 uppercase tracking-wider mb-1.5">Incident condition & Clinical Notes</label>
                  <textarea
                    value={condition}
                    onChange={(e) => setCondition(e.target.value)}
                    placeholder="Details of accident, vital status signs, symptoms..."
                    rows={2}
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-450 uppercase tracking-wider mb-1.5">Emergency Severity</label>
                    <select
                      value={severity}
                      onChange={(e) => setSeverity(e.target.value as any)}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 focus:outline-none"
                    >
                      <option value="critical">🔴 Critical / Life-Threatening</option>
                      <option value="high">🟡 High Severity</option>
                      <option value="moderate">🟢 Moderate / Stable</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-450 uppercase tracking-wider mb-1.5">Age</label>
                    <input
                      type="number"
                      value={age}
                      onChange={(e) => setAge(parseInt(e.target.value) || 0)}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Checklist */}
                <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl">
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-3">Resource Requirements Checklist</div>
                  
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <label className="flex items-center space-x-2 cursor-pointer">
                      <input 
                        type="checkbox" 
                        checked={icu} 
                        onChange={(e) => setIcu(e.target.checked)}
                        className="w-4 h-4 text-indigo-600 rounded border-slate-350" 
                      />
                      <span className="text-xs text-slate-655 font-semibold">ICU Bed</span>
                    </label>

                    <label className="flex items-center space-x-2 cursor-pointer">
                      <input 
                        type="checkbox" 
                        checked={ventilator} 
                        onChange={(e) => setVentilator(e.target.checked)}
                        className="w-4 h-4 text-indigo-600 rounded border-slate-350" 
                      />
                      <span className="text-xs text-slate-655 font-semibold">Ventilator</span>
                    </label>

                    <label className="flex items-center space-x-2 cursor-pointer">
                      <input 
                        type="checkbox" 
                        checked={ot} 
                        onChange={(e) => setOt(e.target.checked)}
                        className="w-4 h-4 text-indigo-600 rounded border-slate-350" 
                      />
                      <span className="text-xs text-slate-655 font-semibold">Operation Theatre</span>
                    </label>

                    <label className="flex items-center space-x-2 cursor-pointer">
                      <input 
                        type="checkbox" 
                        checked={trauma} 
                        onChange={(e) => setTrauma(e.target.checked)}
                        className="w-4 h-4 text-indigo-600 rounded border-slate-350" 
                      />
                      <span className="text-xs text-slate-655 font-semibold">Trauma Desk</span>
                    </label>
                  </div>

                  <div className="grid grid-cols-2 gap-4 mt-4 pt-4 border-t border-slate-200">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-455 uppercase tracking-wider mb-1">Required Blood Group</label>
                      <select
                        value={bloodGroup}
                        onChange={(e) => setBloodGroup(e.target.value)}
                        className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-600 focus:outline-none"
                      >
                        <option value="Not Required">Not Required</option>
                        <option value="O-">O Negative (Universal)</option>
                        <option value="O+">O Positive</option>
                        <option value="A+">A Positive</option>
                        <option value="A-">A Negative</option>
                        <option value="B+">B Positive</option>
                        <option value="AB+">AB Positive</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-455 uppercase tracking-wider mb-1">Required Specialists</label>
                      <select
                        value={specialist}
                        onChange={(e) => setSpecialist(e.target.value)}
                        className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-600 focus:outline-none"
                      >
                        <option value="None">None Required</option>
                        <option value="Trauma Surgeon">Trauma Surgeon</option>
                        <option value="Cardiologist">Cardiologist</option>
                        <option value="Neurosurgeon">Neurosurgeon</option>
                      </select>
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full bg-[#0f172a] hover:bg-slate-800 text-white font-bold py-3.5 rounded-lg text-xs transition cursor-pointer flex items-center justify-center space-x-2"
                >
                  <Compass className="w-4 h-4 text-sky-400 animate-spin-slow" />
                  <span>FIND BEST HOSPITAL</span>
                </button>
              </form>
            </>
          )}
        </div>
      )}

      {/* ========================================================
          VIEW: HOSPITALS LIST (HOSPITAL NETWORK)
          ======================================================== */}
      {currentPage === 'hospitals' && (
        <div className="bg-slate-900 rounded-xl shadow-lg border border-slate-800 p-6 space-y-4 text-slate-100 animate-fade-in">
          <div>
            <h3 className="font-extrabold text-white text-sm uppercase tracking-tight">HOSPITAL NETWORK</h3>
            <p className="text-xs text-slate-400">Directory coordinates and active capability telemetry</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 font-bold uppercase text-[9px] tracking-wider">
                  <th className="py-2.5">Hospital Name</th>
                  <th className="py-2.5 text-center font-bold">Distance</th>
                  <th className="py-2.5 text-center font-bold">ETA</th>
                  <th className="py-2.5 text-center font-bold">ICU availability</th>
                  <th className="py-2.5 text-center font-bold">Ventilator availability</th>
                  <th className="py-2.5 text-center font-bold">Blood availability</th>
                  <th className="py-2.5 text-center font-bold">Specialist availability</th>
                  <th className="py-2.5 text-center font-bold">Status</th>
                  <th className="py-2.5 text-center font-bold">AI Match Score</th>
                  <th className="py-2.5 text-right font-bold">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {hospitals.map(h => {
                  const rec = activeRecommendations.find(r => r.hospitalId === h.id);
                  const bloodAvail = Object.values(h.bloodBank).some(v => v > 0);
                  const specAvail = h.specialists.available > 0;
                  
                  return (
                    <tr key={h.id} className="hover:bg-slate-950/50">
                      <td className="py-3 font-bold text-white">{h.name}</td>
                      <td className="py-3 text-center text-slate-350 font-semibold">{h.distanceKm} km</td>
                      <td className="py-3 text-center text-slate-200 font-semibold">{rec ? `${rec.eta} min` : `${h.baseEtaMinutes} min`}</td>
                      <td className="py-3 text-center font-bold text-slate-300">{h.icuBeds.available} beds</td>
                      <td className="py-3 text-center font-bold text-slate-300">{h.ventilators.available} units</td>
                      <td className="py-3 text-center font-bold">
                        <span className={bloodAvail ? 'text-emerald-400' : 'text-red-400'}>
                          {bloodAvail ? '✓ Available' : '❌ Unavailable'}
                        </span>
                      </td>
                      <td className="py-3 text-center font-bold">
                        <span className={specAvail ? 'text-emerald-400' : 'text-red-400'}>
                          {specAvail ? '✓ Available' : '❌ Unavailable'}
                        </span>
                      </td>
                      <td className="py-3 text-center">
                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase ${
                          h.status === 'available' ? 'bg-emerald-950/30 text-emerald-400 border border-emerald-900/30' :
                          h.status === 'limited' ? 'bg-amber-950/30 text-amber-400 border border-amber-900/30' :
                          'bg-red-950/30 text-red-400 border border-red-900/30'
                        }`}>
                          {h.status === 'available' ? 'Ready' : h.status === 'limited' ? 'Limited' : 'Full'}
                        </span>
                      </td>
                      <td className="py-3 text-center font-extrabold text-indigo-400 text-sm">
                        {rec ? `${rec.matchScore}%` : '—'}
                      </td>
                      <td className="py-3 text-right">
                        <button
                          onClick={() => setSelectedHospDetail(h)}
                          className="px-2 py-1 bg-slate-800 hover:bg-slate-700 rounded text-[10px] font-bold text-slate-300 transition cursor-pointer"
                        >
                          View Detail
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW: RECOMMENDATIONS MATCH SCREEN */}
      {currentPage === 'recommendations' && (
        <div className="bg-white rounded-xl shadow-xs border border-slate-100 p-6 space-y-6">
          <div>
            <h3 className="font-extrabold text-slate-800 text-base">AI Routing Recommendation Analyzer</h3>
            <p className="text-xs text-slate-400">Match score breakdown based on active clinical requirements</p>
          </div>

          {activeRecommendations.length > 0 ? (
            <div className="space-y-6">
              
              {/* Rank List */}
              <div className="space-y-3">
                {activeRecommendations.map((rec, index) => {
                  const h = hospitals.find(hp => hp.id === rec.hospitalId);
                  return (
                    <div 
                      key={rec.hospitalId}
                      className={`p-4 rounded-xl border flex flex-col md:flex-row md:items-center justify-between gap-4 transition ${
                        index === 0 ? 'border-2 border-indigo-650 bg-indigo-50/20' : 'border-slate-100 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center space-x-3.5">
                        <div className={`p-2.5 rounded-lg font-black text-xs ${
                          index === 0 ? 'bg-indigo-600 text-white shadow-md' : 'bg-slate-100 text-slate-650'
                        }`}>
                          Rank {index + 1}
                        </div>
                        <div>
                          <div className="font-bold text-slate-800 text-sm">{h?.name}</div>
                          <div className="text-[10px] text-slate-400 mt-0.5">
                            {rec.distance} km away • ETA {rec.eta} mins ({h?.trafficCondition} traffic)
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center space-x-6">
                        <div className="text-center">
                          <div className="text-xs text-slate-400 uppercase font-bold tracking-wider">AI Score</div>
                          <div className={`text-lg font-black ${index === 0 ? 'text-indigo-600' : 'text-slate-700'}`}>
                            {rec.matchScore}%
                          </div>
                        </div>

                        {index === 0 && ambulance.status === 'searching' && (
                          <button
                            onClick={() => acceptRecommendation(rec)}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-4 py-2 rounded-lg text-xs transition cursor-pointer"
                          >
                            Accept & Route
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

            </div>
          ) : (
            <div className="text-center py-12 text-slate-400 space-y-2 text-xs">
              <Compass className="w-8 h-8 text-slate-200 mx-auto" />
              <div>No active recommendations. Click + New Emergency to run match.</div>
            </div>
          )}

        </div>
      )}

      {/* VIEW: ACTIVE ROUTE SCREEN */}
      {currentPage === 'active_route' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 bg-white rounded-xl shadow-xs border border-slate-100 p-6 space-y-4">
            <h3 className="font-extrabold text-slate-800 text-sm uppercase">Active Routing Telemetry</h3>
            
            {ambulance.status === 'en_route' ? (
              <div className="space-y-4">
                <div className="flex justify-between items-center text-xs bg-slate-50 p-3 rounded-lg border border-slate-100">
                  <div>
                    <span className="text-slate-400">Destination:</span>
                    <div className="font-bold text-slate-800">
                      {hospitals.find(h => h.id === ambulance.destination)?.name}
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-slate-400">Live ETA:</span>
                    <div className="font-bold text-red-650 font-mono flex items-center justify-end space-x-1">
                      <Clock className="w-3.5 h-3.5 animate-pulse text-red-500" />
                      <span>{ambulance.eta} mins</span>
                    </div>
                  </div>
                </div>

                <div className="w-full bg-slate-150 h-2.5 rounded-full overflow-hidden">
                  <div 
                    className="bg-indigo-600 h-full rounded-full transition-all duration-1000 ease-out"
                    style={{ width: `${ambulance.routeProgress}%` }}
                  ></div>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-450 font-bold">Route Progress: {ambulance.routeProgress}%</span>
                  <button
                    onClick={cancelEmergency}
                    className="px-4 py-2 border border-slate-250 hover:bg-slate-50 text-slate-650 font-bold rounded-lg text-xs cursor-pointer transition"
                  >
                    Cancel Route
                  </button>
                </div>
              </div>
            ) : ambulance.status === 'arrived' ? (
              <div className="bg-emerald-50 border border-emerald-100 p-5 rounded-xl text-center space-y-3">
                <CheckCircle className="w-10 h-10 text-emerald-500 mx-auto" />
                <h4 className="font-black text-emerald-950 text-sm"># PATIENT ARRIVED</h4>
                <h5 className="font-bold text-emerald-800 text-xs"># EMERGENCY RESOURCES READY</h5>
                <p className="text-xs text-emerald-700">
                  Handover protocols have verified that all required resources (ICU bed, ventilator, and surgeons) are in position.
                </p>
                <button
                  onClick={cancelEmergency}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2 px-6 rounded-lg text-xs transition cursor-pointer"
                >
                  Clear System & Return Standby
                </button>
              </div>
            ) : (
              <div className="text-center py-12 text-slate-400 space-y-2 text-xs">
                <Navigation className="w-8 h-8 text-slate-200 mx-auto" />
                <div>Ambulance is not currently navigating. Start an emergency dispatch to see routing details.</div>
              </div>
            )}
          </div>

          <div className="lg:col-span-4">
            <MapSimulator />
          </div>
        </div>
      )}

      {/* ========================================================
          LEVEL 5: EMERGENCY HISTORY & RECENT TIMELINE LOGS
          ======================================================== */}
      {currentPage === 'history' && (
        <div className="bg-white rounded-xl shadow-xs border border-slate-100 p-6 space-y-4">
          <div>
            <h3 className="font-extrabold text-slate-800 text-sm uppercase">Incident Handover History</h3>
            <p className="text-xs text-slate-400">Registry archives of completed emergency dispatches</p>
          </div>

          <div className="space-y-3">
            {[
              { id: 'INC-2026-9812', condition: 'Multiple trauma, respiratory failure', hospital: 'CityCare Medical Center', age: 34, score: '94%', time: '12 min response', date: 'Today' },
              { id: 'INC-2026-9744', condition: 'Acute stroke code', hospital: 'Sunrise Multispeciality Hospital', age: 71, score: '88%', time: '15 min response', date: 'Yesterday' },
              { id: 'INC-2026-9659', condition: 'Cardiac STEMI arrest', hospital: 'CityCare Medical Center', age: 62, score: '91%', time: '10 min response', date: '2 days ago' }
            ].map(row => (
              <div key={row.id} className="p-4 bg-slate-50 border border-slate-100 rounded-lg flex items-center justify-between text-xs">
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
                    <CheckCircle className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-bold text-slate-800">{row.id} ➜ {row.condition}</div>
                    <div className="text-[10px] text-slate-405 font-medium mt-0.5">Admitted at: {row.hospital} • Age: {row.age}</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-bold text-slate-700">{row.time}</div>
                  <div className="text-[9px] text-slate-400 font-bold uppercase">{row.date} • Match: {row.score}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MODAL: HOSPITAL DETAIL */}
      {selectedHospDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-105 p-6 max-w-md w-full space-y-4 animate-fade-in">
            
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h4 className="font-extrabold text-slate-800 text-sm flex items-center space-x-1.5">
                <Building className="w-4.5 h-4.5 text-indigo-650" />
                <span>{selectedHospDetail.name} Status Registry</span>
              </h4>
              <button 
                onClick={() => setSelectedHospDetail(null)}
                className="text-slate-400 hover:text-slate-650 font-bold text-xs"
              >
                ✕
              </button>
            </div>

            <div className="space-y-2 text-xs text-slate-700">
              <div className="flex justify-between">
                <span className="text-slate-400">Current Occupancy:</span>
                <span className="font-bold text-slate-800">{selectedHospDetail.occupancy}%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">ICU Beds availability:</span>
                <span className="font-bold text-slate-800">
                  {selectedHospDetail.icuBeds.available} Available / {selectedHospDetail.icuBeds.total} Total
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Ventilator units availability:</span>
                <span className="font-bold text-slate-800">
                  {selectedHospDetail.ventilators.available} Available / {selectedHospDetail.ventilators.total} Total
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Trauma Desk:</span>
                <span className="font-bold text-slate-800">
                  {selectedHospDetail.traumaCare.available ? '🟢 ACTIVE' : '🔴 INACTIVE'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Specialist Shifts:</span>
                <span className="font-bold text-slate-800">
                  {selectedHospDetail.specialists.available} on shift
                </span>
              </div>
              
              <div className="border-t border-slate-100 pt-3 mt-3">
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Predicted Availability Trend</div>
                <div className="grid grid-cols-2 gap-2 bg-slate-50 p-2.5 rounded-lg border border-slate-100 text-[10px]">
                  <div>ICU (30m): <strong>{selectedHospDetail.predictions.icu30m} beds</strong></div>
                  <div>ICU (1h): <strong>{selectedHospDetail.predictions.icu1h} beds</strong></div>
                  <div>Vent (30m): <strong>{selectedHospDetail.predictions.vent30m} units</strong></div>
                  <div>Vent (1h): <strong>{selectedHospDetail.predictions.vent1h} units</strong></div>
                </div>
              </div>
            </div>

            <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
              <button
                onClick={() => setSelectedHospDetail(null)}
                className="px-4 py-2 border border-slate-200 hover:bg-slate-50 rounded-lg text-xs font-bold text-slate-600 cursor-pointer"
              >
                Close
              </button>
              {ambulance.status === 'searching' && (
                <button
                  onClick={() => {
                    const rec = activeRecommendations.find(r => r.hospitalId === selectedHospDetail.id);
                    if (rec) {
                      acceptRecommendation(rec);
                      setSelectedHospDetail(null);
                    } else {
                      alert('Recommendations must be calculated from incident intake search first.');
                    }
                  }}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-4 py-2 rounded-lg text-xs cursor-pointer transition shadow-md"
                >
                  Get Route
                </button>
              )}
            </div>

          </div>
        </div>
      )}

    </div>
  );
};
