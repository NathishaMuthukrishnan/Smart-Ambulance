const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const http = require('http');
const path = require('path');
const fs = require('fs');
const { Server } = require('socket.io');
require('dotenv').config();

const User = require('./models/User');
const Hospital = require('./models/Hospital');
const Emergency = require('./models/Emergency');
const Notification = require('./models/Notification');
const HospitalResource = require('./models/HospitalResource');
const AuditLog = require('./models/AuditLog');

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'smart_secret_token_2026';

// Disable mongoose buffering to prevent queries hanging when database is offline
mongoose.set('bufferCommands', false);

app.use(cors());
app.use(express.json());

// Create HTTP server wrapping express
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE']
  }
});

// Socket.IO Connection Handler
io.on('connection', (socket) => {
  console.log(`Socket client connected: ${socket.id}`);
  
  socket.on('join_hospital', (hospitalId) => {
    socket.join(hospitalId);
    console.log(`Socket ${socket.id} joined hospital room: ${hospitalId}`);
  });
  
  socket.on('disconnect', () => {
    console.log(`Socket client disconnected: ${socket.id}`);
  });
});

// Custom IP Rate Limiter
const requestStore = new Map();
function rateLimiter(limit, windowMs) {
  return (req, res, next) => {
    const ip = req.ip || req.headers['x-forwarded-for'] || 'default-ip';
    const now = Date.now();
    
    if (!requestStore.has(ip)) {
      requestStore.set(ip, []);
    }
    
    const timestamps = requestStore.get(ip).filter(t => now - t < windowMs);
    timestamps.push(now);
    requestStore.set(ip, timestamps);
    
    if (timestamps.length > limit) {
      return res.status(429).json({ error: 'Too many requests. Please try again later.' });
    }
    next();
  };
}

// In-Memory Temporary OTP Store
const otpStore = new Map();

// Approved Hospital Email Domain Mapping
const hospitalDomainMapping = {
  'city-hospital': ['citycare.com', 'demo.com'],
  'metro-care': ['metro.com', 'demo.com'],
  'sunrise-hospital': ['sunrise.com', 'demo.com'],
  'lifeline-health': ['lifeline.com', 'demo.com'],
  'green-valley': ['greenvalley.com', 'demo.com']
};

// Authentication Middleware
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required.' });
  }

  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired access token.' });
    }
    req.user = decoded; // decoded contains userId, name, role, hospitalId, email
    next();
  });
}

// ==========================================
// Database Connection
// ==========================================
async function connectDB() {
  try {
    let mongoUri = process.env.MONGODB_URI;
    if (!mongoUri) {
      console.log('No MONGODB_URI found. Starting MongoDB Memory Server...');
      const { MongoMemoryServer } = require('mongodb-memory-server');
      const mongoServer = await MongoMemoryServer.create();
      mongoUri = mongoServer.getUri();
      console.log(`MongoDB Memory Server active at: ${mongoUri}`);
    }
    await mongoose.connect(mongoUri);
    console.log('MongoDB connection established.');
    
    // Seed initial hospitals if empty
    await seedHospitals();
    // Seed initial ambulance account if empty
    await seedDemoAccounts();
  } catch (err) {
    console.error('Database connection failed:', err);
  }
}

connectDB();

// Middleware to prevent hanging API requests when database is offline
app.use((req, res, next) => {
  if (!req.path.startsWith('/api/') || req.path === '/api/health') {
    return next();
  }
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({
      error: 'Database connection failed. Running in offline/demo mode.',
      dbOffline: true
    });
  }
  next();
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  return res.json({
    status: 'ok',
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
  });
});

