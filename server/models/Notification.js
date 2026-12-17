const mongoose = require('mongoose');

const NotificationSchema = new mongoose.Schema({
  id: {
    type: String,
    required: true,
    unique: true
  },
  type: {
    type: String,
    enum: ['info', 'success', 'warning', 'alert', 'route'],
    required: true
  },
  message: {
    type: String,
    required: true
  },
  timestamp: {
    type: String,
    default: () => new Date().toLocaleTimeString()
  },
  read: {
    type: Boolean,
    default: false
  },
  role: {
    type: String,
    enum: ['operator', 'admin'],
    required: true
  },
  hospitalId: {
    type: String,
    default: null
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Notification', NotificationSchema);
