// models/ScrapingLog.js
import mongoose from 'mongoose';

const scrapingLogSchema = new mongoose.Schema({
  website: {
    type: String,
    required: true
  },
  status: {
    type: String,
    enum: ['success', 'failed', 'partial'],
    required: true
  },
  projectsFound: {
    type: Number,
    default: 0
  },
  projectsAdded: {
    type: Number,
    default: 0
  },
  error: {
    type: String
  },
  duration: {
    type: Number // in milliseconds
  },
  timestamp: {
    type: Date,
    default: Date.now
  }
});

export const ScrapingLog = mongoose.model('ScrapingLog', scrapingLogSchema);