// ==========================================
// DB Seeding Functions
// ==========================================
const seedHospitalsList = [
  {
    id: 'city-hospital',
    name: 'CityCare Medical Center',
    distanceKm: 7.1,
    baseEtaMinutes: 10,
    trafficCondition: 'Moderate',
    icuBeds: { total: 12, available: 8, occupied: 4, reserved: 0 },
    ventilators: { total: 8, available: 5, occupied: 3, reserved: 0 },
    bloodBank: { 'O-': 8, 'A+': 24, 'B+': 18, 'AB+': 12, 'O+': 20, 'A-': 10, 'B-': 8, 'AB-': 6 },
    specialists: {
      available: 3,
      list: [
        { name: 'Dr. Sarah Jenkins', specialty: 'Trauma Surgeon', onDuty: true },
        { name: 'Dr. David Carter', specialty: 'Cardiologist', onDuty: true },
        { name: 'Dr. Elena Rostova', specialty: 'Emergency Physician', onDuty: true }
      ]
    },
    operationTheatres: { total: 4, available: 2, occupied: 2 },
    traumaCare: { available: true },
    occupancy: 33,
    status: 'available',
    predictions: { icu30m: 7, icu1h: 6, icu2h: 5, vent30m: 4, vent1h: 4, vent2h: 3 }
  },
  {
    id: 'metro-care',
    name: 'Metro General Hospital',
    distanceKm: 4.2,
    baseEtaMinutes: 6,
    trafficCondition: 'Light',
    icuBeds: { total: 10, available: 3, occupied: 7, reserved: 0 },
    ventilators: { total: 8, available: 0, occupied: 8, reserved: 0 },
    bloodBank: { 'O-': 0, 'A+': 8, 'B+': 10, 'AB+': 4, 'O+': 8, 'A-': 2, 'B-': 3, 'AB-': 1 },
    specialists: {
      available: 1,
      list: [
        { name: 'Dr. Alan Mercer', specialty: 'Emergency Physician', onDuty: true }
      ]
    },
    operationTheatres: { total: 2, available: 0, occupied: 2 },
    traumaCare: { available: false },
    occupancy: 70,
    status: 'limited',
    predictions: { icu30m: 2, icu1h: 1, icu2h: 2, vent30m: 0, vent1h: 0, vent2h: 0 }
  },
  {
    id: 'sunrise-hospital',
    name: 'Sunrise Multispeciality Hospital',
    distanceKm: 9.3,
    baseEtaMinutes: 15,
    trafficCondition: 'Heavy',
    icuBeds: { total: 20, available: 10, occupied: 10, reserved: 0 },
    ventilators: { total: 15, available: 4, occupied: 11, reserved: 0 },
    bloodBank: { 'O-': 5, 'A+': 32, 'B+': 28, 'AB+': 14, 'O+': 25, 'A-': 12, 'B-': 10, 'AB-': 8 },
    specialists: {
      available: 5,
      list: [
        { name: 'Dr. Marcus Vance', specialty: 'Trauma Surgeon', onDuty: true },
        { name: 'Dr. Lisa Wong', specialty: 'Neurosurgeon', onDuty: true },
        { name: 'Dr. Raj Patel', specialty: 'Cardiologist', onDuty: true }
      ]
    },
    operationTheatres: { total: 6, available: 3, occupied: 3 },
    traumaCare: { available: true },
    occupancy: 50,
    status: 'available',
    predictions: { icu30m: 9, icu1h: 9, icu2h: 10, vent30m: 4, vent1h: 3, vent2h: 4 }
  },
  {
    id: 'lifeline-health',
    name: 'LifeLine Emergency Hospital',
    distanceKm: 6.0,
    baseEtaMinutes: 9,
    trafficCondition: 'Moderate',
    icuBeds: { total: 12, available: 2, occupied: 10, reserved: 0 },
    ventilators: { total: 8, available: 1, occupied: 7, reserved: 0 },
    bloodBank: { 'O-': 2, 'A+': 15, 'B+': 12, 'AB+': 8, 'O+': 18, 'A-': 4, 'B-': 5, 'AB-': 2 },
    specialists: {
      available: 2,
      list: [
        { name: 'Dr. John Doe', specialty: 'Cardiologist', onDuty: true },
        { name: 'Dr. Jane Smith', specialty: 'Emergency Physician', onDuty: true }
      ]
    },
    operationTheatres: { total: 3, available: 1, occupied: 2 },
    traumaCare: { available: true },
    occupancy: 83,
    status: 'limited',
    predictions: { icu30m: 1, icu1h: 1, icu2h: 2, vent30m: 1, vent1h: 0, vent2h: 1 }
  },
  {
    id: 'green-valley',
    name: 'Green Valley Medical Center',
    distanceKm: 11.2,
    baseEtaMinutes: 18,
    trafficCondition: 'Light',
    icuBeds: { total: 15, available: 8, occupied: 7, reserved: 0 },
    ventilators: { total: 10, available: 4, occupied: 6, reserved: 0 },
    bloodBank: { 'O-': 4, 'A+': 18, 'B+': 15, 'AB+': 10, 'O+': 22, 'A-': 6, 'B-': 5, 'AB-': 4 },
    specialists: {
      available: 2,
      list: [
        { name: 'Dr. Sarah Smith', specialty: 'Anesthesiologist', onDuty: true },
        { name: 'Dr. Elena Rostova', specialty: 'Emergency Physician', onDuty: true }
      ]
    },
    operationTheatres: { total: 4, available: 2, occupied: 2 },
    traumaCare: { available: false },
    occupancy: 46,
    status: 'available',
    predictions: { icu30m: 7, icu1h: 6, icu2h: 8, vent30m: 3, vent1h: 2, vent2h: 3 }
  }
];

