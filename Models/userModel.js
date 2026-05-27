import mongoose, { Schema } from 'mongoose';

const UserSchema = new Schema({
    firstName: String,
    lastName: String,
    // email: { type: String, lowercase: true ,},
      email: { 
    type: String, 
    required: true, 
    unique: true,
    index: true,   // 👈 yeh add karo
  },
    googleId: String,
    linkedinId:String,
    displayName: String,
    // position:String,
    // education:String,
    role: { type: String, default: 'user' },
    // password: String,
      password: { 
    type: String, 
    required: true 
  },
   
 profile: { 
    type: Schema.Types.ObjectId, 
    ref: 'Profile'  
  },
   
    resetPasswordToken: {
        type: String,
        default: null,
      },
      resetPasswordTokenExpires: {
        type: Date,
        default: null,
      }, 
  

      accessToken: String, 




});
// 👇 Compound index
UserSchema.index({ email: 1 });
UserSchema.index({ role: 1 });

export const User = mongoose.model('User', UserSchema);