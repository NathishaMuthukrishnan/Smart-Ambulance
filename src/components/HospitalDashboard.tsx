import React, { useState, useEffect } from 'react';
import { useApp, type Hospital } from '../context/AppContext';
import { Save, ShieldCheck, Activity, Eye, Cpu, Clock, TrendingUp } from 'lucide-react';

export const HospitalDashboard: React.FC = () => {
  const { state, updateHospitalResources, acceptAndPrepareHospital } = useApp();
  const { hospitals, hospitalAlert, currentUser, ambulance, currentPage } = state;

  // Selected hospital state mapping
  const activeHospitalId = currentUser.hospitalId || 'city-hospital';
  const hospital = hospitals.find(h => h.id === activeHospitalId) || hospitals[0];

  // Local Form states (initialized with current hospital values)
  const [icuTotal, setIcuTotal] = useState(hospital.icuBeds.total);
  const [icuOccupied, setIcuOccupied] = useState(hospital.icuBeds.occupied);
  const [icuReserved, setIcuReserved] = useState(hospital.icuBeds.reserved);

  const [ventTotal, setVentTotal] = useState(hospital.ventilators.total);
  const [ventOccupied, setVentOccupied] = useState(hospital.ventilators.occupied);
  const [ventReserved, setVentReserved] = useState(hospital.ventilators.reserved);

  const [otTotal, setOtTotal] = useState(hospital.operationTheatres.total);
  const [otOccupied, setOtOccupied] = useState(hospital.operationTheatres.occupied);

  const [traumaAvailable, setTraumaAvailable] = useState(hospital.traumaCare.available);

  // Blood bank local state
  const [bloodBank, setBloodBank] = useState({ ...hospital.bloodBank });

  // Specialists local list
  const [specialists, setSpecialists] = useState([...hospital.specialists.list]);

  // View patient details modal flag
  const [showDetails, setShowDetails] = useState(false);

  // Clock state
  const [time, setTime] = useState(new Date().toLocaleTimeString());
  useEffect(() => {
    const timer = setInterval(() => setTime(new Date().toLocaleTimeString()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Sync state if active hospital changes
  useEffect(() => {
    setIcuTotal(hospital.icuBeds.total);
    setIcuOccupied(hospital.icuBeds.occupied);
    setIcuReserved(hospital.icuBeds.reserved);
    setVentTotal(hospital.ventilators.total);
    setVentOccupied(hospital.ventilators.occupied);
    setVentReserved(hospital.ventilators.reserved);
    setOtTotal(hospital.operationTheatres.total);
    setOtOccupied(hospital.operationTheatres.occupied);
    setTraumaAvailable(hospital.traumaCare.available);
    setBloodBank({ ...hospital.bloodBank });
    setSpecialists([...hospital.specialists.list]);
  }, [hospital.id]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();

    if (icuTotal < 0 || icuOccupied < 0 || icuReserved < 0 ||
        ventTotal < 0 || ventOccupied < 0 || ventReserved < 0 ||
        otTotal < 0 || otOccupied < 0) {
      alert('Resource counts cannot be negative.');
      return;
    }

    if (icuOccupied + icuReserved > icuTotal) {
      alert('Total ICU beds cannot be less than Occupied + Reserved beds.');
      return;
    }
    if (ventOccupied + ventReserved > ventTotal) {
      alert('Total ventilators cannot be less than In Use + Reserved units.');
      return;
    }
    if (otOccupied > otTotal) {
      alert('Total Operation Theatres cannot be less than Occupied rooms.');
      return;
    }

    const availableIcu = icuTotal - icuOccupied - icuReserved;
    const availableVent = ventTotal - ventOccupied - ventReserved;

    const updates: Partial<Hospital> = {
      icuBeds: {
        total: icuTotal,
        occupied: icuOccupied,
        reserved: icuReserved,
        available: Math.max(availableIcu, 0)
      },
      ventilators: {
        total: ventTotal,
        occupied: ventOccupied,
        reserved: ventReserved,
        available: Math.max(availableVent, 0)
      },
      operationTheatres: {
        total: otTotal,
        occupied: otOccupied,
        available: Math.max(otTotal - otOccupied, 0)
      },
      traumaCare: {
        available: traumaAvailable
      },
      bloodBank,
      specialists: {
        available: specialists.filter(s => s.onDuty).length,
        list: specialists
      }
    };

    updateHospitalResources(hospital.id, updates);
  };

  const handleBloodChange = (group: string, val: number) => {
    setBloodBank(prev => ({
      ...prev,
      [group]: Math.max(val, 0)
    }));
  };

  const handleSpecialistDuty = (idx: number, onDuty: boolean) => {
    const updated = [...specialists];
    updated[idx] = { ...updated[idx], onDuty };
    setSpecialists(updated);
  };

  // Check if there is an active incoming emergency patient alert for THIS hospital
  const hasIncomingAlert = 
    hospitalAlert && 
    hospitalAlert.active && 
    ambulance.destination === hospital.id;

  const totalBloodUnits = Object.values(hospital.bloodBank).reduce((sum, v) => sum + v, 0);

  // Custom SVG predictions chart (forecast dashboard)
  const renderForecastChart = () => {
    const width = 500;
    const height = 180;
    const paddingLeft = 30;
    const paddingRight = 20;
    const paddingTop = 20;
    const paddingBottom = 30;

    const chartWidth = width - paddingLeft - paddingRight;
    const chartHeight = height - paddingTop - paddingBottom;

    // Projections dataset
    const data = [
      { step: 'Current', icu: hospital.icuBeds.available, vent: hospital.ventilators.available },
      { step: '30 min', icu: hospital.predictions.icu30m, vent: hospital.predictions.vent30m },
      { step: '1 hour', icu: hospital.predictions.icu1h, vent: hospital.predictions.vent1h },
      { step: '2 hour', icu: hospital.predictions.icu2h, vent: hospital.predictions.vent2h }
    ];

    const maxVal = Math.max(hospital.icuBeds.total, hospital.ventilators.total, 10);
    const getX = (idx: number) => paddingLeft + (idx / (data.length - 1)) * chartWidth;
    const getY = (val: number) => height - paddingBottom - (val / maxVal) * chartHeight;

    const icuPath = data.map((d, i) => `${i === 0 ? 'M' : 'L'} ${getX(i)} ${getY(d.icu)}`).join(' ');
    const ventPath = data.map((d, i) => `${i === 0 ? 'M' : 'L'} ${getX(i)} ${getY(d.vent)}`).join(' ');

    return (
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto">
        {[0, maxVal / 2, maxVal].map(v => (
          <g key={v}>
            <line x1={paddingLeft} y1={getY(v)} x2={width - paddingRight} y2={getY(v)} stroke="#f1f5f9" strokeWidth="1" />
            <text x={paddingLeft - 8} y={getY(v) + 3} fill="#94a3b8" fontSize="9" textAnchor="end">{Math.round(v)}</text>
          </g>
        ))}
        {data.map((d, i) => (
          <text key={d.step} x={getX(i)} y={height - 8} fill="#94a3b8" fontSize="9" textAnchor="middle">{d.step}</text>
        ))}
        <path d={icuPath} fill="none" stroke="#3b82f6" strokeWidth="2.5" />
        <path d={ventPath} fill="none" stroke="#a78bfa" strokeWidth="2.5" strokeDasharray="3,3" />
        {data.map((d, i) => (
          <g key={i}>
            <circle cx={getX(i)} cy={getY(d.icu)} r="3" fill="#3b82f6" stroke="white" strokeWidth="1" />
            <circle cx={getX(i)} cy={getY(d.vent)} r="3" fill="#a78bfa" stroke="white" strokeWidth="1" />
          </g>
        ))}
      </svg>
    );
  };

  // Custom SVG Analytics occupancy pie chart
  const renderOccupancyChart = () => {
    return (
      <svg viewBox="0 0 200 200" className="w-36 h-36 mx-auto">
        <circle cx="100" cy="100" r="70" fill="transparent" stroke="#f1f5f9" strokeWidth="16" />
        <circle cx="100" cy="100" r="70" fill="transparent" stroke="#10b981" strokeWidth="16" 
          strokeDasharray={`${(hospital.occupancy / 100) * 439.8} 439.8`} strokeDashoffset="0" />
        <text x="100" y="96" fill="#475569" fontSize="10" fontWeight="bold" textAnchor="middle">OCCUPANCY</text>
        <text x="100" y="116" fill="#1e293b" fontSize="18" fontWeight="black" textAnchor="middle">{hospital.occupancy}%</text>
      </svg>
    );
  };

  return (
    <div className="space-y-6">
      
      {/* Hospital Title Block Header */}
      <div className="bg-white rounded-xl shadow-xs border border-slate-100 p-5 flex flex-wrap gap-4 items-center justify-between">
        <div>
          <h2 className="font-black text-slate-800 text-lg uppercase tracking-tight">{hospital.name} Administration Dashboard</h2>
          <p className="text-xs text-slate-400">Telemetry station linked to SmartAmbulance.AI routing platform</p>
        </div>
        
        <div className="flex items-center space-x-6 text-xs text-slate-500">
          <div>
            <span>Status check:</span>
            <div className="font-bold text-emerald-600 flex items-center space-x-1 mt-0.5">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-ping"></span>
              <span>🟢 OPERATIONAL</span>
            </div>
          </div>
          <div>
            <span>Sync Clock:</span>
            <div className="font-semibold text-slate-700 flex items-center space-x-1 mt-0.5">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              <span>{time}</span>
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================
          LEVEL 1: CURRENT EMERGENCY / CRITICAL ALERT
          ======================================================== */}
      {hasIncomingAlert ? (
        <div className="bg-red-50 border-2 border-red-500 rounded-xl p-5 shadow-xs relative overflow-hidden animate-pulse-red">
          <div className="absolute top-0 right-0 bg-red-650 text-white font-extrabold px-3 py-1 text-[9px] uppercase tracking-wider rounded-bl-lg">
            🚨 INCOMING EMERGENCIES
          </div>
          
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mt-2">
            <div className="space-y-1">
              <h4 className="font-black text-red-950 text-base">CRITICAL PATIENT INCOMING</h4>
              <div className="text-xs text-slate-800 leading-tight">
                <div>Ambulance: <strong>{hospitalAlert.ambulanceId}</strong> (Severity: <span className="text-red-650 font-bold">{hospitalAlert.severity?.toUpperCase()}</span>)</div>
                <div className="mt-0.5">ETA: <strong>{ambulance.status === 'arrived' ? 'Arrived' : `${ambulance.eta} minutes`}</strong></div>
              </div>
              
              {/* Requirements checklists */}
              <div className="flex flex-wrap gap-1 mt-2.5">
                {hospitalAlert.requirements.icu && <span className="bg-red-100 text-red-900 border border-red-200 px-2 py-0.5 rounded text-[10px] font-bold">✓ ICU</span>}
                {hospitalAlert.requirements.ventilator && <span className="bg-red-100 text-red-900 border border-red-200 px-2 py-0.5 rounded text-[10px] font-bold">✓ Ventilator</span>}
                {hospitalAlert.requirements.ot && <span className="bg-red-100 text-red-900 border border-red-200 px-2 py-0.5 rounded text-[10px] font-bold">✓ Blood</span>}
                {hospitalAlert.requirements.specialist && hospitalAlert.requirements.specialist !== 'None' && (
                  <span className="bg-red-100 text-red-900 border border-red-200 px-2 py-0.5 rounded text-[10px] font-bold">✓ Emergency Specialist</span>
                )}
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={() => setShowDetails(!showDetails)}
                className="bg-white hover:bg-slate-50 text-slate-700 font-bold px-3 py-2 rounded-lg text-xs border border-slate-200 transition cursor-pointer flex items-center space-x-1"
              >
                <Eye className="w-4 h-4 text-slate-500" />
                <span>VIEW DETAILS</span>
              </button>
              
              {hospitalAlert.confirmed ? (
                <div className="bg-emerald-500 text-white font-extrabold px-5 py-2.5 rounded-lg text-xs shadow-md">
                  ✓ PATIENT ACCEPTED
                </div>
              ) : (
                <button
                  type="button"
                  onClick={acceptAndPrepareHospital}
                  className="bg-red-650 hover:bg-red-750 text-white font-extrabold px-5 py-2.5 rounded-lg text-xs shadow-md transition cursor-pointer"
                >
                  ACCEPT & PREPARE
                </button>
              )}
            </div>
          </div>

          {/* Reserved Checklist */}
          {hospitalAlert.confirmed && (
            <div className="mt-4 p-4 bg-emerald-950 text-white rounded-lg text-[11px] space-y-2 border border-emerald-800">
              <div className="font-extrabold uppercase text-[10px] tracking-wider text-emerald-450">PATIENT ACCEPTED</div>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-2 text-center">
                <div className="bg-emerald-900/60 p-2 rounded">ICU: <strong>✓ Reserved</strong></div>
                <div className="bg-emerald-900/60 p-2 rounded">Ventilator: <strong>✓ Reserved</strong></div>
                <div className="bg-emerald-900/60 p-2 rounded">Blood: <strong>✓ Reserved</strong></div>
                <div className="bg-emerald-900/60 p-2 rounded">Specialist: <strong>✓ Notified</strong></div>
                <div className="bg-emerald-900/60 p-2 rounded">Operation Theatre: <strong>Ready</strong></div>
              </div>
            </div>
          )}

          {showDetails && (
            <div className="mt-4 p-4 bg-white border border-red-150 rounded-lg text-xs text-slate-800 space-y-2">
              <div className="font-bold text-slate-700 uppercase tracking-wider text-[10px]">Patient intake details</div>
              <div><strong>Age:</strong> {ambulance.patient?.age} years</div>
              <div><strong>Symptoms description:</strong> {ambulance.patient?.condition}</div>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-emerald-50 border-l-4 border-emerald-500 text-emerald-900 p-4 rounded-r-xl text-xs font-semibold flex items-center space-x-2">
          <span>🟢 SYSTEM STATE READY: Standing by for incoming smart dispatches. Telemetry linked.</span>
        </div>
      )}

      {/* ========================================================
          LEVEL 2: IMPORTANT KPIs CARDS
          ======================================================== */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-xs flex flex-col justify-between">
          <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">ICU available</span>
          <div className="text-sm font-black text-slate-850 mt-1">
            {hospital.icuBeds.available} / {hospital.icuBeds.total} Free
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-xs flex flex-col justify-between">
          <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">Ventilators available</span>
          <div className="text-sm font-black text-slate-850 mt-1">
            {hospital.ventilators.available} / {hospital.ventilators.total} Free
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-xs flex flex-col justify-between">
          <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">Blood units</span>
          <div className="text-sm font-black text-slate-850 mt-1">
            {totalBloodUnits} Units
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-xs flex flex-col justify-between">
          <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">Specialists on duty</span>
          <div className="text-sm font-black text-slate-850 mt-1">
            {hospital.specialists.available} Doctors
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-xs flex flex-col justify-between">
          <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">Operation theatres available</span>
          <div className="text-sm font-black text-slate-850 mt-1">
            {hospital.operationTheatres.available} / {hospital.operationTheatres.total} Free
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-xs flex flex-col justify-between">
          <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">Incoming emergencies</span>
          <div className="text-sm font-black text-red-600 mt-1">
            {hasIncomingAlert ? '1 Incoming' : '0 Active'}
          </div>
        </div>
      </div>

      {/* ========================================================
          LEVEL 3: MAIN ACTION / WORKFLOW SWITCH
          ======================================================== */}
      {currentPage === 'dashboard' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          <div className="lg:col-span-8 bg-white rounded-xl shadow-xs border border-slate-100 p-6 space-y-6">
            <h3 className="font-extrabold text-slate-800 text-xs uppercase tracking-wider border-b border-slate-100 pb-3">LIVE RESOURCE MANAGEMENT</h3>

            <form onSubmit={handleSave} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                
                {/* ICU Beds */}
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-3">
                  <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">ICU</div>
                  <div className="space-y-2.5">
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-slate-400">Total:</span>
                      <input 
                        type="number" 
                        value={icuTotal} 
                        onChange={(e) => setIcuTotal(parseInt(e.target.value) || 0)}
                        className="w-16 p-1 border border-slate-250 bg-white rounded text-center font-bold text-slate-750" 
                      />
                    </div>
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-slate-400">Occupied:</span>
                      <input 
                        type="number" 
                        value={icuOccupied} 
                        onChange={(e) => setIcuOccupied(parseInt(e.target.value) || 0)}
                        className="w-16 p-1 border border-slate-250 bg-white rounded text-center font-bold text-slate-755" 
                      />
                    </div>
                    <div className="flex justify-between items-center text-xs text-slate-400">
                      <span>Reserved:</span>
                      <span className="font-bold pr-5">{icuReserved}</span>
                    </div>
                    <div className="flex justify-between text-xs border-t border-slate-200 pt-2 font-bold">
                      <span className="text-slate-500">Available:</span>
                      <span className="text-emerald-650">{Math.max(icuTotal - icuOccupied - icuReserved, 0)} Beds</span>
                    </div>
                  </div>
                </div>

                {/* Ventilators */}
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-3">
                  <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Ventilators</div>
                  <div className="space-y-2.5">
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-slate-400">Total:</span>
                      <input 
                        type="number" 
                        value={ventTotal} 
                        onChange={(e) => setVentTotal(parseInt(e.target.value) || 0)}
                        className="w-16 p-1 border border-slate-250 bg-white rounded text-center font-bold text-slate-750" 
                      />
                    </div>
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-slate-400">In Use:</span>
                      <input 
                        type="number" 
                        value={ventOccupied} 
                        onChange={(e) => setVentOccupied(parseInt(e.target.value) || 0)}
                        className="w-16 p-1 border border-slate-250 bg-white rounded text-center font-bold text-slate-755" 
                      />
                    </div>
                    <div className="flex justify-between items-center text-xs text-slate-400">
                      <span>Reserved:</span>
                      <span className="font-bold pr-5">{ventReserved}</span>
                    </div>
                    <div className="flex justify-between text-xs border-t border-slate-200 pt-2 font-bold">
                      <span className="text-slate-500">Available:</span>
                      <span className="text-emerald-655">{Math.max(ventTotal - ventOccupied - ventReserved, 0)} Units</span>
                    </div>
                  </div>
                </div>

                {/* Surgery & Trauma */}
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-3">
                  <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Surgery & Trauma Care</div>
                  <div className="space-y-2.5">
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-slate-400">Total OT Rooms:</span>
                      <input 
                        type="number" 
                        value={otTotal} 
                        onChange={(e) => setOtTotal(parseInt(e.target.value) || 0)}
                        className="w-16 p-1 border border-slate-250 bg-white rounded text-center font-bold text-slate-750" 
                      />
                    </div>
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-slate-400">Occupied:</span>
                      <input 
                        type="number" 
                        value={otOccupied} 
                        onChange={(e) => setOtOccupied(parseInt(e.target.value) || 0)}
                        className="w-16 p-1 border border-slate-250 bg-white rounded text-center font-bold text-slate-755" 
                      />
                    </div>
                    <div className="flex justify-between items-center text-xs border-t border-slate-200 pt-2">
                      <span className="text-slate-450 font-bold">Trauma Care:</span>
                      <button
                        type="button"
                        onClick={() => setTraumaAvailable(!traumaAvailable)}
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          traumaAvailable ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
                        }`}
                      >
                        {traumaAvailable ? 'Available' : 'Unavailable'}
                      </button>
                    </div>
                    <div className="flex justify-between text-xs font-bold pt-1">
                      <span className="text-slate-500">Available OTs:</span>
                      <span className="text-emerald-600">{Math.max(otTotal - otOccupied, 0)} Rooms</span>
                    </div>
                  </div>
                </div>

              </div>

              {/* Blood Bank edit */}
              <div className="space-y-3">
                <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Blood Bank inventory units</div>
                <div className="grid grid-cols-4 md:grid-cols-8 gap-3">
                  {Object.entries(bloodBank).map(([group, val]) => (
                    <div key={group} className="bg-slate-50 p-2 rounded-lg border border-slate-100 flex flex-col items-center">
                      <span className="text-xs font-extrabold text-red-650 mb-1">{group}</span>
                      <input 
                        type="number" 
                        value={val} 
                        onChange={(e) => handleBloodChange(group, parseInt(e.target.value) || 0)}
                        className="w-12 p-0.5 border border-slate-200 bg-white rounded text-center text-xs font-bold text-slate-700" 
                      />
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                className="w-full bg-[#0f172a] hover:bg-slate-800 text-white font-bold py-3 rounded-lg text-xs transition cursor-pointer flex items-center justify-center space-x-2"
              >
                <Save className="w-4 h-4 text-sky-400" />
                <span>SAVE RESOURCE UPDATE</span>
              </button>
            </form>
          </div>

          {/* Right Column: Specialists list */}
          <div className="lg:col-span-4 bg-white rounded-xl shadow-xs border border-slate-100 p-6 space-y-4">
            <h3 className="font-extrabold text-slate-800 text-xs uppercase tracking-wider border-b border-slate-100 pb-3">Specialist shift Roster</h3>
            <div className="space-y-3">
              {specialists.map((spec, idx) => (
                <div key={spec.name} className="p-3 bg-slate-50 border border-slate-100 rounded-lg flex items-center justify-between text-xs">
                  <div>
                    <div className="font-bold text-slate-700">{spec.name}</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">{spec.specialty}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSpecialistDuty(idx, !spec.onDuty)}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      spec.onDuty ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-500'
                    }`}
                  >
                    {spec.onDuty ? 'ACTIVE' : 'OFF DUTY'}
                  </button>
                </div>
              ))}
            </div>
          </div>

        </div>
      )}

      {/* ========================================================
          LEVEL 4: SUPPORTING CHARTS & AI FORECAST
          ======================================================== */}
      {(currentPage === 'dashboard' || currentPage === 'forecast') && (
        <div className="bg-white rounded-xl border border-slate-100 shadow-xs p-6 space-y-6">
          <div className="flex items-center space-x-2 border-b border-slate-100 pb-3">
            <TrendingUp className="w-5 h-5 text-indigo-650" />
            <h3 className="font-extrabold text-slate-850 text-sm uppercase">AI FORECAST — PROTOTYPE SIMULATION</h3>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
            
            {/* Chart */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
              <div className="text-xs font-bold text-slate-450 uppercase mb-3 text-center">Equipment Capacity Outlook (2 Hours)</div>
              {renderForecastChart()}
            </div>

            {/* Matrix table */}
            <div className="space-y-4">
              <div className="bg-indigo-50/50 p-4 rounded-xl border border-indigo-100 text-xs space-y-3">
                <div className="font-extrabold text-indigo-950 uppercase tracking-wider text-[9px]">ICU bed availability predictions</div>
                <div className="grid grid-cols-4 gap-2 text-center text-[10px]">
                  <div className="bg-white p-2 rounded shadow-xs">Current: <br/><strong>{hospital.icuBeds.available}</strong></div>
                  <div className="bg-white p-2 rounded shadow-xs">30 min: <br/><strong>{hospital.predictions.icu30m} predicted</strong></div>
                  <div className="bg-white p-2 rounded shadow-xs">1 hour: <br/><strong>{hospital.predictions.icu1h} predicted</strong></div>
                  <div className="bg-white p-2 rounded shadow-xs">2 hours: <br/><strong>{hospital.predictions.icu2h} predicted</strong></div>
                </div>
              </div>

              <div className="bg-purple-50/50 p-4 rounded-xl border border-purple-100 text-xs space-y-3">
                <div className="font-extrabold text-purple-950 uppercase tracking-wider text-[9px]">Ventilator availability predictions</div>
                <div className="grid grid-cols-4 gap-2 text-center text-[10px]">
                  <div className="bg-white p-2 rounded shadow-xs">Current: <br/><strong>{hospital.ventilators.available}</strong></div>
                  <div className="bg-white p-2 rounded shadow-xs">30 min: <br/><strong>{hospital.predictions.vent30m} predicted</strong></div>
                  <div className="bg-white p-2 rounded shadow-xs">1 hour: <br/><strong>{hospital.predictions.vent1h} predicted</strong></div>
                  <div className="bg-white p-2 rounded shadow-xs">2 hours: <br/><strong>{hospital.predictions.vent2h} predicted</strong></div>
                </div>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* VIEW: RESOURCES */}
      {currentPage === 'resources' && (
        <div className="bg-white rounded-xl border border-slate-100 shadow-xs p-6 max-w-4xl space-y-6">
          <h3 className="font-extrabold text-slate-800 text-base border-b border-slate-150 pb-3">Detailed Resource Logs</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* ICU Beds */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-3">
              <div className="text-xs font-bold text-indigo-650 uppercase tracking-wider flex items-center space-x-1">
                <Activity className="w-4.5 h-4.5" />
                <span>ICU Beds Telemetry</span>
              </div>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between"><span>Total capacity:</span><span className="font-bold">{hospital.icuBeds.total}</span></div>
                <div className="flex justify-between text-slate-550"><span>Occupied count:</span><span className="font-bold">{hospital.icuBeds.occupied}</span></div>
                <div className="flex justify-between text-slate-550"><span>Reserved count:</span><span className="font-bold text-red-500">{hospital.icuBeds.reserved}</span></div>
                <div className="flex justify-between border-t border-slate-200 pt-2 font-bold text-slate-700">
                  <span>Available count:</span>
                  <span className="text-emerald-600">{hospital.icuBeds.available}</span>
                </div>
              </div>
            </div>

            {/* Ventilators */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-3">
              <div className="text-xs font-bold text-indigo-650 uppercase tracking-wider flex items-center space-x-1">
                <Cpu className="w-4.5 h-4.5" />
                <span>Ventilators Telemetry</span>
              </div>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between"><span>Total units:</span><span className="font-bold">{hospital.ventilators.total}</span></div>
                <div className="flex justify-between text-slate-555"><span>Units in use:</span><span className="font-bold">{hospital.ventilators.occupied}</span></div>
                <div className="flex justify-between text-slate-555"><span>Units reserved:</span><span className="font-bold text-red-500">{hospital.ventilators.reserved}</span></div>
                <div className="flex justify-between border-t border-slate-200 pt-2 font-bold text-slate-700">
                  <span>Available units:</span>
                  <span className="text-emerald-600">{hospital.ventilators.available}</span>
                </div>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* VIEW: INCOMING EMERGENCIES */}
      {currentPage === 'incoming_emergencies' && (
        <div className="bg-white rounded-xl border border-slate-100 shadow-xs p-6 space-y-4">
          <h3 className="font-extrabold text-slate-800 text-base">🚨 Incoming Ambulance Dispatches</h3>
          
          {hasIncomingAlert ? (
            <div className="bg-red-50 border border-red-205 p-5 rounded-xl space-y-4">
              <div className="flex items-center justify-between">
                <div className="font-bold text-red-950">Ambulance Unit {hospitalAlert.ambulanceId}</div>
                <span className="text-xs px-2 py-0.5 bg-red-650 text-white rounded font-bold uppercase">Critical</span>
              </div>
              <div className="text-xs text-slate-750">
                <div><strong>Patient condition notes:</strong> {ambulance.patient?.condition}</div>
                <div className="mt-2 grid grid-cols-2 gap-2 text-[11px] bg-white/70 p-2.5 rounded border border-red-100">
                  <div><strong>ETA:</strong> {ambulance.status === 'arrived' ? 'Arrived' : `${ambulance.eta} minutes`}</div>
                  <div><strong>Match score rating:</strong> {state.selectedRecommendation?.matchScore}%</div>
                </div>
              </div>
              
              {!hospitalAlert.confirmed ? (
                <button
                  onClick={acceptAndPrepareHospital}
                  className="bg-red-650 hover:bg-red-700 text-white font-bold py-2 px-5 rounded-lg text-xs cursor-pointer shadow-md transition"
                >
                  Accept incoming dispatch & reserve resources
                </button>
              ) : (
                <div className="bg-emerald-500 text-white font-extrabold px-5 py-2 rounded-lg text-xs shadow-md max-w-xs text-center">
                  ✓ PATIENT ACCEPTED
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-12 text-slate-450 space-y-2 text-xs">
              <ShieldCheck className="w-8 h-8 text-slate-200 mx-auto" />
              <div>No incoming dispatches currently routed here.</div>
            </div>
          )}
        </div>
      )}

      {/* VIEW: ANALYTICS */}
      {currentPage === 'analytics' && (
        <div className="bg-white rounded-xl border border-slate-100 shadow-xs p-6 space-y-6">
          <h3 className="font-extrabold text-slate-800 text-base">Facility performance analytics</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
            
            {/* Occupancy Donut */}
            <div className="bg-slate-50 p-5 rounded-xl border border-slate-100 text-center">
              <div className="text-xs font-bold text-slate-455 uppercase mb-4">Live occupancy shares</div>
              {renderOccupancyChart()}
            </div>

            {/* Custom SVG usage columns chart */}
            <div className="space-y-4">
              <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Resource Utilization metrics</div>
              
              <div className="space-y-2 text-xs">
                <div>
                  <div className="flex justify-between mb-1 text-[11px]">
                    <span className="font-semibold text-slate-650">ICU Bed Occupancy Rate</span>
                    <span className="font-bold text-slate-750">{Math.round((hospital.icuBeds.occupied / hospital.icuBeds.total) * 100)}%</span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div className="bg-emerald-500 h-full rounded-full" style={{ width: `${(hospital.icuBeds.occupied / hospital.icuBeds.total) * 100}%` }}></div>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between mb-1 text-[11px]">
                    <span className="font-semibold text-slate-650">Ventilators In Use Rate</span>
                    <span className="font-bold text-slate-750">{Math.round((hospital.ventilators.occupied / hospital.ventilators.total) * 100)}%</span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div className="bg-purple-500 h-full rounded-full" style={{ width: `${(hospital.ventilators.occupied / hospital.ventilators.total) * 100}%` }}></div>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between mb-1 text-[11px]">
                    <span className="font-semibold text-slate-650">Operation Theatres Utilization</span>
                    <span className="font-bold text-slate-750">{Math.round((hospital.operationTheatres.occupied / hospital.operationTheatres.total) * 100)}%</span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div className="bg-blue-500 h-full rounded-full" style={{ width: `${(hospital.operationTheatres.occupied / hospital.operationTheatres.total) * 100}%` }}></div>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};