async function seedHospitals() {
  const count = await Hospital.countDocuments();
  if (count === 0) {
    console.log('Seeding hospitals list into database...');
    await Hospital.insertMany(seedHospitalsList);
  }
  
  // Seed HospitalResource mirroring
  const resourceCount = await HospitalResource.countDocuments();
  if (resourceCount === 0) {
    console.log('Seeding hospital resources mirroring into database...');
    const list = await Hospital.find({});
    for (const h of list) {
      await HospitalResource.create({
        hospitalId: h.id,
        icuBeds: h.icuBeds,
        ventilators: h.ventilators,
        bloodBank: h.bloodBank,
        specialists: h.specialists.list,
        operationTheatres: h.operationTheatres,
        traumaCare: h.traumaCare
      });
    }
  }
}

async function seedDemoAccounts() {
  const count = await User.countDocuments();
  if (count === 0) {
    console.log('Seeding demo accounts into database...');
    const hashedPw = await bcrypt.hash('demo123', 10);
    
    // Ambulance Operator
    await User.create({
      name: 'Ambulance Operator TN-38',
      email: 'ambulance@demo.com',
      password: hashedPw,
      role: 'operator',
      phone: '9876543210'
    });

    // Hospital Admins
    const hospMapping = [
      { email: 'citycare@demo.com', id: 'city-hospital', name: 'CityCare Admin' },
      { email: 'metro@demo.com', id: 'metro-care', name: 'Metro Admin' },
      { email: 'sunrise@demo.com', id: 'sunrise-hospital', name: 'Sunrise Admin' },
      { email: 'lifeline@demo.com', id: 'lifeline-health', name: 'LifeLine Admin' },
      { email: 'greenvalley@demo.com', id: 'green-valley', name: 'Green Valley Admin' }
    ];

    for (const h of hospMapping) {
      await User.create({
        name: h.name,
        email: h.email,
        password: hashedPw,
        role: 'admin',
        hospitalId: h.id,
        phone: '9876543211'
      });
    }
  }
}

// ==========================================
// REST APIs Routing
// ==========================================

// --- Auth Routes ---

// Register OTP Route (Simulated SMTP OTP generation)
app.post('/api/auth/register-otp', rateLimiter(5, 60000), async (req, res) => {
  const { email, hospitalId, role } = req.body;

  if (!email || !role) {
    return res.status(400).json({ error: 'Email and role are required.' });
  }

  // Domain verification for Hospital Admins
  if (role === 'admin') {
    if (!hospitalId) {
      return res.status(400).json({ error: 'Select hospital contexts for Admin registrations.' });
    }
    const domain = email.split('@')[1];
    const approvedDomains = hospitalDomainMapping[hospitalId];
    if (!approvedDomains || !approvedDomains.includes(domain)) {
      return res.status(400).json({
        error: `Institutional email required. Domain must match approved hospital domains (e.g. @citycare.com or @demo.com for CityCare Admin).`
      });
    }
  }

  // Generate 6-digit OTP
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  otpStore.set(email, { otp, timestamp: Date.now() });

  // Print generated code to console
  console.log(`\n==================================================`);
  console.log(`[SMTP SIMULATOR] Registration OTP for ${email}:`);
  console.log(`👉 CODE: ${otp} (Master code: 123456 is also accepted)`);
  console.log(`==================================================\n`);

  return res.json({ message: 'Verification OTP code generated and logged to console.' });
});

