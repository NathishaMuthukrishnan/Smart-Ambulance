const mongoose = require('mongoose');

const HospitalResourceSchema = new mongoose.Schema({
  hospitalId: {
    type: String,
    required: true,
    unique: true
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
  specialists: [{
    name: { type: String, required: true },
    specialty: { type: String, required: true },
    onDuty: { type: Boolean, default: false }
  }],
  operationTheatres: {
    total: { type: Number, default: 0 },
    available: { type: Number, default: 0 },
    occupied: { type: Number, default: 0 }
  },
  traumaCare: {
    available: { type: Boolean, default: false }
  },
  lastUpdated: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('HospitalResource', HospitalResourceSchema);
