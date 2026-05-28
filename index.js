
import app from './app.js';
import { connectDB } from './db.js';
import cron from 'node-cron';
import { fetchAndSaveJobs } from './jobFetcher.js';
import { deleteOldJobs } from './jobCleaner.js';
import 'dotenv/config';

// Cron jobs
cron.schedule('0 9 * * 1,3,5', async () => {
  console.log('Monday/Wednesday/Friday 9 AM: Auto-fetching jobs...');
  await fetchAndSaveJobs();
});

cron.schedule('0 0 * * *', async () => {
  console.log('🧹 Daily midnight: Cleaning old jobs...');
  await deleteOldJobs();
});

console.log('✅ Job scheduler started in index.js');

connectDB();

app.listen(process.env.PORT, () => {
  console.log(`server is running on port: ${process.env.PORT}`);
});


// import express from 'express';
// import cors from 'cors';
// import bodyParser from 'body-parser';
// import 'dotenv/config';
// import { connectDB } from './db.js';
// import routesForApp from './Routes.js';
// // import http from 'http';
// // import { Server } from 'socket.io';
// // import passport from './middleware/linkedInAuth.js';
// import passport from './middleware/googleAuth.js';
// import { User } from './Models/userModel.js';
// import { Profile } from './Models/userprofile.js';
// import session from 'express-session';
// import jwt from "jsonwebtoken"
// import axios from "axios";
// import cron from 'node-cron';
// import { fetchAndSaveJobs } from './jobFetcher.js';
// import { deleteOldJobs } from './jobCleaner.js';



// const SECRET_KEY = "SECRET";
// const app = express();

// function isLoggedIn(req,res,next){
//   console.log('rest')
//   !req.user ? next(): res.sendStatus(401);
  
//   }



// app.use(bodyParser.json({ limit: '10mb' }));
// app.use(bodyParser.urlencoded({ limit: '10mb', extended: true }));
// app.use(cors());
// app.use(express.json());


// app.use(session({
//   secret: 'keyboard cat',
//   resave: false,
//   saveUninitialized: true,
// }));


// //initializa passport and use it to manage sessions
// app.use(passport.initialize());
// app.use(passport.session());

// app.get('/', (req, res) => {
//   res.send('Welcome to Node Babel');
//   console.log("running");
// });



// // Monday, Wednesday, Friday ko 9 AM job fetch
// cron.schedule('0 9 * * 1,3,5', async () => {
//   console.log(' Monday/Wednesday/Friday 9 AM: Auto-fetching jobs...');
//   await fetchAndSaveJobs();
// });

// // Daily midnight cleanup
// cron.schedule('0 0 * * *', async () => {
//   console.log('🧹 Daily midnight: Cleaning old jobs...');
//   await deleteOldJobs();
// });

// console.log('✅ Job scheduler started in index.js');


// // In your Express backend (authRoutes.js)
// app.post('/sync-user', async (req, res) => {
//   try {
//     const { email, name, provider, accessToken } = req.body;
//     const [firstName, ...lastName] = name.split(' ');

//     // Check if user exists
//     let user = await User.findOne({ email });

//     if (!user) {
//       // Create new user
//       user = await new User({
//         email,
//         firstName,
//         lastName: lastName.join(' '),
//         displayName: name,
//         [`${provider}Id`]: req.user?.sub,
//         [`${provider}AccessToken`]: accessToken
//       }).save();
//     }

//     // Generate token for frontend
//     const token = jwt.sign(
//       { id: user._id, email: user.email },
//       SECRET_KEY,
//       { expiresIn: '24h' }
//     );

//     res.json({ token, user });
//   } catch (error) {
//     console.error('Sync error:', error);
//     res.status(500).json({ error: 'Internal server error' });
//   }
// });

// app.post('/auth/social-login', async (req, res) => {
//   try {
//     const { provider, accessToken, user: socialUser } = req.body;

//     // Verify access token with provider
//     let verifiedProfile;
//     try {
//       if (provider === 'google') {
//         const { data } = await axios.get(
//           'https://www.googleapis.com/oauth2/v3/userinfo',
//           { headers: { Authorization: `Bearer ${accessToken}` } }
//         );
//         verifiedProfile = data;
//       } else if (provider === 'linkedin') {
//         const { data } = await axios.get(
//           'https://api.linkedin.com/v2/userinfo',
//           { headers: { Authorization: `Bearer ${accessToken}` } }
//         );
//         verifiedProfile = data;
//       }
//     } catch (error) {
//       console.error('Token verification failed:', error);
//       return res.status(401).json({ success: false, error: 'Invalid token' });
//     }