// Register User
app.post('/api/auth/register', rateLimiter(5, 60000), async (req, res) => {
  const { name, email, password, role, hospitalId, phone, otp } = req.body;
  
  if (!name || !email || !password || !role) {
    return res.status(400).json({ error: 'Please enter all required fields.' });
  }

  try {
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ error: 'User with this email already exists.' });
    }

    if (role === 'admin') {
      if (!hospitalId) {
        return res.status(400).json({ error: 'Hospital Admin registration requires selecting a hospital.' });
      }
      
      // OTP Verification
      if (!otp) {
        return res.status(400).json({ error: 'Verification OTP is required for Hospital Admins.' });
      }
      const record = otpStore.get(email);
      const isMasterCode = otp === '123456';
      
      if (!isMasterCode && (!record || record.otp !== otp || Date.now() - record.timestamp > 300000)) {
        return res.status(400).json({ error: 'Invalid or expired Verification OTP.' });
      }
      
      // Clear OTP
      otpStore.delete(email);
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      role,
      hospitalId: role === 'admin' ? hospitalId : null,
      phone: phone || ''
    });

    // Create Audit Log
    await AuditLog.create({
      user: { name, email },
      hospitalId: role === 'admin' ? hospitalId : null,
      action: 'REGISTER',
      newValue: { role, hospitalId, phone }
    });

    return res.status(201).json({ message: 'Registration successful' });
  } catch (err) {
    console.error('Registration failed:', err);
    return res.status(500).json({ error: 'Internal server registration error.' });
  }
});

// Login User
app.post('/api/auth/login', rateLimiter(10, 60000), async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Please enter both email and password.' });
  }

  try {
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ error: 'Invalid email or password' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ error: 'Invalid email or password' });
    }

    const token = jwt.sign(
      { userId: user._id, name: user.name, role: user.role, hospitalId: user.hospitalId, email: user.email },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    // Create Audit Log
    await AuditLog.create({
      user: { name: user.name, email: user.email },
      hospitalId: user.role === 'admin' ? user.hospitalId : null,
      action: 'LOGIN'
    });

    return res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        hospitalId: user.hospitalId,
        phone: user.phone
      }
    });
  } catch (err) {
    console.error('Login failed:', err);
    return res.status(500).json({ error: 'Internal server login error.' });
  }
});

// Logout endpoint
app.post('/api/auth/logout', authenticateToken, async (req, res) => {
  try {
    await AuditLog.create({
      user: { name: req.user.name || 'User', email: req.user.email },
      hospitalId: req.user.hospitalId,
      action: 'LOGOUT'
    });
    return res.json({ success: true });
  } catch (err) {
    console.error('Logout log failed:', err);
    return res.status(500).json({ error: 'Failed to record logout log.' });
  }
});

// Get Audit Logs
app.get('/api/audit-logs', authenticateToken, async (req, res) => {
  try {
    const { hospitalId, role } = req.query;
    const query = {};
    
    // Security check: Admins can only see their own hospital audit logs
    if (req.user.role === 'admin') {
      query.hospitalId = req.user.hospitalId;
    } else if (req.user.role === 'operator') {
      // Operator can query logs
      if (hospitalId) {
        query.hospitalId = hospitalId;
      }
    }

    const list = await AuditLog.find(query).sort({ timestamp: -1 }).limit(50);
    return res.json(list);
  } catch (err) {
    console.error('Audit logs query failed:', err);
    return res.status(500).json({ error: 'Failed to retrieve audit log trail.' });
  }
});

// --- Hospitals Routes ---
app.get('/api/hospitals', async (req, res) => {
  try {
    const list = await Hospital.find({});
    return res.json(list);
  } catch (err) {
    return res.status(500).json({ error: 'Failed to retrieve hospitals.' });
  }
});

app.get('/api/hospitals/:id', async (req, res) => {
  try {
    const h = await Hospital.findOne({ id: req.params.id });
    if (!h) return res.status(404).json({ error: 'Hospital not found.' });
    return res.json(h);
  } catch (err) {
    return res.status(500).json({ error: 'Failed to retrieve hospital detail.' });
  }
});

