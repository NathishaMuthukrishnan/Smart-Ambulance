import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Play, Activity } from 'lucide-react';

export const DemoPanel: React.FC = () => {
  const { runFullDemoSimulation, isSimulating, simStep, state } = useApp();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="fixed bottom-6 right-6 z-50">
      
      {/* Trigger Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center space-x-2 px-4 py-3 rounded-full text-xs font-bold text-white shadow-xl transition-all duration-300 transform hover:scale-105 cursor-pointer ${
          isSimulating 
            ? 'bg-amber-600 animate-pulse' 
            : 'bg-[#0f172a] hover:bg-slate-800'
        }`}
      >
        <Activity className={`w-4 h-4 ${isSimulating ? 'animate-spin' : 'text-red-500'}`} />
        <span>{isSimulating ? 'Simulation Active...' : 'DEMO MODE'}</span>
      </button>

      {/* Simulator Drawer Panel */}
      {isOpen && (
        <div className="absolute bottom-16 right-0 w-[350px] bg-slate-900 text-slate-100 p-5 rounded-2xl border border-slate-800 shadow-2xl space-y-4">
          
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <h4 className="font-extrabold text-sm text-white">System Demo Simulator</h4>
              <p className="text-[10px] text-slate-400">One-click end-to-end presentation macro</p>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="text-slate-500 hover:text-white text-xs"
            >
              ✕
            </button>
          </div>

          <div className="space-y-3">
            <p className="text-[11px] text-slate-300 leading-relaxed">
              Run the full emergency dispatch scenario. The system will automatically register a critical trauma, execute the AI matching, select the best hospital (City Emergency), route the ambulance, alert the facility, and complete handover.
            </p>

            {/* Run Button */}
            {!isSimulating ? (
              <button
                onClick={runFullDemoSimulation}
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 rounded-lg text-xs transition cursor-pointer flex items-center justify-center space-x-2 shadow-lg shadow-indigo-900/30"
              >
                <Play className="w-4 h-4 fill-white" />
                <span>RUN EMERGENCY SIMULATION</span>
              </button>
            ) : (
              <div className="space-y-3 p-4 bg-slate-950 border border-slate-800 rounded-lg">
                <div className="flex items-center space-x-2 text-xs font-bold text-amber-500">
                  <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping"></span>
                  <span>Executing Step Macro:</span>
                </div>
                <div className="text-[11px] text-slate-200 font-semibold bg-slate-900 p-2.5 rounded border border-slate-800 break-words leading-normal min-h-[44px]">
                  {simStep}
                </div>
              </div>
            )}
          </div>

          {/* Quick Info Summary */}
          <div className="border-t border-slate-800 pt-3 space-y-2 text-[10px] text-slate-400">
            <div className="font-bold uppercase tracking-wider text-slate-500">Current Dashboard Roles</div>
            <div className="flex justify-between">
              <span>Active view:</span>
              <span className="font-bold text-sky-400">
                {state.currentUser.role ? `${state.currentUser.role.toUpperCase()}` : 'Landing Portal'}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Ambulance Status:</span>
              <span className="font-bold text-indigo-400">{state.ambulance.status.toUpperCase()}</span>
            </div>
            <div className="flex justify-between">
              <span>Hospital Confirmation:</span>
              <span className="font-bold text-emerald-400">
                {state.hospitalAlert?.confirmed ? 'Confirmed (Reserved)' : 'Standby / Alert sent'}
              </span>
            </div>
          </div>

        </div>
      )}

    </div>
  );
};
