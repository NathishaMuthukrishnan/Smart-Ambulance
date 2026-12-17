const mongoose = require('mongoose');

const HospitalSchema = new mongoose.Schema({
  id: {
    type: String,
    required: true,
    unique: true
  },
  name: {
    type: String,
    required: true
  },
  distanceKm: {
    type: Number,
    required: true
  },
  baseEtaMinutes: {
    type: Number,
    required: true
  },
  trafficCondition: {
    type: String,
    enum: ['Light', 'Moderate', 'Heavy'],
    default: 'Moderate'
  },
  icuBeds: {
    total: { type: Number, default: 0 },
    available: { type: Number, default: 0 },
    occupied: { type: Number, default: 0 },
    reserved: { type: Number, default: 0 }
  },
  ventilators: {
    total: { type: Number, default: 0 },
    available: { type: Number, default: 0 },
    occupied: { type: Number, default: 0 },
    reserved: { type: Number, default: 0 }
  },
  bloodBank: {
    type: Map,
    of: Number,
    default: {}
  },
  specialists: {
    available: { type: Number, default: 0 },
    list: [{
      name: { type: String, required: true },
      specialty: { type: String, required: true },
      onDuty: { type: Boolean, default: false }
    }]
  },
  operationTheatres: {
    total: { type: Number, default: 0 },
    available: { type: Number, default: 0 },
    occupied: { type: Number, default: 0 }
  },
  traumaCare: {
    available: { type: Boolean, default: false }
  },
  occupancy: {
    type: Number,
    default: 0
  },
  status: {
    type: String,
    enum: ['available', 'limited', 'full'],
    default: 'available'
  },
  predictions: {
    icu30m: { type: Number, default: 0 },
    icu1h: { type: Number, default: 0 },
    icu2h: { type: Number, default: 0 },
    vent30m: { type: Number, default: 0 },
    vent1h: { type: Number, default: 0 },
    vent2h: { type: Number, default: 0 }
  },
  lastUpdated: {
    type: String,
    default: () => new Date().toLocaleTimeString()
  }
});

module.exports = mongoose.model('Hospital', HospitalSchema);
