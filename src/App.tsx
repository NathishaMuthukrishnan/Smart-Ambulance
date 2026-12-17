import React, { useEffect, useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { LandingPage } from './components/LandingPage';
import { AmbulanceDashboard } from './components/AmbulanceDashboard';
import { HospitalDashboard } from './components/HospitalDashboard';
import { Alerts } from './components/Alerts';
import { Settings } from './components/Settings';
import { DemoPanel } from './components/DemoPanel';

import { 
  Activity, 
  Building, 
  BrainCircuit, 
  Bell, 
  FileText, 
  Settings as SettingsIcon, 
  LogOut, 
  Menu, 
  X,
  CheckCircle,
  AlertCircle,
  PlusCircle,
  Navigation,
  History,
  TrendingUp,
  Cpu
} from 'lucide-react';

const SidebarMenu: React.FC = () => {
  const { state, setPage, logout } = useApp();
  const { currentUser, currentPage, hospitals } = state;

  const getRoleLabel = () => {
    if (currentUser.role === 'operator') return 'Ambulance Operator';
    if (currentUser.role === 'admin') {
      const h = hospitals.find(hp => hp.id === currentUser.hospitalId);
      return h ? h.name.split(' ')[0] + ' Admin' : 'Hospital Admin';
    }
    return 'Guest';
  };

  // Define role-specific sidebars
  const operatorMenuItems = [
    { page: 'dashboard' as const, label: 'Main Dashboard', icon: Activity },
    { page: 'new_emergency' as const, label: 'New Emergency', icon: PlusCircle },
    { page: 'hospitals' as const, label: 'Hospital Network', icon: Building },
    { page: 'recommendations' as const, label: 'AI Recommendations', icon: BrainCircuit },
    { page: 'active_route' as const, label: 'Active Route', icon: Navigation },
    { page: 'history' as const, label: 'Emergency History', icon: History },
    { page: 'alerts' as const, label: 'Notifications Log', icon: Bell },
    { page: 'settings' as const, label: 'Settings', icon: SettingsIcon },
  ];

  const adminMenuItems = [
    { page: 'dashboard' as const, label: 'Overview', icon: Activity },
    { page: 'resources' as const, label: 'Resources Editor', icon: Cpu },
    { page: 'incoming_emergencies' as const, label: 'Incoming Alerts', icon: Bell },
    { page: 'forecast' as const, label: 'AI Forecast', icon: TrendingUp },
    { page: 'analytics' as const, label: 'Hospital Analytics', icon: FileText },
    { page: 'alerts' as const, label: 'Alerts Log', icon: Bell },
    { page: 'settings' as const, label: 'Settings', icon: SettingsIcon },
  ];

  const menuItems = currentUser.role === 'operator' ? operatorMenuItems : adminMenuItems;

  return (
    <div className="flex flex-col h-full bg-[#0f172a] text-slate-300 w-64 border-r border-slate-800">
      
      {/* Brand Header */}
      <div className="p-6 border-b border-slate-850 flex items-center space-x-2">
        <div className="bg-white/10 p-2 rounded-xl">
          <Activity className="w-5 h-5 text-red-500 animate-pulse" />
        </div>
        <span className="font-extrabold text-sm tracking-tight text-white">
          SmartAmbulance<span className="text-sky-400">.AI</span>
        </span>
      </div>

      {/* User Role Card */}
      <div className="p-4 mx-4 my-4 bg-slate-800/40 rounded-xl border border-slate-800 flex flex-col space-y-1">
        <span className="text-[9px] uppercase tracking-wider text-slate-500 font-bold">Active Station</span>
        <span className="text-xs font-bold text-white truncate">{currentUser.username}</span>
        <span className="text-[10px] text-sky-400 font-semibold">{getRoleLabel()}</span>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-4 space-y-1 overflow-y-auto">
        {menuItems.map(item => {
          const Icon = item.icon;
          const isActive = currentPage === item.page;
          return (
            <button
              key={item.page}
              onClick={() => setPage(item.page)}
              className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                isActive 
                  ? 'bg-sky-600 text-white shadow-md shadow-sky-950/20' 
                  : 'hover:bg-slate-800/60 text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-500'}`} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Logout Action */}
      <div className="p-4 border-t border-slate-850">
        <button
          onClick={logout}
          className="w-full flex items-center space-x-2 px-3 py-2.5 rounded-lg text-xs font-bold text-slate-400 hover:bg-slate-800 hover:text-red-400 transition cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Exit Station</span>
        </button>
      </div>

    </div>
  );
};

const DashboardContent: React.FC = () => {
  const { state } = useApp();
  const { currentPage, currentUser } = state;

  if (currentUser.role === null) {
    return <LandingPage />;
  }

  const isOperatorPage = [
    'new_emergency', 'hospitals', 'recommendations', 'active_route', 'history'
  ].includes(currentPage);

  const isAdminPage = [
    'resources', 'incoming_emergencies', 'forecast', 'analytics'
  ].includes(currentPage);

  // Cross-role page protections
  if (currentUser.role === 'operator' && isAdminPage) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-700 p-6 rounded-xl text-center space-y-2">
        <h3 className="font-extrabold text-sm">Access Denied</h3>
        <p className="text-xs">Ambulance Operators are not authorized to view local Hospital Admin dashboards.</p>
      </div>
    );
  }

  if (currentUser.role === 'admin' && isOperatorPage) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-700 p-6 rounded-xl text-center space-y-2">
        <h3 className="font-extrabold text-sm">Access Denied</h3>
        <p className="text-xs">Hospital Admins are not authorized to view Ambulance dispatch routing consoles.</p>
      </div>
    );
  }

  switch (currentPage) {
    case 'dashboard':
      if (currentUser.role === 'operator') return <AmbulanceDashboard />;
      if (currentUser.role === 'admin') return <HospitalDashboard />;
      return <AmbulanceDashboard />;
    
    case 'new_emergency':
    case 'hospitals':
    case 'recommendations':
    case 'active_route':
    case 'history':
      return <AmbulanceDashboard />;

    case 'resources':
    case 'incoming_emergencies':
    case 'forecast':
    case 'analytics':
      return <HospitalDashboard />;

    case 'alerts':
      return <Alerts />;

    case 'settings':
      return <Settings />;

    default:
      return <AmbulanceDashboard />;
  }
};

const MainLayout: React.FC = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { state } = useApp();
  const { currentPage, currentUser, hospitals } = state;

  // Breadcrumbs title helper
  const getPageTitle = () => {
    if (currentUser.role === 'admin') {
      const h = hospitals.find(hp => hp.id === currentUser.hospitalId);
      const name = h ? h.name : 'Hospital';
      switch (currentPage) {
        case 'dashboard': return `${name} Command`;
        case 'resources': return 'Live Resource Inventory';
        case 'incoming_emergencies': return 'Incoming Ambulance Alerts';
        case 'forecast': return 'AI Capacity Outlook';
        case 'analytics': return 'Performance Reports';
        case 'alerts': return 'Incident Logs';
        case 'settings': return 'Station Configuration';
        default: return name;
      }
    } else {
      switch (currentPage) {
        case 'dashboard': return 'Ambulance Operator Hub';
        case 'new_emergency': return 'Incident Intake Form';
        case 'hospitals': return 'Hospital Match Registry';
        case 'recommendations': return 'AI Scoring Comparisons';
        case 'active_route': return 'Active Route GPS';
        case 'history': return 'Case History Logs';
        case 'alerts': return 'Notifications Log';
        case 'settings': return 'Ambulance Telemetry';
        default: return 'Operator Station';
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-850 flex relative overflow-hidden">
      
      {/* Desktop Sidebar */}
      <div className="hidden md:block flex-shrink-0">
        <SidebarMenu />
      </div>

      {/* Mobile Drawer Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 flex md:hidden bg-slate-900/60 backdrop-blur-xs">
          <div className="relative flex flex-col max-w-xs w-full bg-[#0f172a] shadow-xl animate-fade-in-right">
            <div className="absolute top-4 right-4">
              <button 
                onClick={() => setSidebarOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            <SidebarMenu />
          </div>
          <div className="flex-1" onClick={() => setSidebarOpen(false)}></div>
        </div>
      )}

      {/* Content Area */}
      <div className="flex-1 flex flex-col overflow-y-auto max-h-screen">
        
        {/* Top Header */}
        <header className="bg-white border-b border-slate-100 px-6 py-4 flex items-center justify-between shadow-xs">
          <div className="flex items-center space-x-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="md:hidden p-2 text-slate-500 hover:bg-slate-100 rounded-lg"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-base font-extrabold text-slate-900 tracking-tight">{getPageTitle()}</h1>
          </div>

          <div className="text-[10px] bg-sky-50 text-sky-850 border border-sky-100 px-2.5 py-1 rounded-md font-bold text-center hidden sm:block">
            🚨 "The nearest hospital is not always the best hospital. Predict facility readiness."
          </div>
        </header>

        {/* Dashboard Main View Container */}
        <main className="p-6 md:p-8 flex-1">
          <DashboardContent />
        </main>
        
        {/* Footer Disclaimer */}
        <footer className="text-center text-[10px] text-slate-450 py-4 border-t border-slate-100">
          Prototype simulation — hospital resource data shown for demonstration purposes. Powered by AI scoring mesh.
        </footer>
      </div>

      {/* Floating Demo Control panel */}
      <DemoPanel />
    </div>
  );
};

// Global Toasts overlay
const ToastNotifications: React.FC = () => {
  const { state } = useApp();
  const { notifications } = state;
  const [activeToast, setActiveToast] = useState<any>(null);

  useEffect(() => {
    const unread = notifications.filter(n => !n.read)[0];
    if (unread) {
      setActiveToast(unread);
      const timer = setTimeout(() => {
        setActiveToast(null);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [notifications]);

  if (!activeToast) return null;

  return (
    <div className="fixed top-6 right-6 z-[60] bg-slate-900 text-white p-4 rounded-xl border border-slate-800 shadow-2xl flex items-start space-x-3 max-w-sm animate-fade-in-up">
      <div className="mt-0.5">
        {activeToast.type === 'alert' && <AlertCircle className="w-5 h-5 text-red-550" />}
        {activeToast.type === 'success' && <CheckCircle className="w-5 h-5 text-emerald-500" />}
        {activeToast.type === 'route' && <Activity className="w-5 h-5 text-amber-500" />}
        {activeToast.type === 'info' && <Activity className="w-5 h-5 text-sky-500" />}
      </div>
      <div>
        <div className="text-xs font-bold">{activeToast.message}</div>
        <div className="text-[9px] text-slate-500 font-mono mt-0.5">{activeToast.timestamp}</div>
      </div>
      <button 
        onClick={() => setActiveToast(null)}
        className="text-slate-500 hover:text-white text-xs pl-2 font-bold"
      >
        ✕
      </button>
    </div>
  );
};

const AppContent: React.FC = () => {
  const { state } = useApp();
  return (
    <>
      {state.currentUser.role === null ? <LandingPage /> : <MainLayout />}
      <ToastNotifications />
    </>
  );
};

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}
