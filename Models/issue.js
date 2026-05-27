import mongoose, { Schema } from 'mongoose';


export const files = new Schema({
    name: String,
    fileInfo: Object,
    fileBucket: String,
    fileKey: String,
    location: String,
    contentType: String,
    added: { type: Date, default: Date.now },
});




const CommentSchema = new Schema({
  commentAuthor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Profile",
},
  userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
  },
  text: String,
  firstName: String,
  lastName: String,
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





const IssueSchema = new Schema({
  firstName:String,
  lastName:String,
    text:String,
  
    likes: { type: Number, default: 0 },
    shares: { type: Number, default: 0 },
    comments: [CommentSchema],
    file:{
      type: String, // Store the URL or file path of the profile picture
      default: '',

    },
    createdAt: { type: Date, default: Date.now },
    author: { 
      type: Schema.Types.ObjectId, 
      ref: 'Profile'  // Reference the Profile model, not User
    },

    likedBy: [
      {
        userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        firstName: String,
        lastName: String,
      },
    ],
     
    userId:{
        type: mongoose.Schema.Types.ObjectId,
        ref:"User",
        
    }

});


IssueSchema.index({ userId: 1 });
IssueSchema.index({ createdAt: -1 });
IssueSchema.index({ userId: 1, createdAt: -1 });



export const Issue = mongoose.model('Issue', IssueSchema);