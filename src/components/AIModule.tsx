import React from 'react';
import { useApp } from '../context/AppContext';
import { HospitalLoadChart, ResourceForecastChart } from './AICharts';
import { BrainCircuit, TrendingUp, Sparkles } from 'lucide-react';

export const AIModule: React.FC = () => {
  const { state } = useApp();
  const { hospitals } = state;

  return (
    <div className="space-y-6">
      
      {/* 1. Header Banner */}
      <div className="bg-indigo-900 text-white rounded-xl p-6 shadow-md relative overflow-hidden">
        {/* Abstract background graphics */}
        <div className="absolute top-[-50px] right-[-50px] w-48 h-48 bg-indigo-700/50 rounded-full blur-xl"></div>
        <div className="relative z-10 flex items-center space-x-4">
          <div className="p-3 bg-white/10 rounded-xl">
            <BrainCircuit className="w-8 h-8 text-sky-300" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="bg-sky-400/20 text-sky-300 text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider">
                Support Engine
              </span>
              <Sparkles className="w-3.5 h-3.5 text-yellow-300 animate-pulse" />
            </div>
            <h2 className="text-xl font-black mt-1">Smart Routing Prediction Engine</h2>
            <p className="text-xs text-indigo-200">Continuous deep-learning simulator for hospital resource utilization</p>
          </div>
        </div>
      </div>

      {/* 2. Scoring Parameter Explainer Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        
        <div className="bg-white p-5 rounded-xl border border-slate-100 shadow-xs space-y-2">
          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Parameter 1 (Weight: 55%)</div>
          <h4 className="font-extrabold text-slate-800 text-sm">Resource Compatibility Match</h4>
          <p className="text-xs text-slate-500 leading-relaxed">
            Checks patient profiles against active ICU bed counts, ventilators, blood bank levels, and surgical specialists. Severe penalty score applied if any required parameter is unavailable.
          </p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-100 shadow-xs space-y-2">
          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Parameter 2 (Weight: 25%)</div>
          <h4 className="font-extrabold text-slate-800 text-sm">Transit Distance & Traffic ETA</h4>
          <p className="text-xs text-slate-500 leading-relaxed">
            Calculates live ETA based on road coordinates and traffic congestion multipliers (Light: 1.0x, Moderate: 1.25x, Heavy: 1.6x). Base score decays 2.5% per minute of ETA.
          </p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-100 shadow-xs space-y-2">
          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Parameter 3 (Weight: 20%)</div>
          <h4 className="font-extrabold text-slate-800 text-sm">Predictive Arrival Occupancy</h4>
          <p className="text-xs text-slate-500 leading-relaxed">
            Forecasts hospital utilization 30-60 minutes in advance. If resources are currently free but predicted to be occupied when the ambulance arrives, matching index decays.
          </p>
        </div>

      </div>

      {/* 3. CHARTS GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <HospitalLoadChart />
        <ResourceForecastChart />
      </div>

      {/* 4. PREDICTIONS MATRIX TABLE */}
      <div className="bg-white rounded-xl shadow-xs border border-slate-100 p-5">
        <div className="flex items-center space-x-2 mb-4">
          <TrendingUp className="w-5 h-5 text-indigo-600" />
          <h3 className="font-extrabold text-slate-800 text-sm">Real-Time Forecast Projections Matrix</h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-slate-400 font-bold uppercase text-[9px] tracking-wider">
                <th className="py-2">Hospital facility</th>
                <th className="py-2 text-center bg-indigo-50/30 text-indigo-700">ICU Bed Current</th>
                <th className="py-2 text-center bg-indigo-50/50 text-indigo-700">ICU Bed Forecast (30m)</th>
                <th className="py-2 text-center bg-indigo-50/70 text-indigo-700">ICU Bed Forecast (1H)</th>
                <th className="py-2 text-center bg-purple-50/30 text-purple-700">Ventilator Current</th>
                <th className="py-2 text-center bg-purple-50/50 text-purple-700">Ventilator Forecast (30m)</th>
                <th className="py-2 text-center bg-purple-50/70 text-purple-700">Ventilator Forecast (1H)</th>
                <th className="py-2 text-right">Trend Forecast</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {hospitals.map(h => {
                return (
                  <tr key={h.id} className="hover:bg-slate-50/50">
                    <td className="py-3 font-bold text-slate-700">{h.name}</td>
                    
                    {/* ICU projections */}
                    <td className="py-3 text-center font-bold text-slate-600">{h.icuBeds.available}</td>
                    <td className="py-3 text-center font-bold text-indigo-600 bg-indigo-50/20">{h.predictions.icu30m}</td>
                    <td className="py-3 text-center font-bold text-indigo-600 bg-indigo-50/40">{h.predictions.icu1h}</td>
                    
                    {/* Ventilator projections */}
                    <td className="py-3 text-center font-bold text-slate-600">{h.ventilators.available}</td>
                    <td className="py-3 text-center font-bold text-purple-600 bg-purple-50/20">{h.predictions.vent30m}</td>
                    <td className="py-3 text-center font-bold text-purple-600 bg-purple-50/40">{h.predictions.vent1h}</td>
                    
                    <td className="py-3 text-right font-bold text-slate-600">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-[9px] ${
                        h.id === 'sunrise-hospital' ? 'bg-emerald-50 text-emerald-700' :
                        h.id === 'metro-care' ? 'bg-red-50 text-red-700' : 'bg-slate-100 text-slate-700'
                      }`}>
                        {h.id === 'sunrise-hospital' ? '📈 STABLE' : 
                         h.id === 'metro-care' ? '📉 BOTTOM OUT' : '➡️ CONTINUOUS'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        
        <div className="text-[10px] text-slate-400 mt-4 leading-normal">
          * Forecast variables recalculate dynamically based on emergency admissions trends, historical resource occupancy rates, and hospital admin manual updates.
        </div>
      </div>

    </div>
  );
};
