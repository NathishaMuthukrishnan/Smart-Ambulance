import React, { useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { Bell, Info, ShieldAlert, CheckCircle, Navigation, Trash2, History } from 'lucide-react';

export const Alerts: React.FC = () => {
  const { state, clearNotifications, fetchAuditLogs } = useApp();
  const { notifications, auditLogs, currentUser } = state;

  useEffect(() => {
    fetchAuditLogs();
  }, []);

  const formatAction = (act: string) => {
    switch (act) {
      case 'LOGIN': return '🟢 Workstation Log-In';
      case 'REGISTER': return '🔑 Security Node Registration';
      case 'RESOURCE_UPDATED': return '📦 Resource Schema Modified';
      case 'EMERGENCY_CREATED': return '🚨 Emergency Intake Dispatch';
      case 'EMERGENCY_ACCEPTED': return '🤝 Emergency Roster Accepted';
      case 'RESOURCE_RESERVED': return '🔒 Critical Equipment Reserved';
      case 'LOGOUT': return '🔴 Workstation Log-Out';
      default: return act;
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      
      {/* SECTION 1: ALERT LOGS */}
      <div className="bg-white rounded-xl shadow-xs border border-slate-100 p-6 space-y-6">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div>
            <h3 className="font-extrabold text-slate-800 text-base">Alert Logs & Broadcast History</h3>
            <p className="text-xs text-slate-400">Emergency notifications and telemetry updates in the network</p>
          </div>
          <button
            onClick={clearNotifications}
            className="flex items-center space-x-1 text-xs text-red-600 hover:text-red-700 font-bold hover:underline cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear Logs</span>
          </button>
        </div>

        <div className="space-y-3">
          {notifications.length > 0 ? (
            notifications.map((notif) => (
              <div
                key={notif.id}
                className={`p-4 rounded-xl border flex items-start space-x-3 transition ${
                  notif.type === 'alert' ? 'bg-red-50 border-red-100 text-red-800' :
                  notif.type === 'success' ? 'bg-emerald-50 border-emerald-100 text-emerald-800' :
                  notif.type === 'route' ? 'bg-amber-50 border-amber-100 text-amber-800' :
                  'bg-slate-50 border-slate-100 text-slate-700'
                }`}
              >
                <div className="mt-0.5">
                  {notif.type === 'alert' && <ShieldAlert className="w-5 h-5 text-red-600" />}
                  {notif.type === 'success' && <CheckCircle className="w-5 h-5 text-emerald-600" />}
                  {notif.type === 'route' && <Navigation className="w-5 h-5 text-amber-600" />}
                  {notif.type === 'info' && <Info className="w-5 h-5 text-slate-400" />}
                </div>
                <div className="flex-1 space-y-1">
                  <div className="text-xs leading-normal font-semibold">{notif.message}</div>
                  <div className="text-[10px] text-slate-400 font-mono font-medium">{notif.timestamp}</div>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-12 text-slate-400 space-y-2 text-xs">
              <Bell className="w-8 h-8 text-slate-200 mx-auto" />
              <div>No alerts logged in the system registry.</div>
            </div>
          )}
        </div>
      </div>

      {/* SECTION 2: AUDIT LOGS TRAIL */}
      <div className="bg-white rounded-xl shadow-xs border border-slate-100 p-6 space-y-6">
        <div className="border-b border-slate-100 pb-4">
          <h3 className="font-extrabold text-slate-800 text-base flex items-center space-x-2">
            <History className="w-5 h-5 text-indigo-650" />
            <span>{currentUser.role === 'admin' ? 'Hospital Operations Security Audit Trail' : 'Ambulance Operations Audit Trail'}</span>
          </h3>
          <p className="text-xs text-slate-400">
            {currentUser.role === 'admin' 
              ? 'Authorized records of resource edits, dispatches, reserves, and security accesses for this hospital'
              : 'Authorized records of operator dispatches, system accesses, and registry audits'
            }
          </p>
        </div>

        <div className="overflow-x-auto">
          {auditLogs && auditLogs.length > 0 ? (
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase text-[9px] tracking-wider">
                  <th className="py-2.5">Activity Event</th>
                  <th className="py-2.5">User Identity</th>
                  <th className="py-2.5">Change Summary / Context</th>
                  <th className="py-2.5 text-right">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {auditLogs.map((log: any) => {
                  let summary = 'System access';
                  if (log.action === 'RESOURCE_UPDATED' && log.newValue) {
                    const parts: string[] = [];
                    if (log.newValue.icuBeds) {
                      parts.push(`ICU total: ${log.newValue.icuBeds.total} (avail: ${log.newValue.icuBeds.available})`);
                    }
                    if (log.newValue.ventilators) {
                      parts.push(`Vents total: ${log.newValue.ventilators.total} (avail: ${log.newValue.ventilators.available})`);
                    }
                    summary = parts.join(', ') || 'Saved values';
                  } else if (log.action === 'REGISTER') {
                    summary = `Workstation setup as ${log.newValue?.role || 'user'}`;
                  } else if (log.action === 'EMERGENCY_CREATED' && log.newValue?.patient) {
                    summary = `Logged symptoms: ${log.newValue.patient.condition}`;
                  } else if (log.action === 'EMERGENCY_ACCEPTED' && log.newValue) {
                    summary = `Routed to hospital ${log.newValue.hospitalId} (ETA ${log.newValue.eta}m)`;
                  } else if (log.action === 'RESOURCE_RESERVED') {
                    summary = 'Reserved beds & vents for incoming patient';
                  }
                  
                  return (
                    <tr key={log._id} className="hover:bg-slate-50/50">
                      <td className="py-3 font-bold text-slate-800">{formatAction(log.action)}</td>
                      <td className="py-3">
                        <div className="font-semibold text-slate-900">{log.user?.name}</div>
                        <div className="text-[10px] text-slate-400">{log.user?.email}</div>
                      </td>
                      <td className="py-3 text-slate-600 max-w-xs truncate" title={summary}>{summary}</td>
                      <td className="py-3 text-right font-mono text-slate-450 text-[10px] font-semibold">
                        {new Date(log.timestamp).toLocaleString()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <div className="text-center py-8 text-slate-400 text-xs">
              <div>No security audit logs found in system context.</div>
            </div>
          )}
        </div>
      </div>

    </div>
  );
};
