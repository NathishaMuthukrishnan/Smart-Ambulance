import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Shield, Eye, EyeOff, Activity, Building, Lock, Mail, Server, User, Phone, CheckCircle2 } from 'lucide-react';

export const LandingPage: React.FC = () => {
  const { login, register, requestRegisterOtp } = useApp();
  
  // Tab switcher
  const [activeTab, setActiveTab] = useState<'login' | 'register'>('login');

  // Login inputs
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [selectedRole, setSelectedRole] = useState<'operator' | 'admin'>('operator');
  const [selectedHospital, setSelectedHospital] = useState<string>('city-hospital');
  
  // Registration inputs
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regRole, setRegRole] = useState<'operator' | 'admin'>('operator');
  const [regHospitalId, setRegHospitalId] = useState('city-hospital');

  // OTP inputs
  const [showOtpScreen, setShowOtpScreen] = useState(false);
  const [otpCode, setOtpCode] = useState('');

  // Institutional Domains mapping
  const hospitalDomainMapping: Record<string, string[]> = {
    'city-hospital': ['citycare.com', 'demo.com'],
    'metro-care': ['metro.com', 'demo.com'],
    'sunrise-hospital': ['sunrise.com', 'demo.com'],
    'lifeline-health': ['lifeline.com', 'demo.com'],
    'green-valley': ['greenvalley.com', 'demo.com']
  };

  // Messages
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Password visibility eye helper
  const togglePassword = () => setShowPassword(!showPassword);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!loginEmail || !loginPassword) {
      setError('Please fill in all fields.');
      return;
    }

    const res = await login(loginEmail, loginPassword, selectedRole, selectedRole === 'admin' ? selectedHospital : null);
    if (!res.success) {
      setError(res.error || 'Invalid email or password.');
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    // Validations
    if (!regName.trim() || !regEmail.trim() || !regPassword || !regConfirmPassword) {
      setError('Please fill in all required fields.');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(regEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    if (regPassword.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    if (regPassword !== regConfirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    if (regRole === 'admin') {
      if (!regHospitalId) {
        setError('Please select a hospital.');
        return;
      }

      // Check email domain match
      const emailDomain = regEmail.split('@')[1];
      const approvedDomains = hospitalDomainMapping[regHospitalId];
      if (!approvedDomains || !approvedDomains.includes(emailDomain)) {
        setError(`Invalid email domain. Hospital Admin accounts require an approved institutional email (e.g. @citycare.com or @demo.com for CityCare Admin).`);
        return;
      }

      // Request OTP
      const resOtp = await requestRegisterOtp(regEmail, regHospitalId, regRole);
      if (resOtp.success) {
        setShowOtpScreen(true);
        setSuccessMsg('Verification OTP code generated and simulated in server console. Enter it to verify.');
        setTimeout(() => setSuccessMsg(''), 4000);
      } else {
        setError(resOtp.error || 'Failed to generate verification OTP.');
      }
    } else {
      // Operator registers directly
      const res = await register(
        regName,
        regEmail,
        regPassword,
        regRole,
        null,
        regPhone
      );

      if (res.success) {
        setSuccessMsg('Registration successful! Redirecting to login portal...');
        setTimeout(() => {
          setSuccessMsg('');
          setActiveTab('login');
          setLoginEmail(regEmail);
          setLoginPassword(regPassword);
        }, 2000);
      } else {
        setError(res.error || 'Registration failed.');
      }
    }
  };

  const handleOtpVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!otpCode.trim()) {
      setError('Please enter the 6-digit verification code.');
      return;
    }

    const res = await register(
      regName,
      regEmail,
      regPassword,
      regRole,
      regRole === 'admin' ? regHospitalId : null,
      regPhone,
      otpCode
    );

    if (res.success) {
      setSuccessMsg('Email verified successfully! Registration complete.');
      setTimeout(() => {
        setSuccessMsg('');
        setShowOtpScreen(false);
        setActiveTab('login');
        setLoginEmail(regEmail);
        setLoginPassword(regPassword);
      }, 2000);
    } else {
      setError(res.error || 'Invalid or expired Verification OTP code.');
    }
  };

  // Pre-load demo accounts handler
  const selectDemoRole = (role: 'operator' | 'admin', emailAddr: string, hospId?: string) => {
    setSelectedRole(role);
    setLoginEmail(emailAddr);
    setLoginPassword('demo123');
    if (hospId) setSelectedHospital(hospId);
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-800 flex flex-col md:flex-row relative overflow-hidden">
      
      {/* Decorative Gradient Background Elements */}
      <div className="absolute top-[-300px] left-[-200px] w-[600px] h-[600px] bg-sky-200/40 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-[-100px] right-[-100px] w-[500px] h-[500px] bg-teal-100/40 rounded-full blur-3xl pointer-events-none"></div>

      {/* Left side: Premium Branding & Concept Explainer */}
      <div className="md:w-1/2 p-8 md:p-16 flex flex-col justify-between relative z-10">
        <div className="flex items-center space-x-2">
          <div className="bg-[#0f172a] text-white p-2.5 rounded-xl shadow-lg shadow-sky-950/20">
            <Activity className="w-6 h-6 text-red-500 animate-pulse" />
          </div>
          <span className="font-extrabold text-xl tracking-tight text-slate-900">
            SmartAmbulance<span className="text-sky-600">.AI</span>
          </span>
        </div>

        <div className="my-12 max-w-lg space-y-6">
          <div className="inline-flex items-center space-x-2 bg-sky-50 text-sky-700 px-3 py-1 rounded-full text-xs font-semibold border border-sky-100">
            <Shield className="w-3.5 h-3.5" />
            <span>AI-Driven Dispatch Infrastructure</span>
          </div>
          
          <h1 className="text-4xl md:text-5xl font-black text-slate-900 leading-tight">
            SmartAmbulance.AI
          </h1>
          <h2 className="text-xl md:text-2xl font-bold text-sky-600 tracking-wide">
            Predict. Route. Prepare. Save Lives.
          </h2>

          <p className="text-slate-500 leading-relaxed text-sm">
            Ambulances shouldn't simply rush patients to the nearest hospital. Our platform integrates 
            <strong> real-time resource availability, traffic factors, and machine learning occupancy predictions</strong> 
            to route emergency vehicles to the facility best prepared to treat the patient upon arrival.
          </p>

          {/* Workflow Diagram */}
          <div className="bg-white p-5 rounded-2xl border border-slate-105 shadow-sm space-y-3">
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">Emergency Routing Story</div>
            <div className="grid grid-cols-5 gap-1 text-center items-center">
              <div className="p-2 bg-red-50 text-red-650 rounded-lg text-xs font-bold flex flex-col items-center">
                <Activity className="w-4 h-4 mb-1" />
                <span>Ambulance</span>
              </div>
              <span className="text-slate-350 font-bold">→</span>
              <div className="p-2 bg-indigo-50 text-indigo-650 rounded-lg text-xs font-bold flex flex-col items-center">
                <Server className="w-4 h-4 mb-1" />
                <span>AI Scoring</span>
              </div>
              <span className="text-slate-350 font-bold">→</span>
              <div className="p-2 bg-emerald-50 text-emerald-650 rounded-lg text-xs font-bold flex flex-col items-center">
                <Building className="w-4 h-4 mb-1" />
                <span>Ready Hosp</span>
              </div>
            </div>
            <div className="text-[11px] text-indigo-750 font-semibold bg-indigo-50 p-2 rounded-lg text-center">
              "The nearest hospital is not always the best hospital. We match patients with ready resources."
            </div>
          </div>
        </div>

        <div className="text-slate-400 text-[10px]">
          Prototype simulation — hospital resource database shown for presentation purposes.
        </div>
      </div>

      {/* Right side: Login / Register Form Panel */}
      <div className="md:w-1/2 p-8 md:p-16 flex items-center justify-center relative z-10">
        <div className="w-full max-w-md bg-white border border-slate-105 p-8 rounded-2xl shadow-xl shadow-slate-100/50">
          
          {/* Tab Switcher */}
          <div className="flex border-b border-slate-100 mb-6">
            <button
              onClick={() => { setActiveTab('login'); setError(''); }}
              className={`flex-1 pb-3 text-sm font-bold border-b-2 transition ${
                activeTab === 'login' 
                  ? 'border-indigo-600 text-indigo-600' 
                  : 'border-transparent text-slate-400 hover:text-slate-600'
              }`}
            >
              LOGIN
            </button>
            <button
              onClick={() => { setActiveTab('register'); setError(''); }}
              className={`flex-1 pb-3 text-sm font-bold border-b-2 transition ${
                activeTab === 'register' 
                  ? 'border-indigo-600 text-indigo-600' 
                  : 'border-transparent text-slate-400 hover:text-slate-600'
              }`}
            >
              REGISTER
            </button>
          </div>

          {error && (
            <div className="bg-red-50 text-red-650 p-2.5 rounded-lg text-xs font-semibold mb-4 border border-red-100 text-center animate-shake">
              {error}
            </div>
          )}

          {successMsg && (
            <div className="bg-emerald-50 text-emerald-700 p-2.5 rounded-lg text-xs font-semibold mb-4 border border-emerald-100 text-center flex items-center justify-center space-x-1">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* TAB 1: LOGIN PORTAL */}
          {activeTab === 'login' && (
            <div className="space-y-6">
              <div className="text-center">
                <h3 className="text-xl font-extrabold text-slate-900">SmartAmbulance.AI Secure Access</h3>
                <p className="text-slate-400 text-xs mt-1">Sign in to your emergency command dashboard</p>
              </div>

              {/* Demo accounts selector list */}
              <div className="bg-slate-50 border border-slate-100 rounded-xl p-3 text-[11px] space-y-1.5 text-slate-650">
                <div className="font-bold text-slate-400 uppercase tracking-wider text-[9px] mb-1">Quick Select Demo Station</div>
                
                <div className="flex justify-between items-center pb-1 border-b border-slate-100">
                  <span>🚑 Ambulance Operator:</span>
                  <button 
                    type="button"
                    onClick={() => selectDemoRole('operator', 'ambulance@demo.com')}
                    className="text-indigo-600 hover:underline font-semibold cursor-pointer"
                  >
                    ambulance@demo.com
                  </button>
                </div>
                
                <div className="flex justify-between items-center pb-1 border-b border-slate-100">
                  <span>🏥 CityCare Admin:</span>
                  <button 
                    type="button"
                    onClick={() => selectDemoRole('admin', 'citycare@demo.com', 'city-hospital')}
                    className="text-emerald-600 hover:underline font-semibold cursor-pointer"
                  >
                    citycare@demo.com
                  </button>
                </div>

                <div className="flex justify-between items-center pb-1 border-b border-slate-100">
                  <span>🏥 Metro General Admin:</span>
                  <button 
                    type="button"
                    onClick={() => selectDemoRole('admin', 'metro@demo.com', 'metro-care')}
                    className="text-emerald-600 hover:underline font-semibold cursor-pointer"
                  >
                    metro@demo.com
                  </button>
                </div>

                <div className="flex justify-between items-center pb-1 border-b border-slate-100">
                  <span>🏥 Sunrise Admin:</span>
                  <button 
                    type="button"
                    onClick={() => selectDemoRole('admin', 'sunrise@demo.com', 'sunrise-hospital')}
                    className="text-emerald-600 hover:underline font-semibold cursor-pointer"
                  >
                    sunrise@demo.com
                  </button>
                </div>

                <div className="flex justify-between items-center pb-1 border-b border-slate-100">
                  <span>🏥 LifeLine Admin:</span>
                  <button 
                    type="button"
                    onClick={() => selectDemoRole('admin', 'lifeline@demo.com', 'lifeline-health')}
                    className="text-emerald-600 hover:underline font-semibold cursor-pointer"
                  >
                    lifeline@demo.com
                  </button>
                </div>

                <div className="flex justify-between items-center">
                  <span>🏥 Green Valley Admin:</span>
                  <button 
                    type="button"
                    onClick={() => selectDemoRole('admin', 'greenvalley@demo.com', 'green-valley')}
                    className="text-emerald-600 hover:underline font-semibold cursor-pointer"
                  >
                    greenvalley@demo.com
                  </button>
                </div>
              </div>

              <form onSubmit={handleLoginSubmit} autoComplete="off" className="space-y-4">
                
                {/* Role Selection */}
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Select Role</label>
                  <div className="grid grid-cols-2 gap-2 mb-3">
                    <button
                      type="button"
                      onClick={() => setSelectedRole('operator')}
                      className={`py-2 rounded-lg border text-center font-bold text-[10px] cursor-pointer transition ${
                        selectedRole === 'operator' 
                          ? 'border-indigo-500 bg-indigo-50 text-indigo-700 font-bold' 
                          : 'border-slate-200 text-slate-500 hover:bg-slate-50'
                      }`}
                    >
                      🚑 Ambulance Operator
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedRole('admin')}
                      className={`py-2 rounded-lg border text-center font-bold text-[10px] cursor-pointer transition ${
                        selectedRole === 'admin' 
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-700 font-bold' 
                          : 'border-slate-200 text-slate-500 hover:bg-slate-50'
                      }`}
                    >
                      🏥 Hospital Admin
                    </button>
                  </div>
                </div>

                {/* Hospital Selection dropdown if Hospital Admin */}
                {selectedRole === 'admin' && (
                  <div className="animate-fade-in-down mb-3">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Select Hospital</label>
                    <select
                      value={selectedHospital}
                      onChange={(e) => setSelectedHospital(e.target.value)}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-750 focus:outline-none"
                    >
                      <option value="city-hospital">CityCare Medical Center</option>
                      <option value="metro-care">Metro General Hospital</option>
                      <option value="sunrise-hospital">Sunrise Multispeciality Hospital</option>
                      <option value="lifeline-health">LifeLine Emergency Hospital</option>
                      <option value="green-valley">Green Valley Medical Center</option>
                    </select>
                  </div>
                )}

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Workstation Email</label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                      <Mail className="w-4 h-4" />
                    </span>
                    <input
                      type="email"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="operator@smartambulance.ai"
                      autoComplete="off"
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Secure Password</label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                      <Lock className="w-4 h-4" />
                    </span>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="••••••••"
                      autoComplete="new-password"
                      className="w-full pl-10 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-indigo-500"
                    />
                    <button
                      type="button"
                      onClick={togglePassword}
                      className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-650"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-550">
                  <label className="flex items-center space-x-2 cursor-pointer">
                    <input type="checkbox" className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500" defaultChecked />
                    <span>Remember workstation</span>
                  </label>
                </div>

                <button
                  type="submit"
                  className="w-full bg-[#0f172a] hover:bg-slate-800 text-white font-bold py-3 rounded-xl text-xs transition shadow-lg shadow-slate-900/10 cursor-pointer text-center"
                >
                  Login & Open Dashboard
                </button>
              </form>
            </div>
          )}

          {/* TAB 2: REGISTER PORTAL */}
          {activeTab === 'register' && (
            <div className="space-y-4">
              {showOtpScreen ? (
                <div className="space-y-4 animate-fade-in">
                  <div className="text-center">
                    <h3 className="text-lg font-extrabold text-slate-900">Enter Verification OTP</h3>
                    <p className="text-slate-400 text-[10px] mt-1">A verification code has been dispatched to your institutional email context.</p>
                  </div>

                  <form onSubmit={handleOtpVerifySubmit} className="space-y-4">
                    <div>
                      <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-1 text-center">Institutional OTP Code</label>
                      <input
                        type="text"
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value)}
                        placeholder="••••••"
                        maxLength={6}
                        className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-center tracking-widest focus:outline-none focus:border-indigo-500"
                      />
                    </div>

                    <div className="flex space-x-2">
                      <button
                        type="button"
                        onClick={() => setShowOtpScreen(false)}
                        className="w-1/3 bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold py-2.5 rounded-xl text-xs transition cursor-pointer text-center"
                      >
                        Back
                      </button>
                      <button
                        type="submit"
                        className="w-2/3 bg-[#0f172a] hover:bg-slate-800 text-white font-bold py-2.5 rounded-xl text-xs transition shadow-lg shadow-slate-900/10 cursor-pointer text-center"
                      >
                        Verify & Register
                      </button>
                    </div>
                  </form>
                </div>
              ) : (
                <>
                  <div className="text-center">
                    <h3 className="text-xl font-extrabold text-slate-900">Create Secure Account</h3>
                    <p className="text-slate-400 text-xs mt-1">Register dynamic workstation parameters</p>
                  </div>

                  <form onSubmit={handleRegisterSubmit} className="space-y-3">
                    
                    <div>
                      <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-1">Full Name</label>
                      <div className="relative">
                        <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                          <User className="w-4 h-4" />
                        </span>
                        <input
                          type="text"
                          value={regName}
                          onChange={(e) => setRegName(e.target.value)}
                          placeholder="John Doe"
                          className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-indigo-500"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-1">Email Address</label>
                      <div className="relative">
                        <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                          <Mail className="w-4 h-4" />
                        </span>
                        <input
                          type="email"
                          value={regEmail}
                          onChange={(e) => setRegEmail(e.target.value)}
                          placeholder="name@domain.com"
                          className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-indigo-500"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-1">Password</label>
                        <input
                          type="password"
                          value={regPassword}
                          onChange={(e) => setRegPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-indigo-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-1">Confirm Password</label>
                        <input
                          type="password"
                          value={regConfirmPassword}
                          onChange={(e) => setRegConfirmPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-indigo-500"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-1">Phone Number</label>
                      <div className="relative">
                        <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                          <Phone className="w-4 h-4" />
                        </span>
                        <input
                          type="text"
                          value={regPhone}
                          onChange={(e) => setRegPhone(e.target.value)}
                          placeholder="+91 98765 43210"
                          className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-indigo-500"
                        />
                      </div>
                    </div>

                    {/* Role Switcher */}
                    <div>
                      <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-1">Select Role</label>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setRegRole('operator')}
                          className={`py-2 rounded-lg border text-center font-bold text-[10px] cursor-pointer transition ${
                            regRole === 'operator' 
                              ? 'border-indigo-500 bg-indigo-50 text-indigo-700' 
                              : 'border-slate-200 text-slate-500 hover:bg-slate-50'
                          }`}
                        >
                          Ambulance Operator
                        </button>
                        <button
                          type="button"
                          onClick={() => setRegRole('admin')}
                          className={`py-2 rounded-lg border text-center font-bold text-[10px] cursor-pointer transition ${
                            regRole === 'admin' 
                              ? 'border-emerald-500 bg-emerald-50 text-emerald-700' 
                              : 'border-slate-200 text-slate-500 hover:bg-slate-50'
                          }`}
                        >
                          Hospital Admin
                        </button>
                      </div>
                    </div>

                    {/* Hospital Selection dropdown if Role is Admin */}
                    {regRole === 'admin' && (
                      <div className="animate-fade-in-down">
                        <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-1">Select Facility context</label>
                        <select
                          value={regHospitalId}
                          onChange={(e) => setRegHospitalId(e.target.value)}
                          className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none"
                        >
                          <option value="city-hospital">CityCare Medical Center</option>
                          <option value="metro-care">Metro General Hospital</option>
                          <option value="sunrise-hospital">Sunrise Multispeciality Hospital</option>
                          <option value="lifeline-health">LifeLine Emergency Hospital</option>
                          <option value="green-valley">Green Valley Medical Center</option>
                        </select>
                      </div>
                    )}

                    <button
                      type="submit"
                      className="w-full bg-[#0f172a] hover:bg-slate-800 text-white font-bold py-2.5 rounded-xl text-xs transition shadow-lg shadow-slate-900/10 cursor-pointer text-center mt-2"
                    >
                      Create Secure Workstation
                    </button>
                  </form>
                </>
              )}
            </div>
          )}

        </div>
      </div>
    </div>
  );
};
