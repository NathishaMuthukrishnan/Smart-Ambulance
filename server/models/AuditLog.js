const mongoose = require('mongoose');

const AuditLogSchema = new mongoose.Schema({
  user: {
    name: { type: String, required: true },
    email: { type: String, required: true }
  },
  hospitalId: {
    type: String,
    default: null
  },
  action: {
    type: String,
    enum: ['LOGIN', 'REGISTER', 'RESOURCE_UPDATED', 'EMERGENCY_CREATED', 'EMERGENCY_ACCEPTED', 'RESOURCE_RESERVED', 'LOGOUT'],
    required: true
  },
  oldValue: {
    type: mongoose.Schema.Types.Mixed,
    default: null
  },
  newValue: {
    type: mongoose.Schema.Types.Mixed,
    default: null
  },
  timestamp: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('AuditLog', AuditLogSchema);