//     // Find or create user
//     const user = await User.findOneAndUpdate(
//       { email: verifiedProfile?.email || socialUser.email },
//       {
//         $set: {
//           [`${provider}Id`]: verifiedProfile?.sub || socialUser.id,
//           name: verifiedProfile?.name || socialUser.name,
//           email: verifiedProfile?.email || socialUser.email,
//           profilePicture: verifiedProfile?.picture || socialUser.image,
//           [`${provider}AccessToken`]: accessToken,
//           lastLogin: new Date(),
//         },
//       },
//       { upsert: true, new: true }
//     );

//     // Generate JWT token
//     const token = jwt.sign(
//       {
//         id: user._id,
//         email: user.email,
//         name: user.name,
//       },
//       process.env.JWT_SECRET,
//       { expiresIn: '7d' }
//     );

//     res.json({ 
//       success: true, 
//       token, 
//       user: {
//         _id: user._id,
//         email: user.email,
//         name: user.name,
//         profilePicture: user.profilePicture
//       }
//     });
//   } catch (error) {
//     console.error('Social login error:', error);
//     res.status(500).json({ 
//       success: false, 
//       error: error.message,
//       message: 'Authentication failed'
//     });
//   }
// });

// //  app.post('/auth/social-login', async (req, res) => {
// //   try {
// //     const { provider, accessToken, user: socialUser } = req.body;

// //     // Verify the social token (optional but recommended)
// //     let verifiedProfile;
// //     if (provider === 'google') {
// //       const { data } = await axios.get(
// //         `https://www.googleapis.com/oauth2/v3/userinfo?access_token=${accessToken}`
// //       );
// //       verifiedProfile = data;
// //     } else if (provider === 'linkedin') {
// //       const { data } = await axios.get('https://api.linkedin.com/v2/userinfo', {
// //         headers: { Authorization: `Bearer ${accessToken}` },
// //       });
// //       verifiedProfile = data;
// //     }

// //     // Find or create user
// //     const user = await User.findOneAndUpdate(
// //       { email: socialUser.email },
// //       {
// //         $set: {
// //           [`${provider}Id`]: socialUser.id,
// //           name: socialUser.name,
// //           email: socialUser.email,
// //           profilePicture: socialUser.image,
// //           [`${provider}AccessToken`]: accessToken,
// //         },
// //       },
// //       { upsert: true, new: true }
// //     );

// //     // Generate JWT token
// //     const token = jwt.sign(
// //       {
// //         id: user._id,
// //         email: user.email,
// //         name: user.name,
// //       },
// //       process.env.JWT_SECRET,
// //       { expiresIn: '7d' }
// //     );

// //     res.json({ success: true, token, user });
// //   } catch (error) {
// //     console.error('Social login error:', error);
// //     res.status(500).json({ success: false, error: error.message });
// //   }
// // });


// // In your backend routes
// // app.post('/auth/social-login', async (req, res) => {
// //   try {
// //     const { provider, accessToken, user: socialUser } = req.body;

// //     // Verify the social token (optional but recommended)
// //     let verifiedProfile;
// //     if (provider === 'google') {
// //       const { data } = await axios.get(
// //         `https://www.googleapis.com/oauth2/v3/userinfo?access_token=${accessToken}`
// //       );
// //       verifiedProfile = data;
// //     } else if (provider === 'linkedin') {
// //       const { data } = await axios.get('https://api.linkedin.com/v2/userinfo', {
// //         headers: { Authorization: `Bearer ${accessToken}` },
// //       });
// //       verifiedProfile = data;
// //     }

// //     // Find or create user
// //     const user = await User.findOneAndUpdate(
// //       { email: socialUser.email },
// //       {
// //         $set: {
// //           [`${provider}Id`]: socialUser.id,
// //           name: socialUser.name,
// //           email: socialUser.email,
// //           profilePicture: socialUser.image,
// //           [`${provider}AccessToken`]: accessToken,
// //         },
// //       },
// //       { upsert: true, new: true }
// //     );

// //     // Generate JWT token
// //     const token = jwt.sign(
// //       {
// //         id: user._id,
// //         email: user.email,
// //         name: user.name,
// //       },
// //       process.env.JWT_SECRET,
// //       { expiresIn: '7d' }
// //     );

// //     res.json({ success: true, token, user });
// //   } catch (error) {
// //     console.error('Social login error:', error);
// //     res.status(500).json({ success: false, error: error.message });
// //   }
// // });







// app.get('/auth/linkedin', (req, res) => {
//   const clientID = process.env.LINKEDIN_CLIENT_ID;
//   const redirectUri = 'https://br-backend-server.vercel.app/auth/linkedin/callback';
//   const scope = 'openid email profile'; // OpenID and basic profile scopes
//   // const state = Math.random().toString(36).substring(7); // CSRF protection