// Update Resources Route
app.put('/api/hospitals/:id/resources', authenticateToken, async (req, res) => {
  const { id } = req.params;
  const updates = req.body;

  // Security check: Hospital A must never modify Hospital B
  if (req.user.role === 'admin' && req.user.hospitalId !== id) {
    return res.status(403).json({ error: 'Access denied. You can only modify your own hospital resources.' });
  }

  // Data Validation
  if (updates.icuBeds) {
    const { total, occupied, reserved } = updates.icuBeds;
    if (total < 0 || occupied < 0 || reserved < 0) {
      return res.status(400).json({ error: 'Resource counts cannot be negative.' });
    }
    if (occupied + reserved > total) {
      return res.status(400).json({ error: 'Occupied + Reserved beds cannot exceed total beds.' });
    }
  }
  if (updates.ventilators) {
    const { total, occupied, reserved } = updates.ventilators;
    if (total < 0 || occupied < 0 || reserved < 0) {
      return res.status(400).json({ error: 'Resource counts cannot be negative.' });
    }
    if (occupied + reserved > total) {
      return res.status(400).json({ error: 'Occupied + Reserved ventilators cannot exceed total ventilators.' });
    }
  }
  if (updates.operationTheatres) {
    const { total, occupied } = updates.operationTheatres;
    if (total < 0 || occupied < 0) {
      return res.status(400).json({ error: 'Resource counts cannot be negative.' });
    }
    if (occupied > total) {
      return res.status(400).json({ error: 'Occupied theatres cannot exceed total theatres.' });
    }
  }

  try {
    const h = await Hospital.findOne({ id });
    if (!h) return res.status(404).json({ error: 'Hospital not found.' });

    const oldIcuBeds = { ...h.icuBeds };
    const oldVentilators = { ...h.ventilators };
    const oldOperationTheatres = { ...h.operationTheatres };
    const oldTraumaCare = { ...h.traumaCare };
    const oldBloodBank = h.bloodBank ? new Map(h.bloodBank) : new Map();
    const oldSpecialists = h.specialists ? [...h.specialists.list] : [];

    // Merging deep updates
    if (updates.icuBeds) {
      h.icuBeds = { ...h.icuBeds, ...updates.icuBeds };
      // Sync availability
      h.icuBeds.available = Math.max(h.icuBeds.total - h.icuBeds.occupied - h.icuBeds.reserved, 0);
      h.occupancy = Math.round((h.icuBeds.occupied / h.icuBeds.total) * 100);
      h.status = h.icuBeds.available === 0 ? 'full' : h.icuBeds.available < 3 ? 'limited' : 'available';
    }
    if (updates.ventilators) {
      h.ventilators = { ...h.ventilators, ...updates.ventilators };
      h.ventilators.available = Math.max(h.ventilators.total - h.ventilators.occupied - h.ventilators.reserved, 0);
    }
    if (updates.operationTheatres) {
      h.operationTheatres = { ...h.operationTheatres, ...updates.operationTheatres };
      h.operationTheatres.available = Math.max(h.operationTheatres.total - h.operationTheatres.occupied, 0);
    }
    if (updates.traumaCare) {
      h.traumaCare = { ...h.traumaCare, ...updates.traumaCare };
    }
    if (updates.bloodBank) {
      h.bloodBank = updates.bloodBank;
    }
    if (updates.specialists) {
      h.specialists.list = updates.specialists.list || h.specialists.list;
      h.specialists.available = h.specialists.list.filter(s => s.onDuty).length;
    }

    h.lastUpdated = new Date().toLocaleTimeString();
    await h.save();

    // Mirror updates in HospitalResource collection
    let hr = await HospitalResource.findOne({ hospitalId: id });
    if (!hr) {
      hr = new HospitalResource({ hospitalId: id });
    }
    hr.icuBeds = h.icuBeds;
    hr.ventilators = h.ventilators;
    hr.bloodBank = h.bloodBank;
    hr.specialists = h.specialists.list;
    hr.operationTheatres = h.operationTheatres;
    hr.traumaCare = h.traumaCare;
    hr.lastUpdated = new Date();
    await hr.save();

    // Audit Log Creation
    await AuditLog.create({
      user: { name: req.user.name || 'Admin', email: req.user.email },
      hospitalId: id,
      action: 'RESOURCE_UPDATED',
      oldValue: {
        icuBeds: oldIcuBeds,
        ventilators: oldVentilators,
        operationTheatres: oldOperationTheatres,
        traumaCare: oldTraumaCare,
        bloodBank: Object.fromEntries(oldBloodBank),
        specialists: oldSpecialists
      },
      newValue: {
        icuBeds: h.icuBeds,
        ventilators: h.ventilators,
        operationTheatres: h.operationTheatres,
        traumaCare: h.traumaCare,
        bloodBank: updates.bloodBank || Object.fromEntries(h.bloodBank),
        specialists: h.specialists.list
      }
    });

    // Broadcast update via Socket.IO
    io.emit('hospital_resources_updated', { hospitalId: id, hospital: h });

    // Trigger Notification
    const notifId = Math.random().toString(36).substring(7);
    const notif = await Notification.create({
      id: notifId,
      type: 'info',
      message: `Hospital Resources updated for ${h.name}. Recalculating active matches...`,
      role: 'operator'
    });
    io.emit('notification_created', notif);

    return res.json({ message: 'Resources saved successfully', hospital: h });
  } catch (err) {
    console.error('Failed to update resources:', err);
    return res.status(500).json({ error: 'Failed to update hospital resources.' });
  }
});

