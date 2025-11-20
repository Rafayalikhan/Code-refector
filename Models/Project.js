
// models/Project.js
import mongoose from 'mongoose';
// models/Project.js - Updated CommentSchema
const CommentSchema = new mongoose.Schema({
  commentAuthor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Profile",
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
  },
  text: String,
  // REMOVE these direct fields - rely on populated data only
  // firstName: String,
  // lastName: String,
  likes: { type: Number, default: 0 },
  likedBy: [
    {
      userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      firstName: String,
      lastName: String,
    },
  ],
  mentions: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Profile",
    },
  ],
  added: { type: Date, default: Date.now }
});

// const CommentSchema = new mongoose.Schema({
//   commentAuthor: {
//     type: mongoose.Schema.Types.ObjectId,
//     ref: "Profile",
//   },
//   userId: {
//     type: mongoose.Schema.Types.ObjectId,
//     ref: "User",
//   },
//   text: String,
//   firstName: String,
//   lastName: String,
//   likes: { type: Number, default: 0 },
//   likedBy: [
//     {
//       userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
//       firstName: String,
//       lastName: String,
//     },
//   ],
//   mentions: [
//     {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: "Profile",
//     },
//   ],
//   added: { type: Date, default: Date.now }
// });

const projectSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Project title is required'],
    trim: true,
    maxlength: [200, 'Title cannot exceed 200 characters']
  },
  description: {
    type: String,
    default: '',
    maxlength: [1000, 'Description cannot exceed 1000 characters']
  },
  client: {
    type: String,
    default: '',
    trim: true
  },
  type: {
    type: String,
    default: 'Architecture',
    enum: [
      'Architecture',
      'Architecture & Design', // Yeh add karein
      'Interior Design', 
      'Landscape Architecture',
      'Urban Design',
      'Commercial',
      'Residential',
      'Industrial',
      'Institutional',
      'Healthcare',
      'Hospitality',
      'Retail',
      'Mixed Use',
      'Sustainable Design',
      'Renovation',
      'New Construction'
    ]
  },
  year: {
    type: String,
    default: '',
    validate: {
      validator: function(v) {
        return !v || /^\d{4}$/.test(v);
      },
      message: 'Year must be a valid 4-digit year'
    }
  },
  location: {
    type: String,
    default: '',
    trim: true
  },
  features: [{
    type: String,
    trim: true,
    maxlength: [50, 'Feature cannot exceed 50 characters']
  }],
  images: [{
    type: String,
    validate: {
      validator: function(v) {
        return !v || /^https?:\/\/.+\..+/.test(v);
      },
      message: 'Please provide a valid image URL'
    }
  }],
  source_url: {
    type: String,
    required: [true, 'Source URL is required'],
    unique: true,
    validate: {
      validator: function(v) {
        return /^https?:\/\/.+\..+/.test(v);
      },
      message: 'Please provide a valid source URL'
    }
  },
  website: {
    type: String,
    required: [true, 'Website name is required'],
    trim: true
  },
  
  // Social Features
  likes: { 
    type: Number, 
    default: 0 
  },
  shares: { 
    type: Number, 
    default: 0 
  },
  comments: [CommentSchema],
  
  likedBy: [
    {
      userId: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'User' 
      },
      firstName: String,
      lastName: String,
    },
  ],
  
  // Original fields
  status: {
    type: String,
    enum: ['active', 'inactive'],
    default: 'active'
  },
  lastScraped: {
    type: Date,
    default: Date.now
  },
  
  // Author information
  author: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Profile'
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
  },
  firstName: String,
  lastName: String,
  
}, {
  timestamps: true
});

// Indexes for performance
projectSchema.index({ source_url: 1 }, { unique: true });
projectSchema.index({ website: 1 });
projectSchema.index({ lastScraped: 1 });
projectSchema.index({ status: 1 });
projectSchema.index({ type: 1 });
projectSchema.index({ 'likedBy.userId': 1 });
projectSchema.index({ 'comments._id': 1 });

export const Project = mongoose.model('Project', projectSchema);




// // models/Project.js
// import mongoose from 'mongoose';






// const CommentSchema = new Schema({
//   commentAuthor: {
//     type: mongoose.Schema.Types.ObjectId,
//     ref: "Profile",
// },
//   userId: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: "User",
//   },
//   text: String,
//   firstName: String,
//   lastName: String,
//   likes: { type: Number, default: 0 },
//   // likedBy: [{ type: Schema.Types.ObjectId, ref: 'User' }],
//   likedBy: [
//       {
//       userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
//         firstName: String,
//         lastName: String,
//       },
//     ],
//     mentions: [
//       {
//         type: mongoose.Schema.Types.ObjectId,
//         ref: "Profile",  // References the profiles of mentioned users
//       },
//     ],
//   added: { type: Date, default: Date.now }
// });






// const projectSchema = new mongoose.Schema({


// likes: { type: Number, default: 0 },
//     shares: { type: Number, default: 0 },
//     comments: [CommentSchema],
//     file:{
//       type: String, // Store the URL or file path of the profile picture
//       default: '',

//     },
//     createdAt: { type: Date, default: Date.now },
//     author: { 
//       type: Schema.Types.ObjectId, 
//       ref: 'Profile'  // Reference the Profile model, not User
//     },

//     likedBy: [
//       {
//         userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
//         firstName: String,
//         lastName: String,
//       },
//     ],
     
//     userId:{
//         type: mongoose.Schema.Types.ObjectId,
//         ref:"User",
        
//     },



//   title: {
//     type: String,
//     required: true,
//     trim: true
//   },
//   description: {
//     type: String,
//     default: ''
//   },
//   client: {
//     type: String,
//     default: ''
//   },
//   type: {
//     type: String,
//     default: 'Architecture'
//   },
//   year: {
//     type: String,
//     default: ''
//   },
//   location: {
//     type: String,
//     default: ''
//   },
//   features: [{
//     type: String,
//     trim: true
//   }],
//   images: [{
//     type: String
//   }],
//   source_url: {
//     type: String,
//     required: true,
//     unique: true
//   },
//   website: {
//     type: String,
//     required: true
//   },
//   status: {
//     type: String,
//     enum: ['active', 'inactive'],
//     default: 'active'
//   },
//   lastScraped: {
//     type: Date,
//     default: Date.now
//   }
// }, {
//   timestamps: true
// });

// // Indexes for performance
// projectSchema.index({ source_url: 1 }, { unique: true });
// projectSchema.index({ website: 1 });
// projectSchema.index({ lastScraped: 1 });

// export const Project = mongoose.model('Project', projectSchema);