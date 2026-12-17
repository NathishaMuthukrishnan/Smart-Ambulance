import React, { useState } from 'react';

// ============================================================================
// Chart 1: Hospital Utilization / Load Forecast (Sleek Area Chart)
// ============================================================================
export const HospitalLoadChart: React.FC = () => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  // Simulated 8-hour load projection data (%)
  const data = [
    { time: '08:00', city: 60, metro: 80, sunrise: 40, lifeline: 70 },
    { time: '10:00', city: 65, metro: 85, sunrise: 42, lifeline: 75 },
    { time: '12:00', city: 68, metro: 95, sunrise: 45, lifeline: 83 }, // peak
    { time: '14:00', city: 72, metro: 90, sunrise: 43, lifeline: 80 },
    { time: '16:00', city: 70, metro: 85, sunrise: 40, lifeline: 78 },
    { time: '18:00', city: 65, metro: 88, sunrise: 41, lifeline: 75 },
    { time: '20:00', city: 68, metro: 95, sunrise: 45, lifeline: 83 }, // current
    { time: '22:00', city: 62, metro: 90, sunrise: 38, lifeline: 76 }
  ];

  const width = 500;
  const height = 220;
  const paddingLeft = 40;
  const paddingRight = 20;
  const paddingTop = 20;
  const paddingBottom = 30;

  const chartWidth = width - paddingLeft - paddingRight;
  const chartHeight = height - paddingTop - paddingBottom;

  // Helpers to calculate coordinates
  const getX = (index: number) => paddingLeft + (index / (data.length - 1)) * chartWidth;
  const getY = (value: number) => height - paddingBottom - (value / 100) * chartHeight;

  // Generate SVG Path for each hospital
  const generatePath = (key: 'city' | 'metro' | 'sunrise' | 'lifeline') => {
    return data.map((d, i) => `${i === 0 ? 'M' : 'L'} ${getX(i)} ${getY(d[key])}`).join(' ');
  };

  const generateAreaPath = (key: 'city' | 'metro' | 'sunrise' | 'lifeline') => {
    const linePath = generatePath(key);
    return `${linePath} L ${getX(data.length - 1)} ${height - paddingBottom} L ${getX(0)} ${height - paddingBottom} Z`;
  };

  return (
    <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-xs relative">
      <div className="mb-2">
        <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">AI Occupancy Prediction Forecast (24H)</h4>
        <p className="text-sm font-bold text-slate-700">Network Utilization Trends</p>
      </div>

      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto">
        {/* Y Axis Gridlines & Labels */}
        {[0, 25, 50, 75, 100].map((v) => {
          const y = getY(v);
          return (
            <g key={v}>
              <line x1={paddingLeft} y1={y} x2={width - paddingRight} y2={y} stroke="#f1f5f9" strokeWidth="1" />
              <text x={paddingLeft - 10} y={y + 4} fill="#94a3b8" fontSize="10" textAnchor="end">{v}%</text>
            </g>
          );
        })}

        {/* X Axis Labels */}
        {data.map((d, i) => (
          <text key={d.time} x={getX(i)} y={height - 8} fill="#94a3b8" fontSize="9" textAnchor="middle">
            {d.time}
          </text>
        ))}

        {/* Area Fills */}
        <path d={generateAreaPath('city')} fill="url(#grad-city)" opacity="0.08" />
        <path d={generateAreaPath('metro')} fill="url(#grad-metro)" opacity="0.08" />

        {/* Line Paths */}
        <path d={generatePath('city')} fill="none" stroke="#3b82f6" strokeWidth="2.5" strokeLinecap="round" />
        <path d={generatePath('metro')} fill="none" stroke="#ef4444" strokeWidth="2.5" strokeLinecap="round" />
        <path d={generatePath('sunrise')} fill="none" stroke="#ec4899" strokeWidth="2" strokeDasharray="3,3" />
        <path d={generatePath('lifeline')} fill="none" stroke="#f59e0b" strokeWidth="2" />

        {/* Hover Interactions */}
        {data.map((d, i) => {
          const x = getX(i);
          return (
            <g key={i}>
              <rect
                x={x - 15}
                y={paddingTop}
                width="30"
                height={chartHeight}
                fill="transparent"
                onMouseEnter={() => setHoveredIdx(i)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="cursor-pointer"
              />
              {hoveredIdx === i && (
                <>
                  <line x1={x} y1={paddingTop} x2={x} y2={height - paddingBottom} stroke="#64748b" strokeWidth="1" strokeDasharray="2,2" />
                  <circle cx={x} cy={getY(d.city)} r="4" fill="#3b82f6" stroke="white" strokeWidth="1.5" />
                  <circle cx={x} cy={getY(d.metro)} r="4" fill="#ef4444" stroke="white" strokeWidth="1.5" />
                </>
              )}
            </g>
          );
        })}

        {/* Gradients */}
        <defs>
          <linearGradient id="grad-city" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3b82f6" />
            <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="grad-metro" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ef4444" />
            <stop offset="100%" stopColor="#ef4444" stopOpacity="0" />
          </linearGradient>
        </defs>
      </svg>

      {/* Custom Tooltip */}
      {hoveredIdx !== null && (
        <div className="absolute top-16 right-4 bg-slate-900 text-white p-2 rounded-md text-[10px] space-y-1 shadow-lg opacity-95">
          <div className="font-bold border-b border-slate-700 pb-0.5 mb-1 text-center">Time: {data[hoveredIdx].time}</div>
          <div className="flex justify-between space-x-4">
            <span className="text-blue-400 font-semibold">City Emergency:</span>
            <span>{data[hoveredIdx].city}%</span>
          </div>
          <div className="flex justify-between space-x-4">
            <span className="text-red-400 font-semibold">Metro Care:</span>
            <span>{data[hoveredIdx].metro}%</span>
          </div>
          <div className="flex justify-between space-x-4">
            <span className="text-pink-400 font-semibold">Sunrise Trauma:</span>
            <span>{data[hoveredIdx].sunrise}%</span>
          </div>
          <div className="flex justify-between space-x-4">
            <span className="text-amber-400 font-semibold">LifeLine:</span>
            <span>{data[hoveredIdx].lifeline}%</span>
          </div>
        </div>
      )}

      {/* Legend */}
      <div className="flex flex-wrap gap-x-4 gap-y-1 justify-center mt-3 text-[10px] font-semibold text-slate-500">
        <div className="flex items-center space-x-1">
          <span className="w-3 h-0.5 bg-blue-500 block"></span>
          <span>City Hospital</span>
        </div>
        <div className="flex items-center space-x-1">
          <span className="w-3 h-0.5 bg-red-500 block"></span>
          <span>Metro Care</span>
        </div>
        <div className="flex items-center space-x-1">
          <span className="w-3 h-0.5 bg-pink-500 border-dashed block"></span>
          <span>Sunrise Specialist</span>
        </div>
        <div className="flex items-center space-x-1">
          <span className="w-3 h-0.5 bg-amber-500 block"></span>
          <span>LifeLine Health</span>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// Chart 2: Resource Forecast Trends (ICU & Ventilators - Columns Chart)
// ============================================================================
export const ResourceForecastChart: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'icu' | 'ventilator'>('icu');

  // Forecasted units available
  const icuData = [
    { hospital: 'City', current: 5, pred30m: 4, pred1h: 3, pred2h: 5 },
    { hospital: 'Metro', current: 1, pred30m: 0, pred1h: 0, pred2h: 1 },
    { hospital: 'Sunrise', current: 12, pred30m: 11, pred1h: 11, pred2h: 12 },
    { hospital: 'LifeLine', current: 2, pred30m: 1, pred1h: 1, pred2h: 2 }
  ];

  const ventData = [
    { hospital: 'City', current: 3, pred30m: 3, pred1h: 2, pred2h: 4 },
    { hospital: 'Metro', current: 0, pred30m: 0, pred1h: 0, pred2h: 0 },
    { hospital: 'Sunrise', current: 8, pred30m: 8, pred1h: 7, pred2h: 8 },
    { hospital: 'LifeLine', current: 1, pred30m: 1, pred1h: 0, pred2h: 1 }
  ];

  const data = activeTab === 'icu' ? icuData : ventData;

  const width = 500;
  const height = 220;
  const paddingLeft = 30;
  const paddingRight = 20;
  const paddingTop = 20;
  const paddingBottom = 30;

  const chartWidth = width - paddingLeft - paddingRight;
  const chartHeight = height - paddingTop - paddingBottom;

  const maxVal = activeTab === 'icu' ? 15 : 10;
  const getY = (val: number) => height - paddingBottom - (val / maxVal) * chartHeight;

  return (
    <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-xs">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">AI Predictive Capacity Outlook</h4>
          <p className="text-sm font-bold text-slate-700">Future Resource Forecast</p>
        </div>
        <div className="flex space-x-1 bg-slate-100 p-0.5 rounded-lg text-xs">
          <button
            onClick={() => setActiveTab('icu')}
            className={`px-2.5 py-1 rounded-md font-semibold transition ${
              activeTab === 'icu' ? 'bg-white text-slate-800 shadow-xs' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            ICU Beds
          </button>
          <button
            onClick={() => setActiveTab('ventilator')}
            className={`px-2.5 py-1 rounded-md font-semibold transition ${
              activeTab === 'ventilator' ? 'bg-white text-slate-800 shadow-xs' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            Ventilators
          </button>
        </div>
      </div>

      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto">
        {/* Y Axis Gridlines */}
        {[0, maxVal / 2, maxVal].map((v) => {
          const y = getY(v);
          return (
            <g key={v}>
              <line x1={paddingLeft} y1={y} x2={width - paddingRight} y2={y} stroke="#f1f5f9" strokeWidth="1" />
              <text x={paddingLeft - 8} y={y + 4} fill="#94a3b8" fontSize="10" textAnchor="end">{v}</text>
            </g>
          );
        })}

        {/* Render columns grouped by hospital */}
        {data.map((d, i) => {
          const groupWidth = chartWidth / data.length;
          const groupX = paddingLeft + i * groupWidth + 10;
          
          const colWidth = 14;
          const gap = 4;

          const h1 = chartHeight - (getY(d.current) - (height - paddingBottom));
          const h2 = chartHeight - (getY(d.pred30m) - (height - paddingBottom));
          const h3 = chartHeight - (getY(d.pred1h) - (height - paddingBottom));

          return (
            <g key={d.hospital}>
              {/* Group Title */}
              <text x={groupX + (colWidth * 3 + gap * 2) / 2} y={height - 8} fill="#475569" fontSize="10" fontWeight="bold" textAnchor="middle">
                {d.hospital}
              </text>

              {/* Column 1: Current */}
              <rect
                x={groupX}
                y={getY(d.current)}
                width={colWidth}
                height={Math.max(h1, 1)}
                fill="#3b82f6"
                rx="2"
                className="transition-all duration-300"
              />
              
              {/* Column 2: Pred 30m */}
              <rect
                x={groupX + colWidth + gap}
                y={getY(d.pred30m)}
                width={colWidth}
                height={Math.max(h2, 1)}
                fill="#8b5cf6"
                rx="2"
                className="transition-all duration-300"
              />

              {/* Column 3: Pred 1h */}
              <rect
                x={groupX + (colWidth + gap) * 2}
                y={getY(d.pred1h)}
                width={colWidth}
                height={Math.max(h3, 1)}
                fill="#c084fc"
                rx="2"
                className="transition-all duration-300"
              />
            </g>
          );
        })}
      </svg>

      {/* Legend */}
      <div className="flex justify-center space-x-6 mt-3 text-[10px] font-semibold text-slate-500">
        <div className="flex items-center space-x-1.5">
          <span className="w-3 h-3 bg-blue-500 rounded-xs block"></span>
          <span>Current Live Status</span>
        </div>
        <div className="flex items-center space-x-1.5">
          <span className="w-3 h-3 bg-violet-500 rounded-xs block"></span>
          <span>Forecast (30m arrival)</span>
        </div>
        <div className="flex items-center space-x-1.5">
          <span className="w-3 h-3 bg-purple-400 rounded-xs block"></span>
          <span>Forecast (1H arrival)</span>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// Chart 3: Network Response Time (Interactive Bar Chart)
// ============================================================================
export const ResponseTimeChart: React.FC = () => {
  const data = [
    { hospital: 'Metro Care Medical', time: 6, traffic: 'Light traffic route' },
    { hospital: 'LifeLine Hospital', time: 11, traffic: 'Moderate congestion' },
    { hospital: 'City Emergency', time: 12, traffic: 'Moderate congestion' },
    { hospital: 'Sunrise Specialist', time: 22, traffic: 'Heavy urban gridlock' }
  ];

  const width = 500;
  const height = 200;
  const labelWidth = 130;
  const paddingRight = 40;
  const paddingTop = 15;
  const paddingBottom = 15;

  const chartWidth = width - labelWidth - paddingRight;
  const chartHeight = height - paddingTop - paddingBottom;

  const maxVal = 25; // max minutes

  return (
    <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-xs">
      <div className="mb-3">
        <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Active Patient Dispatch Analytics</h4>
        <p className="text-sm font-bold text-slate-700">Average Transit & ETA Times</p>
      </div>

      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto">
        {/* Horizontal gridlines */}
        {[0, 10, 20].map((v) => {
          const x = labelWidth + (v / maxVal) * chartWidth;
          return (
            <g key={v}>
              <line x1={x} y1={paddingTop} x2={x} y2={height - paddingBottom} stroke="#f1f5f9" strokeWidth="1.5" />
              <text x={x} y={height - 2} fill="#94a3b8" fontSize="9" textAnchor="middle">{v} min</text>
            </g>
          );
        })}

        {/* Render bars */}
        {data.map((d, i) => {
          const rowHeight = chartHeight / data.length;
          const y = paddingTop + i * rowHeight + 8;
          const barWidth = (d.time / maxVal) * chartWidth;

          return (
            <g key={d.hospital}>
              {/* Name */}
              <text x={labelWidth - 10} y={y + 12} fill="#475569" fontSize="10" fontWeight="bold" textAnchor="end">
                {d.hospital}
              </text>

              {/* Bar */}
              <rect
                x={labelWidth}
                y={y}
                width={barWidth}
                height="16"
                fill={d.time <= 10 ? '#10b981' : d.time <= 15 ? '#3b82f6' : '#ef4444'}
                rx="3"
              />

              {/* Value Label */}
              <text x={labelWidth + barWidth + 6} y={y + 12} fill="#1e293b" fontSize="10" fontWeight="bold">
                {d.time}m
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};