// --- Emergencies & Dispatches Routes ---
let globalAlertState = null; // Memory state for active alerts

app.get('/api/emergencies', async (req, res) => {
  try {
    const list = await Emergency.find({}).sort({ createdAt: -1 });
    return res.json(list);
  } catch (err) {
    return res.status(500).json({ error: 'Failed to get emergencies.' });
  }
});

app.post('/api/emergencies/create', async (req, res) => {
  const { patient } = req.body;
  if (!patient) return res.status(400).json({ error: 'Patient data is required.' });

  try {
    // Delete any active idle/searching case
    await Emergency.deleteMany({ status: { $in: ['idle', 'searching'] } });
    
    const emergencyId = 'INC-' + Math.floor(1000 + Math.random() * 9000);
    const em = await Emergency.create({
      id: emergencyId,
      status: 'searching',
      patient,
      lastActivity: 'AI platform calculating matching ranks...'
    });

    // Create Audit Log
    await AuditLog.create({
      user: { name: 'Ambulance Operator TN-38', email: 'ambulance@demo.com' },
      hospitalId: null,
      action: 'EMERGENCY_CREATED',
      newValue: em
    });

    // Notify Operator
    const notif = await Notification.create({
      id: Math.random().toString(36).substring(7),
      type: 'info',
      message: `Emergency Intake logged. Launching compatibility evaluation.`,
      role: 'operator'
    });
    io.emit('notification_created', notif);
    
    // Broadcast active emergency change
    io.emit('emergency_updated', em);

    globalAlertState = null;

    return res.status(201).json(em);
  } catch (err) {
    console.error('Failed to create emergency:', err);
    return res.status(500).json({ error: 'Failed to process intake requirements.' });
  }
});

app.post('/api/emergencies/accept', async (req, res) => {
  const { hospitalId, eta, distance } = req.body;
  if (!hospitalId) return res.status(400).json({ error: 'Hospital ID is required.' });

  try {
    const em = await Emergency.findOne({ status: 'searching' });
    if (!em) return res.status(400).json({ error: 'No active incident is in searching phase.' });

    em.status = 'en_route';
    em.destination = hospitalId;
    em.eta = eta;
    em.routeProgress = 0;
    em.lastActivity = `En route - ETA: ${eta} mins`;
    await em.save();

    // Trigger hospital incoming alert state
    globalAlertState = {
      active: true,
      ambulanceId: 'TN-38-AB-1234',
      severity: em.patient.severity,
      eta: eta,
      requirements: em.patient.requirements,
      confirmed: false
    };

    const targetH = await Hospital.findOne({ id: hospitalId });
    const name = targetH ? targetH.name : 'Selected Hospital';

    // Create Audit Log
    await AuditLog.create({
      user: { name: 'Hospital Admin', email: `${hospitalId}@demo.com` },
      hospitalId,
      action: 'EMERGENCY_ACCEPTED',
      newValue: { hospitalId, eta, distance }
    });

    // Operator Notification
    const notifO = await Notification.create({
      id: Math.random().toString(36).substring(7),
      type: 'route',
      message: `Ambulance dispatched to ${name}. Route navigation activated.`,
      role: 'operator'
    });
    io.emit('notification_created', notifO);

    // Hospital Admin Notification
    const notifA = await Notification.create({
      id: Math.random().toString(36).substring(7),
      type: 'alert',
      message: `🚨 Critical trauma patient routing to your station. ETA: ${eta} mins. Prepare resources!`,
      role: 'admin',
      hospitalId
    });
    io.emit('notification_created', notifA);

    // Broadcast updates
    io.emit('emergency_updated', { emergency: em, alert: globalAlertState });

    return res.json({ emergency: em, alert: globalAlertState });
  } catch (err) {
    console.error('Accept failed:', err);
    return res.status(500).json({ error: 'Failed to dispatch ambulance.' });
  }
});

