import React from 'react';
import { ResponseTimeChart } from './AICharts';
import { Download, Check } from 'lucide-react';

export const Reports: React.FC = () => {
  
  // Custom SVG Cases Trend Chart
  const renderCasesTrend = () => {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const cases = [18, 22, 15, 30, 24, 38, 29];
    const width = 500;
    const height = 150;
    const paddingLeft = 30;
    const paddingRight = 10;
    const paddingTop = 10;
    const paddingBottom = 20;

    const chartWidth = width - paddingLeft - paddingRight;
    const chartHeight = height - paddingTop - paddingBottom;
    const maxVal = 40;

    const getX = (idx: number) => paddingLeft + (idx / (days.length - 1)) * chartWidth;
    const getY = (val: number) => height - paddingBottom - (val / maxVal) * chartHeight;

    const path = cases.map((c, i) => `${i === 0 ? 'M' : 'L'} ${getX(i)} ${getY(c)}`).join(' ');

    return (
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto">
        {[0, 20, 40].map(v => (
          <g key={v}>
            <line x1={paddingLeft} y1={getY(v)} x2={width - paddingRight} y2={getY(v)} stroke="#f1f5f9" strokeWidth="1" />
            <text x={paddingLeft - 8} y={getY(v) + 3} fill="#94a3b8" fontSize="9" textAnchor="end">{v}</text>
          </g>
        ))}
        {days.map((d, i) => (
          <text key={d} x={getX(i)} y={height - 4} fill="#94a3b8" fontSize="9" textAnchor="middle">{d}</text>
        ))}
        <path d={path} fill="none" stroke="#6366f1" strokeWidth="3" strokeLinecap="round" />
        {cases.map((c, i) => (
          <circle key={i} cx={getX(i)} cy={getY(i === 5 ? 38 : c)} r="3" fill="#6366f1" stroke="white" strokeWidth="1.5" />
        ))}
      </svg>
    );
  };

  // Custom SVG Donut for resource utilization
  const renderDonutChart = () => {
    return (
      <svg viewBox="0 0 200 200" className="w-40 h-40 mx-auto">
        {/* Slices of donut represented as circles with stroke-dasharray */}
        <circle cx="100" cy="100" r="70" fill="transparent" stroke="#f1f5f9" strokeWidth="16" />
        {/* City Hospital slice: 55% */}
        <circle cx="100" cy="100" r="70" fill="transparent" stroke="#3b82f6" strokeWidth="16" 
          strokeDasharray="241.9 439.8" strokeDashoffset="0" />
        {/* Metro Care slice: 25% */}
        <circle cx="100" cy="100" r="70" fill="transparent" stroke="#ef4444" strokeWidth="16" 
          strokeDasharray="110 439.8" strokeDashoffset="-241.9" />
        {/* Others slice: 20% */}
        <circle cx="100" cy="100" r="70" fill="transparent" stroke="#f59e0b" strokeWidth="16" 
          strokeDasharray="88 439.8" strokeDashoffset="-351.9" />
        
        {/* Text Center overlay */}
        <text x="100" y="96" fill="#1e293b" fontSize="12" fontWeight="bold" textAnchor="middle">TOTAL LOADS</text>
        <text x="100" y="116" fill="#0f172a" fontSize="20" fontWeight="extrabold" textAnchor="middle">176</text>
      </svg>
    );
  };

  return (
    <div className="space-y-6">
      
      {/* HEADER SECTION */}
      <div className="bg-white rounded-xl shadow-xs border border-slate-100 p-5 flex flex-wrap gap-4 items-center justify-between">
        <div>
          <h2 className="font-black text-slate-800 text-lg">System Performance Reports</h2>
          <p className="text-xs text-slate-400">Dispatcher transit indices and hospital optimization audit data</p>
        </div>
        <div className="flex space-x-2">
          <button 
            onClick={() => alert('Exporting PDF...')}
            className="px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-700 transition cursor-pointer flex items-center space-x-1.5"
          >
            <Download className="w-4 h-4 text-slate-400" />
            <span>Export PDF Report</span>
          </button>
        </div>
      </div>

      {/* CHARTS GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Column 1: Response times bar */}
        <ResponseTimeChart />

        {/* Column 2: Weekly call trends */}
        <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-xs">
          <div className="mb-4">
            <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Weekly Dispatch Log Volume</h4>
            <p className="text-sm font-bold text-slate-700">Daily Emergency Cases Trend</p>
          </div>
          {renderCasesTrend()}
        </div>

      </div>

      {/* BOTTOM SECTION */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Donut section */}
        <div className="bg-white p-5 rounded-xl border border-slate-100 shadow-xs flex flex-col justify-between">
          <div>
            <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Load Balance Shares</h4>
            <h3 className="font-extrabold text-slate-800 text-sm">Facility Admission Balance</h3>
          </div>
          <div className="my-4 flex justify-center">
            {renderDonutChart()}
          </div>
          <div className="space-y-1.5 text-[11px] text-slate-500 font-semibold">
            <div className="flex justify-between items-center">
              <span className="flex items-center space-x-1.5"><span className="w-2.5 h-2.5 bg-blue-500 rounded-xs"></span><span>City Emergency:</span></span>
              <span>55% (97 cases)</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="flex items-center space-x-1.5"><span className="w-2.5 h-2.5 bg-red-500 rounded-xs"></span><span>Metro Care:</span></span>
              <span>25% (44 cases)</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="flex items-center space-x-1.5"><span className="w-2.5 h-2.5 bg-amber-500 rounded-xs"></span><span>Others combined:</span></span>
              <span>20% (35 cases)</span>
            </div>
          </div>
        </div>

        {/* Historical case logs */}
        <div className="lg:col-span-2 bg-white rounded-xl shadow-xs border border-slate-100 p-5">
          <h3 className="font-extrabold text-slate-800 text-sm border-b border-slate-100 pb-3 mb-3">Completed Dispatch Audits</h3>
          <div className="space-y-2">
            {[
              { id: 'AMB-1234', case: 'Critical Trauma (MVA)', destination: 'City Emergency Hospital', score: '94%', time: '12 min response', status: 'Completed' },
              { id: 'AMB-5678', case: 'Cardiac Arrest (STEMI)', destination: 'Sunrise Specialist Trauma', score: '88%', time: '18 min response', status: 'Completed' },
              { id: 'AMB-9012', case: 'Stroke Incident', destination: 'City Emergency Hospital', score: '91%', time: '14 min response', status: 'Completed' }
            ].map((row, idx) => (
              <div key={idx} className="p-3 bg-slate-50 border border-slate-100 rounded-lg flex items-center justify-between text-xs">
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
                    <Check className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-bold text-slate-700">{row.id} ➜ {row.case}</div>
                    <div className="text-[10px] text-slate-400">Admitted: {row.destination}</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-bold text-slate-700">{row.time}</div>
                  <div className="text-[10px] text-indigo-500 font-bold uppercase">AI Match: {row.score}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

    </div>
  );
};