//   // req.session.state = state;  // Store the state in session
//   const authUrl = `https://www.linkedin.com/oauth/v2/authorization?response_type=code&client_id=${clientID}&redirect_uri=${redirectUri}&scope=${scope}`;
  
//   res.redirect(authUrl);
// });




// // app.get('/auth/linkedin/callback', async (req, res) => {
// //   try {
// //     const code = req.query.code;
// //     const clientID = process.env.LINKEDIN_CLIENT_ID;
// //     const clientSecret = process.env.LINKEDIN_CLIENT_SECRET;
// //     const redirectUri = 'https://bimrely-frontend-nextjs.vercel.app/api/auth/callback/linkedin';

// //     // Exchange code for access token
// //     const tokenUrl = 'https://www.linkedin.com/oauth/v2/accessToken';
// //     const tokenParams = new URLSearchParams({
// //       grant_type: 'authorization_code',
// //       code: code,
// //       redirect_uri: redirectUri,
// //       client_id: clientID,
// //       client_secret: clientSecret
// //     });

// //     const response = await axios.post(tokenUrl, tokenParams.toString(), {
// //       headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
// //     });

// //     const accessToken = response.data.access_token;
// //     const profile = await getLinkedInUserProfile(accessToken);
// //     const user = await saveUserProfile(profile, accessToken);

// //     // Generate JWT Token
// //     const token = jwt.sign({ id: user._id, email: user.email }, SECRET_KEY, {
// //       expiresIn: '1h',
// //     });

// //     // Return user data instead of redirecting
// //     res.json({
// //       _id: user._id,
// //       displayName: user.displayName,
// //       email: user.email,
// //       token: token,
// //     });
// //   } catch (error) {
// //     console.error('Error during authentication:', error);
// //     res.status(500).send('Error during authentication');
// //   }
// // });


// app.post('/auth/linkedin/callback', async (req, res) => {
//   try {
//     const authHeader = req.headers['authorization'];
//     const accessToken = authHeader && authHeader.split(' ')[1];
    
//     if (!accessToken) {
//       return res.status(401).json({ error: 'Unauthorized' });
//     }

//     // Get LinkedIn profile
//     const profileResponse = await axios.get('https://api.linkedin.com/v2/userinfo', {
//       headers: {
//         'Authorization': `Bearer ${accessToken}`
//       }
//     });
    
//     const linkedInProfile = profileResponse.data;
    
//     // 1. Create or update User
//     const user = await User.findOneAndUpdate(
//       { linkedinId: linkedInProfile.sub },
//       {
//         linkedinId: linkedInProfile.sub,
//         displayName: linkedInProfile.name,
//         email: linkedInProfile.email,
//         firstName: linkedInProfile.given_name,
//         lastName: linkedInProfile.family_name,
//         authProvider: 'linkedin',
//         isVerified: true
//       },
//       { upsert: true, new: true }
//     );

//     // 2. Create or update Profile for the user
//     const profileData = {
//       userId: user._id,
//       firstName: linkedInProfile.given_name,
//       lastName: linkedInProfile.family_name,
//       displayName: linkedInProfile.name,
//       email: linkedInProfile.email,
//       // profilePicture: linkedInProfile.picture || '',
//       // socialLinks: {
//       //   linkedin: `https://linkedin.com/in/${linkedInProfile.sub}`
//       // },
//       // bio: '',
//       // headline: ''
//     };

//     const profile = await Profile.findOneAndUpdate(
//       { userId: user._id },
//       profileData,
//       { upsert: true, new: true }
//     );

//     // Generate JWT token
//     const token = jwt.sign(
//       { 
//         id: user._id, 
//         email: user.email,
//         profileId: profile._id 
//       }, 
//       SECRET_KEY, 
//       { expiresIn: '24h' }
//     );

//     res.json({
//       _id: user._id,
//       displayName: user.displayName,
//       email: user.email,
//       token: token,
//       profile: {
//         id: profile._id,
//         firstName: profile.firstName,
//         lastName: profile.lastName,
//         displayName: profile.displayName
//       }
//     });
    
//   } catch (error) {
//     console.error('LinkedIn callback error:', error);
//     res.status(500).json({ 
//       error: 'Authentication failed',
//       details: error.message 
//     });
//   }
// });




// // // Fetch the user's LinkedIn profile
// async function getLinkedInUserProfile(accessToken) {
//   const profileUrl = 'https://api.linkedin.com/v2/userinfo';
//   try {
//     const response = await axios.get(profileUrl, {
//       headers: { 'Authorization': `Bearer ${accessToken}` }
//     });
//     return response.data;
//   } catch (error) {
//     console.error('Error fetching LinkedIn profile:', error);
//     throw error;
//   }
// }

// async function saveUserProfile(profile, accessToken) {
//   console.log("Profile data:", profile);