app.post('/api/emergencies/prepare', async (req, res) => {
  try {
    const em = await Emergency.findOne({ status: 'en_route' });
    if (!em) return res.status(400).json({ error: 'No en route ambulance found.' });

    const hospitalId = em.destination;
    const h = await Hospital.findOne({ id: hospitalId });
    if (!h) return res.status(404).json({ error: 'Target hospital not found.' });

    const oldIcuBeds = { ...h.icuBeds.toObject() };
    const oldVentilators = { ...h.ventilators.toObject() };

    // Decrement available resources and move them to reserved count
    const reqs = em.patient.requirements;
    if (reqs.icu && h.icuBeds.available > 0) {
      h.icuBeds.available -= 1;
      h.icuBeds.reserved += 1;
    }
    if (reqs.ventilator && h.ventilators.available > 0) {
      h.ventilators.available -= 1;
      h.ventilators.reserved += 1;
    }
    h.lastUpdated = new Date().toLocaleTimeString();
    await h.save();

    // Mirror Hospital Resource update
    let hr = await HospitalResource.findOne({ hospitalId });
    if (hr) {
      hr.icuBeds = h.icuBeds;
      hr.ventilators = h.ventilators;
      hr.lastUpdated = new Date();
      await hr.save();
    }

    if (globalAlertState) {
      globalAlertState.confirmed = true;
    }

    // Create Audit Log
    await AuditLog.create({
      user: { name: 'Hospital Admin', email: `${hospitalId}@demo.com` },
      hospitalId,
      action: 'RESOURCE_RESERVED',
      oldValue: { icuBeds: oldIcuBeds, ventilators: oldVentilators },
      newValue: { icuBeds: h.icuBeds, ventilators: h.ventilators }
    });

    // Hospital Notification
    const notifA = await Notification.create({
      id: Math.random().toString(36).substring(7),
      type: 'success',
      message: `Patient accepted. Beds and equipment reserved. Preparing surgery theatres.`,
      role: 'admin',
      hospitalId
    });
    io.emit('notification_created', notifA);

    // Operator Notification
    const notifO = await Notification.create({
      id: Math.random().toString(36).substring(7),
      type: 'success',
      message: `🟢 HOSPITAL CONFIRMED: ${h.name} is ready and has reserved emergency equipment.`,
      role: 'operator'
    });
    io.emit('notification_created', notifO);

    // Broadcast updates
    io.emit('emergency_updated', { emergency: em, alert: globalAlertState });
    io.emit('hospital_resources_updated', { hospitalId, hospital: h });

    return res.json({ success: true, alert: globalAlertState });
  } catch (err) {
    console.error('Prepare resources failed:', err);
    return res.status(500).json({ error: 'Failed to reserve resources.' });
  }
});

app.post('/api/emergencies/cancel', async (req, res) => {
  try {
    const em = await Emergency.findOne({ status: { $in: ['searching', 'en_route', 'arrived'] } });
    if (!em) return res.status(400).json({ error: 'No active incident found.' });

    // Release reservations if it was accepted
    if (em.status === 'en_route' && globalAlertState && globalAlertState.confirmed && em.destination) {
      const h = await Hospital.findOne({ id: em.destination });
      if (h) {
        const reqs = em.patient.requirements;
        if (reqs.icu && h.icuBeds.reserved > 0) {
          h.icuBeds.reserved -= 1;
          h.icuBeds.available += 1;
        }
        if (reqs.ventilator && h.ventilators.reserved > 0) {
          h.ventilators.reserved -= 1;
          h.ventilators.available += 1;
        }
        h.lastUpdated = new Date().toLocaleTimeString();
        await h.save();

        // Mirror Hospital Resource update
        let hr = await HospitalResource.findOne({ hospitalId: em.destination });
        if (hr) {
          hr.icuBeds = h.icuBeds;
          hr.ventilators = h.ventilators;
          hr.lastUpdated = new Date();
          await hr.save();
        }
        
        io.emit('hospital_resources_updated', { hospitalId: em.destination, hospital: h });
      }
    }

    // Log Cancel Notification
    const notifO = await Notification.create({
      id: Math.random().toString(36).substring(7),
      type: 'info',
      message: `Emergency incident cancelled. Ambulance standby status restored.`,
      role: 'operator'
    });
    io.emit('notification_created', notifO);

    if (em.destination) {
      const notifA = await Notification.create({
        id: Math.random().toString(36).substring(7),
        type: 'warning',
        message: `Ambulance dispatch cancelled by coordinator. Resources released.`,
        role: 'admin',
        hospitalId: em.destination
      });
      io.emit('notification_created', notifA);
    }

    await Emergency.deleteMany({ id: em.id });
    globalAlertState = null;

    // Broadcast change
    io.emit('emergency_updated', null);

    return res.json({ success: true });
  } catch (err) {
    console.error('Cancel incident failed:', err);
    return res.status(500).json({ error: 'Failed to cancel incident.' });
  }
});

