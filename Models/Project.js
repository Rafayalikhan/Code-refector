// models/Project.js
import mongoose from 'mongoose';

const projectSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    default: ''
  },
  client: {
    type: String,
    default: ''
  },
  type: {
    type: String,
    default: 'Architecture'
  },
  year: {
    type: String,
    default: ''
  },
  location: {
    type: String,
    default: ''
  },
  features: [{
    type: String,
    trim: true
  }],
  images: [{
    type: String
  }],
  source_url: {
    type: String,
    required: true,
    unique: true
  },
  website: {
    type: String,
    required: true
  },
  status: {
    type: String,
    enum: ['active', 'inactive'],
    default: 'active'
  },
  lastScraped: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Indexes for performance
projectSchema.index({ source_url: 1 }, { unique: true });
projectSchema.index({ website: 1 });
projectSchema.index({ lastScraped: 1 });

export const Project = mongoose.model('Project', projectSchema);