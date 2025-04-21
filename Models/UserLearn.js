import mongoose, { Schema } from 'mongoose';



const CommentSchema = new Schema({
  commentAuthor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Profile",
},
   userId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: "Profile"  // Reference to the Profile model, not User
  },
  text: String,
  // firstName: String,
  // lastName: String,
  likes: { type: Number, default: 0 },
  // likedBy: [{ type: Schema.Types.ObjectId, ref: 'User' }],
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
        ref: "Profile",  // References the profiles of mentioned users
      },
    ],

  added: { type: Date, default: Date.now }
});






const UserLearnSchema = new mongoose.Schema({
  text: String,
  file: {
    type: String,
    required: true
  },
  likes: { type: Number, default: 0 },
  shares: { type: Number, default: 0 },
  comments: [CommentSchema], // Reuse your existing CommentSchema
  createdAt: { type: Date, default: Date.now },
  author: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Profile'
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User"
  },
  likedBy: [
    {
      userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      firstName: String,
      lastName: String,
    },
  ],
}, { timestamps: true });

export const UserLearn = mongoose.model('UserLearn', UserLearnSchema);