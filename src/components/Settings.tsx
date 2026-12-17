import React, { useState } from 'react';
import { Settings as SettingsIcon, Save } from 'lucide-react';

export const Settings: React.FC = () => {
  const [telemetryRate, setTelemetryRate] = useState(2);
  const [modelType, setModelType] = useState('decision_forest');
  const [scoringPriority, setScoringPriority] = useState('balanced');

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    alert('Simulation configurations updated successfully.');
  };

  return (
    <div className="bg-white rounded-xl shadow-xs border border-slate-100 p-6 max-w-2xl">
      
      <div className="flex items-center space-x-2.5 border-b border-slate-100 pb-4 mb-5">
        <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
          <SettingsIcon className="w-5 h-5" />
        </div>
        <div>
          <h3 className="font-extrabold text-slate-800 text-sm">System Administration Settings</h3>
          <p className="text-xs text-slate-400">Configure simulated variables, AI prediction filters, and telemetry</p>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-5">
        
        {/* Telemetry settings */}
        <div className="space-y-2">
          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Simulated Telemetry Sync Rate</label>
          <select
            value={telemetryRate}
            onChange={(e) => setTelemetryRate(parseInt(e.target.value))}
            className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 focus:outline-none focus:border-indigo-500"
          >
            <option value={2}>Fast sync (Update telemetry every 2 seconds)</option>
            <option value={5}>Standard sync (Update telemetry every 5 seconds)</option>
            <option value={10}>Eco sync (Update telemetry every 10 seconds)</option>
          </select>
          <p className="text-[10px] text-slate-400 leading-normal">
            * Higher rates speed up route simulator ETA calculations for presentation demonstration speed.
          </p>
        </div>

        {/* AI Scoring Priorities */}
        <div className="space-y-2">
          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">AI Scoring Optimization Target</label>
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'balanced', label: 'Balanced Weights', desc: '55% Resources, 25% Distance, 20% Forecast' },
              { id: 'resource', label: 'ICU / Equipment Focus', desc: '75% Resources, 15% Distance, 10% Forecast' },
              { id: 'distance', label: 'ETA Transit Focus', desc: '30% Resources, 50% Distance, 20% Forecast' }
            ].map(priority => (
              <button
                key={priority.id}
                type="button"
                onClick={() => setScoringPriority(priority.id)}
                className={`p-3 rounded-lg border text-left flex flex-col justify-between transition ${
                  scoringPriority === priority.id 
                    ? 'border-indigo-500 bg-indigo-50/50 text-indigo-700 font-bold' 
                    : 'border-slate-100 hover:bg-slate-50 text-slate-500'
                }`}
              >
                <span className="text-xs leading-normal">{priority.label}</span>
                <span className="text-[9px] text-slate-400 font-semibold mt-1">{priority.desc}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Model choice */}
        <div className="space-y-2">
          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider font-extrabold text-slate-700">Predictive Modeling Engine</label>
          <div className="flex items-center space-x-4">
            <label className="flex items-center space-x-2 text-xs font-semibold text-slate-600 cursor-pointer">
              <input 
                type="radio" 
                name="model" 
                value="decision_forest" 
                checked={modelType === 'decision_forest'}
                onChange={() => setModelType('decision_forest')}
                className="text-indigo-600 focus:ring-indigo-500" 
              />
              <span>Deterministic Decision Score (Mock)</span>
            </label>
            <label className="flex items-center space-x-2 text-xs font-semibold text-slate-600 cursor-pointer">
              <input 
                type="radio" 
                name="model" 
                value="lstm" 
                checked={modelType === 'lstm'}
                onChange={() => setModelType('lstm')}
                className="text-indigo-600 focus:ring-indigo-500" 
              />
              <span>LSTM Recurrent Network (Simulated)</span>
            </label>
          </div>
        </div>

        {/* Actions */}
        <div className="pt-4 border-t border-slate-100">
          <button
            type="submit"
            className="bg-[#0f172a] hover:bg-slate-800 text-white font-bold py-2.5 px-6 rounded-lg text-xs transition cursor-pointer flex items-center space-x-2"
          >
            <Save className="w-4 h-4 text-sky-400" />
            <span>Save Configuration</span>
          </button>
        </div>

      </form>

    </div>
  );
};
