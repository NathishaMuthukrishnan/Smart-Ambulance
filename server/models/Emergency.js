const mongoose = require('mongoose');

const EmergencySchema = new mongoose.Schema({
  id: {
    type: String,
    required: true,
    unique: true
  },
  status: {
    type: String,
    enum: ['idle', 'searching', 'en_route', 'arrived'],
    default: 'idle'
  },
  patient: {
    condition: { type: String, required: true },
    severity: { type: String, enum: ['critical', 'high', 'moderate'], required: true },
    age: { type: Number, required: true },
    requirements: {
      icu: { type: Boolean, default: false },
      ventilator: { type: Boolean, default: false },
      bloodGroup: { type: String, default: 'Not Required' },
      specialist: { type: String, default: 'None' },
      ot: { type: Boolean, default: false },
      trauma: { type: Boolean, default: false }
    }
  },
  destination: {
    type: String,
    default: null
  },
  eta: {
    type: Number,
    default: null
  },
  routeProgress: {
    type: Number,
    default: 0
  },
  lastActivity: {
    type: String,
    default: 'Incident logged'
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Emergency', EmergencySchema);