app.post('/api/emergencies/tick', async (req, res) => {
  try {
    const em = await Emergency.findOne({ status: 'en_route' });
    if (!em) return res.json({ active: false });

    const nextProgress = Math.min(em.routeProgress + 20, 100);
    const nextEta = Math.max(Math.round(em.eta * (1 - nextProgress / 100)), 0);

    em.routeProgress = nextProgress;
    em.eta = nextEta;
    
    if (nextProgress === 100) {
      em.status = 'arrived';
      em.lastActivity = 'Arrived at destination. Handover in progress.';
      
      // Update resources: Move reserved to occupied
      const h = await Hospital.findOne({ id: em.destination });
      if (h) {
        const reqs = em.patient.requirements;
        if (reqs.icu) {
          h.icuBeds.reserved = Math.max(h.icuBeds.reserved - 1, 0);
          h.icuBeds.occupied += 1;
        }
        if (reqs.ventilator) {
          h.ventilators.reserved = Math.max(h.ventilators.reserved - 1, 0);
          h.ventilators.occupied += 1;
        }
        h.lastUpdated = new Date().toLocaleTimeString();
        await h.save();

        // Mirror Hospital Resource update
        let hr = await HospitalResource.findOne({ hospitalId: em.destination });
        if (hr) {
          hr.icuBeds = h.icuBeds;
          hr.ventilators = h.ventilators;
          hr.lastUpdated = new Date();
          await hr.save();
        }

        io.emit('hospital_resources_updated', { hospitalId: em.destination, hospital: h });
      }

      const notifO = await Notification.create({
        id: Math.random().toString(36).substring(7),
        type: 'success',
        message: `# PATIENT ARRIVED: Ambulance handover complete. # EMERGENCY RESOURCES READY.`,
        role: 'operator'
      });
      io.emit('notification_created', notifO);

      if (em.destination) {
        const notifA = await Notification.create({
          id: Math.random().toString(36).substring(7),
          type: 'success',
          message: `Ambulance TN-38 has arrived. Patient transferred. Handover complete.`,
          role: 'admin',
          hospitalId: em.destination
        });
        io.emit('notification_created', notifA);
      }
    } else {
      em.lastActivity = `Transit navigation: ${nextProgress}% complete (ETA: ${nextEta} mins)`;
    }

    await em.save();
    
    // Broadcast active emergency change
    io.emit('emergency_updated', { emergency: em, alert: globalAlertState });

    return res.json({ active: true, emergency: em });
  } catch (err) {
    console.error('Tick route simulation failed:', err);
    return res.status(500).json({ error: 'Failed to progress route tick.' });
  }
});

app.get('/api/emergencies/alert', (req, res) => {
  return res.json(globalAlertState);
});

// --- Notifications Routes ---
app.get('/api/notifications', async (req, res) => {
  const { role, hospitalId } = req.query;
  if (!role) return res.status(400).json({ error: 'Role query parameter is required.' });

  try {
    const query = { role };
    if (role === 'admin' && hospitalId) {
      query.hospitalId = hospitalId;
    }
    const list = await Notification.find(query).sort({ createdAt: -1 }).limit(30);
    return res.json(list);
  } catch (err) {
    return res.status(500).json({ error: 'Failed to retrieve notifications.' });
  }
});

app.post('/api/notifications/clear', async (req, res) => {
  const { role, hospitalId } = req.body;
  try {
    const query = { role };
    if (role === 'admin' && hospitalId) query.hospitalId = hospitalId;
    await Notification.deleteMany(query);
    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to clear notifications.' });
  }
});

// Serve built React frontend and SPA fallback on the same origin
const distPath = path.resolve(__dirname, '../dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api/') || req.path.startsWith('/socket.io')) {
      return next();
    }
    return res.sendFile(path.join(distPath, 'index.html'));
  });
}

// Server listener wrapping Express with socket HTTP server
server.listen(PORT, () => {
  console.log(`SmartAmbulance.AI Unified App running at: http://localhost:${PORT}`);
});
