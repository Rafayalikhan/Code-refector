import mongoose, { Schema } from 'mongoose';



const experienceSchema = new mongoose.Schema({
  company: { type: String, required: true },
  position: { type: String, required: true },
  startDate: { type: Date, required: true }, // Ensure this is a Date
  endDate: { type: Date, required: true },   // Ensure this is a Date
});

const educationSchema = new mongoose.Schema({
  institution: { type: String, required: true },
  degree: { type: String, required: true },
  startDate: { type: Date, required: true }, // Ensure this is a Date
  endDate: { type: Date, required: true },   // Ensure this is a Date
});





const ProfileSchema = new Schema ({



        firstName:String,
        lastName:String,
        designation: String,
        company: String,
        location: String,


        experience: [experienceSchema],
        education: [educationSchema],
   

        sharedJobs: [{
          type: mongoose.Schema.Types.ObjectId,
          ref: 'Job'
        }],


        sharedIssues: [{
          type: mongoose.Schema.Types.ObjectId,
          ref: 'Issue'
        }],

        
        sharedArticles: [{
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Article'
          }],



          sharedLearns: [{
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Learn'
          }],

         


        userId:{
            type: mongoose.Schema.Types.ObjectId,
            ref:'User',
        }
      ,
    

      profilePicture: {
        type: String, // Store the URL or file path of the profile picture
        default: '', // You can set a default profile picture if you want
      },
    });


ProfileSchema.index({ userId: 1 }, { unique: true }); // Most queried field
ProfileSchema.index({ firstName: 1, lastName: 1 });
    export const Profile = mongoose.model('Profile', ProfileSchema);

