import mongoose from 'mongoose';



const { Schema } = mongoose;

const notificationSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
   triggeredBy: { type: Schema.Types.ObjectId, ref: 'User' },
  type: {
    type: String,
    required: true,
    enum: ['like', 'comment', 'reply', 'share' ,'mention','issue'] // Add all possible notification types here
  },

  mentions: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Profile",  // References the profiles of mentioned users
    },
  ],
  
  article: { type: Schema.Types.ObjectId, ref: 'Article', },
  job:{ type: Schema.Types.ObjectId, ref: 'Job', },
  learn:{type: Schema.Types.ObjectId, ref: 'Learn',},
  issue:{ type: Schema.Types.ObjectId, ref: 'Issue', },
  comment: { type: Schema.Types.ObjectId, ref: 'Comment' },
  reply: { type: Schema.Types.ObjectId, ref: 'Reply' },
  message: { type: String, required: true },
  isRead: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
});

notificationSchema.index({ user: 1, createdAt: -1 }); // Most important
notificationSchema.index({ user: 1, isRead: 1 });      // Unread count
notificationSchema.index({ triggeredBy: 1 });

const Notification = mongoose.model('Notification', notificationSchema);

export default Notification;