//   const userData = {
//     linkedinId: profile.sub, // Use 'sub' instead of 'id'
//     displayName: profile.name,
//     email: profile.email,
//     firstName: profile.given_name,
//     lastName: profile.family_name,
//     accessToken,
//   };

//   try {
//     // Check if the user already exists in the database
//     let user = await User.findOne({ linkedinId: profile.sub }); // Query using 'sub'

//     if (user) {
//       // If user exists, update their profile information
//       user.firstName = userData.firstName;
//       user.lastName = userData.lastName;
//       user.displayName = userData.displayName;
//       user.email = userData.email;
//       user.accessToken = userData.accessToken;

//       const updatedUser = await user.save();
//       console.log("User updated:", updatedUser);

//       // Update the associated profile if it exists
//       await Profile.findOneAndUpdate(
//         { userId: updatedUser._id },
//         {
//           firstName: userData.firstName,
//           lastName: userData.lastName,
//         },
//         { new: true, upsert: true } // Create if it doesn't exist
//       );

//       console.log("Profile updated for user:", updatedUser._id);
//       return updatedUser;
//     } else {
//       // If user doesn't exist, create a new user
//       const newUser = new User(userData);
//       const savedUser = await newUser.save();
//       console.log("New user saved:", savedUser);

//       // Create an associated profile for the new user
//       const profileData = {
//         userId: savedUser._id,
//         firstName: userData.firstName,
//         lastName: userData.lastName,
//       };

//       const newProfile = await new Profile(profileData).save();
//       console.log("Profile created for new user:", savedUser._id);

//       return savedUser;
//     }
//   } catch (error) {
//     console.error("Error saving user profile:", error);
//     throw error;
//   }
// }





// app.get('/api/login', passport.authenticate('google', { scope: ['email','profile'] }));



// app.get(
//   '/auth/google/callback',
//   passport.authenticate('google', { 
//     failureRedirect: `${process.env.FRONTEND_URL}/login`,
//     session: false 
//   }),
//   async (req, res) => {
//     try {
//       const user = req.user;
//       const token = jwt.sign(
//         { id: user._id, email: user.email }, 
//         SECRET_KEY, 
//         { expiresIn: '1h' }
//       );

//       // Secure cookie settings for production
//       const cookieOptions = {
//         httpOnly: true,
//         secure: process.env.NODE_ENV === 'production',
//         sameSite: 'strict',
//         maxAge: 3600000 // 1 hour
//       };

//       res.cookie('token', token, cookieOptions);
//       res.redirect(`https://bimrely-frontend-nextjs.vercel.app/auth/google/callback?token=${encodeURIComponent(token)}&user=${user._id}`);
//     } catch (error) {
//       console.error('Google callback error:', error);
//       res.redirect(`${process.env.FRONTEND_URL}/login?error=auth_failed`);
//     }
//   }
// );

// // In your backend routes
// app.post('/auth/social-login', async (req, res) => {
//   try {
//     const { provider, accessToken, user: socialUser } = req.body;

//     // Verify the social token (optional but recommended)
//     let verifiedProfile;
//     if (provider === 'google') {
//       const { data } = await axios.get(
//         `https://www.googleapis.com/oauth2/v3/userinfo?access_token=${accessToken}`
//       );
//       verifiedProfile = data;
//     } else if (provider === 'linkedin') {
//       const { data } = await axios.get('https://api.linkedin.com/v2/userinfo', {
//         headers: { Authorization: `Bearer ${accessToken}` },
//       });
//       verifiedProfile = data;
//     }

//     // Find or create user
//     const user = await User.findOneAndUpdate(
//       { email: socialUser.email },
//       {
//         $set: {
//           [`${provider}Id`]: socialUser.id,
//           name: socialUser.name,
//           email: socialUser.email,
//           profilePicture: socialUser.image,
//           [`${provider}AccessToken`]: accessToken,
//         },
//       },
//       { upsert: true, new: true }
//     );

//     // Generate JWT token
//     const token = jwt.sign(
//       {
//         id: user._id,
//         email: user.email,
//         name: user.name,
//       },
//       process.env.JWT_SECRET,
//       { expiresIn: '7d' }
//     );

//     res.json({ success: true, token, user });
//   } catch (error) {
//     console.error('Social login error:', error);
//     res.status(500).json({ success: false, error: error.message });
//   }
// });




// app.get('/protected', isLoggedIn,async(req, res) => {
  
  
//   // const {firstName} = req.body;

//   // console.log(firstName);
//   const data = await User.find();
//   console.log(data)
//   res.send(data);
// });


// routesForApp(app);

// connectDB();



// app.listen(process.env.PORT, () => {
//   console.log(`server is running on port: ${process.env.PORT}`);
// });
