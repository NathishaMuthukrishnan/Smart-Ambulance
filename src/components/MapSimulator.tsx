import React from 'react';
import { useApp } from '../context/AppContext';
import { Compass, TrafficCone } from 'lucide-react';

const HOSPITAL_COORDS: { [key: string]: { x: number; y: number; color: string } } = {
  'city-hospital': { x: 450, y: 120, color: '#3b82f6' }, // Blue
  'metro-care': { x: 180, y: 280, color: '#10b981' }, // Green
  'sunrise-hospital': { x: 550, y: 320, color: '#ec4899' }, // Pink
  'lifeline-health': { x: 320, y: 220, color: '#f59e0b' } // Amber
};

const AMBULANCE_START = { x: 120, y: 120 };

export const MapSimulator: React.FC = () => {
  const { state, cancelEmergency } = useApp();
  const { ambulance, selectedRecommendation, hospitals } = state;

  const activeDest = ambulance.destination;
  const isEnRoute = ambulance.status === 'en_route' || ambulance.status === 'arrived';
  const progress = ambulance.routeProgress / 100;

  // Ambulance coordinates: start point vs en route animation
  const destCoords = activeDest ? HOSPITAL_COORDS[activeDest] : null;
  const startCoords = AMBULANCE_START;

  let ambX = startCoords.x;
  let ambY = startCoords.y;

  if (isEnRoute && destCoords) {
    ambX = startCoords.x + (destCoords.x - startCoords.x) * progress;
    ambY = startCoords.y + (destCoords.y - startCoords.y) * progress;
  }

  // Draw roads/grids as visual backdrop
  const gridLines = [];
  for (let i = 40; i < 600; i += 40) {
    gridLines.push(<line key={`h-${i}`} x1="0" y1={i} x2="600" y2={i} stroke="#e2e8f0" strokeWidth="0.5" strokeDasharray="2,4" />);
    gridLines.push(<line key={`v-${i}`} x1={i} y1="0" x2={i} y2="400" stroke="#e2e8f0" strokeWidth="0.5" strokeDasharray="2,4" />);
  }

  return (
    <div className="bg-white rounded-xl shadow-xs border border-slate-100 p-5 flex flex-col h-full">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-2">
          <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
            <Compass className="w-5 h-5 animate-spin-slow" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-800 text-sm">GPS Dispatch & Route Tracker</h3>
            <p className="text-xs text-slate-400">Live coordinates & street routing network</p>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${
            ambulance.status === 'idle' ? 'bg-slate-100 text-slate-600' :
            ambulance.status === 'searching' ? 'bg-indigo-100 text-indigo-700' :
            ambulance.status === 'en_route' ? 'bg-amber-100 text-amber-700 animate-pulse-blue' :
            'bg-emerald-100 text-emerald-700'
          }`}>
            {ambulance.status.toUpperCase().replace('_', ' ')}
          </span>
          {ambulance.status === 'en_route' && (
            <span className="text-xs font-mono font-bold text-blue-600">{ambulance.routeProgress}%</span>
          )}
        </div>
      </div>

      {/* SVG Map Container */}
      <div className="relative bg-slate-50 border border-slate-100 rounded-lg overflow-hidden flex-1 min-h-[300px]">
        {/* Abstract Map Streets and Backings */}
        <svg viewBox="0 0 600 400" className="w-full h-full select-none" xmlns="http://www.w3.org/2000/svg">
          {/* Background Grid */}
          {gridLines}
          
          {/* Simulated Highway / Major Roads */}
          <path d="M 50,120 L 550,120" stroke="#cbd5e1" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M 120,50 L 120,350" stroke="#cbd5e1" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M 120,280 L 550,280" stroke="#cbd5e1" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M 320,120 L 320,350" stroke="#cbd5e1" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M 450,50 L 450,320" stroke="#cbd5e1" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          
          {/* Inner Road Lanes Lines */}
          <path d="M 50,120 L 550,120" stroke="#ffffff" strokeWidth="1.5" strokeDasharray="5,5" strokeLinecap="round" fill="none" />
          <path d="M 120,50 L 120,350" stroke="#ffffff" strokeWidth="1.5" strokeDasharray="5,5" strokeLinecap="round" fill="none" />
          <path d="M 120,280 L 550,280" stroke="#ffffff" strokeWidth="1.5" strokeDasharray="5,5" strokeLinecap="round" fill="none" />
          <path d="M 320,120 L 320,350" stroke="#ffffff" strokeWidth="1.5" strokeDasharray="5,5" strokeLinecap="round" fill="none" />
          
          {/* Route path underlay (glowing line if en route) */}
          {isEnRoute && destCoords && (
            <>
              {/* Entire route line */}
              <line 
                x1={startCoords.x} 
                y1={startCoords.y} 
                x2={destCoords.x} 
                y2={destCoords.y} 
                stroke="#60a5fa" 
                strokeWidth="6" 
                strokeLinecap="round"
                opacity="0.4"
              />
              <line 
                x1={startCoords.x} 
                y1={startCoords.y} 
                x2={destCoords.x} 
                y2={destCoords.y} 
                stroke="#2563eb" 
                strokeWidth="3" 
                strokeLinecap="round"
                strokeDasharray="6,4"
              />
              {/* Traveled route line */}
              <line 
                x1={startCoords.x} 
                y1={startCoords.y} 
                x2={ambX} 
                y2={ambY} 
                stroke="#10b981" 
                strokeWidth="3" 
                strokeLinecap="round"
              />
            </>
          )}

          {/* Render Hospital Landmarks */}
          {hospitals.map(h => {
            const coords = HOSPITAL_COORDS[h.id];
            if (!coords) return null;
            const isTarget = activeDest === h.id;
            return (
              <g key={h.id} className="cursor-pointer">
                {isTarget && (
                  <circle cx={coords.x} cy={coords.y} r="25" fill="#f87171" opacity="0.15" className="animate-pulse" />
                )}
                <circle cx={coords.x} cy={coords.y} r="14" fill={coords.color} className="shadow-md transition-all duration-300 hover:r-16" />
                <path d={`M ${coords.x - 5} ${coords.y} L ${coords.x + 5} ${coords.y} M ${coords.x} ${coords.y - 5} L ${coords.x} ${coords.y + 5}`} stroke="white" strokeWidth="2.5" strokeLinecap="round" />
                
                {/* Labels */}
                <rect x={coords.x - 45} y={coords.y - 34} width="90" height="16" rx="3" fill="#0f172a" opacity="0.8" />
                <text x={coords.x} y={coords.y - 23} fill="white" fontSize="8" fontWeight="bold" textAnchor="middle">
                  {h.name.split(' ')[0]}
                </text>
                
                {/* Capacity badge */}
                <circle cx={coords.x + 10} cy={coords.y - 10} r="6" fill={
                  h.status === 'available' ? '#10b981' : h.status === 'limited' ? '#f59e0b' : '#ef4444'
                } stroke="white" strokeWidth="1" />
              </g>
            );
          })}

          {/* Ambulance Marker */}
          <g>
            {ambulance.status === 'en_route' && (
              <circle cx={ambX} cy={ambY} r="18" fill="#ef4444" opacity="0.2" className="animate-ping" />
            )}
            <circle cx={ambX} cy={ambY} r="10" fill="#ef4444" stroke="white" strokeWidth="2" className="shadow-lg" />
            
            {/* Tiny Ambulance Cross */}
            <path d={`M ${ambX - 3} ${ambY} L ${ambX + 3} ${ambY} M ${ambX} ${ambY - 3} L ${ambX} ${ambY + 3}`} stroke="white" strokeWidth="1.5" strokeLinecap="round" />
            
            {/* Label */}
            <rect x={ambX - 30} y={ambY + 14} width="60" height="15" rx="3" fill="#ef4444" />
            <text x={ambX} y={ambY + 24} fill="white" fontSize="8" fontWeight="bold" textAnchor="middle">
              AMB-{ambulance.id.slice(-4)}
            </text>
          </g>

          {/* Sector label overlay */}
          <text x="30" y="30" fill="#94a3b8" fontSize="10" fontFamily="monospace">GRID SECTOR 4B</text>
        </svg>

        {/* Traffic Indicator Legend Overlay */}
        <div className="absolute bottom-2 left-2 bg-white/90 backdrop-blur-xs border border-slate-100 p-2 rounded-md text-[10px] space-y-1">
          <div className="font-semibold text-slate-700 mb-0.5">Live Traffic Density</div>
          <div className="flex items-center space-x-1">
            <span className="w-2.5 h-1.5 bg-emerald-500 rounded-sm"></span>
            <span>Light (1.0x ETA)</span>
          </div>
          <div className="flex items-center space-x-1">
            <span className="w-2.5 h-1.5 bg-amber-500 rounded-sm"></span>
            <span>Moderate (1.25x ETA)</span>
          </div>
          <div className="flex items-center space-x-1">
            <span className="w-2.5 h-1.5 bg-red-500 rounded-sm"></span>
            <span>Heavy (1.6x ETA)</span>
          </div>
        </div>
      </div>

      {/* Control Info Strip */}
      {isEnRoute && selectedRecommendation && (
        <div className="mt-4 p-3 bg-slate-50 rounded-lg border border-slate-100 grid grid-cols-2 md:grid-cols-4 gap-3 text-center">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-slate-400 font-medium">Destination</div>
            <div className="text-xs font-bold text-slate-700 truncate">
              {hospitals.find(h => h.id === activeDest)?.name || 'N/A'}
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-slate-400 font-medium">Distance</div>
            <div className="text-xs font-bold text-slate-700">{selectedRecommendation.distance} km</div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-slate-400 font-medium">Live ETA</div>
            <div className="text-xs font-bold text-slate-700 flex items-center justify-center space-x-1">
              <span className="text-red-500 font-mono animate-pulse">{ambulance.eta}</span>
              <span>mins</span>
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-slate-400 font-medium">Traffic</div>
            <div className="text-xs font-semibold text-slate-700 flex items-center justify-center space-x-1">
              <TrafficCone className={`w-3.5 h-3.5 ${
                selectedRecommendation.trafficScore === 100 ? 'text-emerald-500' :
                selectedRecommendation.trafficScore === 85 ? 'text-amber-500' :
                'text-red-500'
              }`} />
              <span>
                {selectedRecommendation.trafficScore === 100 ? 'Light' :
                 selectedRecommendation.trafficScore === 85 ? 'Moderate' : 'Heavy'}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Actions */}
      {ambulance.status === 'en_route' && state.currentUser.role === 'operator' && (
        <div className="mt-4 flex space-x-2">
          <button 
            onClick={cancelEmergency} 
            className="flex-1 px-3 py-2 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-lg text-xs font-semibold transition"
          >
            Abort Dispatch
          </button>
        </div>
      )}
    </div>
  );
};
