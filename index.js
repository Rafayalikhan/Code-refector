import express from 'express';
import cors from 'cors';
import bodyParser from 'body-parser';
import 'dotenv/config';
import { connectDB } from './db.js';
import routesForApp from './Routes.js';
// import http from 'http';
// import { Server } from 'socket.io';
// import passport from './middleware/linkedInAuth.js';
import passport from './middleware/googleAuth.js';
import { User } from './Models/userModel.js';
import { Profile } from './Models/userprofile.js';
import session from 'express-session';
import jwt from "jsonwebtoken"
// import axios from "axios";
import cron from 'node-cron';
import { fetchAndSaveJobs } from './jobFetcher.js';
import { deleteOldJobs } from './jobCleaner.js';
// import client from '../BR_Backend_server/axios-config.js'
// import axios from "axios";
import httpAdapter from "axios/lib/adapters/http.js";


const SECRET_KEY = "SECRET";
const app = express();

function isLoggedIn(req,res,next){
  console.log('rest')
  !req.user ? next(): res.sendStatus(401);
  
  }

// const server = http.createServer(app);
// const io = new Server(server, {
//   cors: {
//     origin: "https://frontend-jh2ijters-bimrelys-projects.vercel.app/", //
//     methods: ["GET", "POST","PUT"]
//   }
// });

app.use(bodyParser.json({ limit: '10mb' }));
app.use(bodyParser.urlencoded({ limit: '10mb', extended: true }));
app.use(cors());
app.use(express.json());


app.use(session({
  secret: 'keyboard cat',
  resave: false,
  saveUninitialized: true,
}));


//initializa passport and use it to manage sessions
app.use(passport.initialize());
app.use(passport.session());

app.get('/', (req, res) => {
  res.send('Welcome to Node Babel');
  console.log("running");
});



// Monday, Wednesday, Friday ko 9 AM job fetch
cron.schedule('0 9 * * 1,3,5', async () => {
  console.log(' Monday/Wednesday/Friday 9 AM: Auto-fetching jobs...');
  await fetchAndSaveJobs();
});

// Daily midnight cleanup
cron.schedule('0 0 * * *', async () => {
  console.log('🧹 Daily midnight: Cleaning old jobs...');
  await deleteOldJobs();
});

console.log('✅ Job scheduler started in index.js');


// In your Express backend (authRoutes.js)
app.post('/sync-user', async (req, res) => {
  try {
    const { email, name, provider, accessToken } = req.body;
    const [firstName, ...lastName] = name.split(' ');

    // Check if user exists
    let user = await User.findOne({ email });

    if (!user) {
      // Create new user
      user = await new User({
        email,
        firstName,
        lastName: lastName.join(' '),
        displayName: name,
        [`${provider}Id`]: req.user?.sub,
        [`${provider}AccessToken`]: accessToken
      }).save();
    }

    // Generate token for frontend
    const token = jwt.sign(
      { id: user._id, email: user.email },
      SECRET_KEY,
      { expiresIn: '24h' }
    );

    res.json({ token, user });
  } catch (error) {
    console.error('Sync error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.post('/auth/social-login', async (req, res) => {
  try {
    const { provider, accessToken, user: socialUser } = req.body;

    // Verify access token with provider
    let verifiedProfile;
    try {
      if (provider === 'google') {
        const { data } = await httpAdapter.get(
          'https://www.googleapis.com/oauth2/v3/userinfo',
          { headers: { Authorization: `Bearer ${accessToken}` } }
        );
        verifiedProfile = data;
      } else if (provider === 'linkedin') {
        const { data } = await httpAdapter.get(
          'https://api.linkedin.com/v2/userinfo',
          { headers: { Authorization: `Bearer ${accessToken}` } }
        );
        verifiedProfile = data;
      }
    } catch (error) {
      console.error('Token verification failed:', error);
      return res.status(401).json({ success: false, error: 'Invalid token' });
    }

    // Find or create user
    const user = await User.findOneAndUpdate(
      { email: verifiedProfile?.email || socialUser.email },
      {
        $set: {
          [`${provider}Id`]: verifiedProfile?.sub || socialUser.id,
          name: verifiedProfile?.name || socialUser.name,
          email: verifiedProfile?.email || socialUser.email,
          profilePicture: verifiedProfile?.picture || socialUser.image,
          [`${provider}AccessToken`]: accessToken,
          lastLogin: new Date(),
        },
      },
      { upsert: true, new: true }
    );

    // Generate JWT token
    const token = jwt.sign(
      {
        id: user._id,
        email: user.email,
        name: user.name,
      },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({ 
      success: true, 
      token, 
      user: {
        _id: user._id,
        email: user.email,
        name: user.name,
        profilePicture: user.profilePicture
      }
    });
  } catch (error) {
    console.error('Social login error:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message,
      message: 'Authentication failed'
    });
  }
});

//  app.post('/auth/social-login', async (req, res) => {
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


// In your backend routes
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







app.get('/auth/linkedin', (req, res) => {
  const clientID = '786qjd4hbvjdov';
  const redirectUri = 'https://br-backend-server.vercel.app/auth/linkedin/callback';
  const scope = 'openid email profile'; // OpenID and basic profile scopes
  // const state = Math.random().toString(36).substring(7); // CSRF protection

  // req.session.state = state;  // Store the state in session
  const authUrl = `https://www.linkedin.com/oauth/v2/authorization?response_type=code&client_id=${clientID}&redirect_uri=${redirectUri}&scope=${scope}`;
  
  res.redirect(authUrl);
});




// app.get('/auth/linkedin/callback', async (req, res) => {
//   try {
//     const code = req.query.code;
//     const clientID = '78wp5tgmqcpdlc';
//     const clientSecret = 'WPL_AP1.CRuOmRS7taxeaOdp.OafIpQ==';
//     const redirectUri = 'https://bimrely-frontend-nextjs.vercel.app/api/auth/callback/linkedin';

//     // Exchange code for access token
//     const tokenUrl = 'https://www.linkedin.com/oauth/v2/accessToken';
//     const tokenParams = new URLSearchParams({
//       grant_type: 'authorization_code',
//       code: code,
//       redirect_uri: redirectUri,
//       client_id: clientID,
//       client_secret: clientSecret
//     });

//     const response = await axios.post(tokenUrl, tokenParams.toString(), {
//       headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
//     });

//     const accessToken = response.data.access_token;
//     const profile = await getLinkedInUserProfile(accessToken);
//     const user = await saveUserProfile(profile, accessToken);

//     // Generate JWT Token
//     const token = jwt.sign({ id: user._id, email: user.email }, SECRET_KEY, {
//       expiresIn: '1h',
//     });

//     // Return user data instead of redirecting
//     res.json({
//       _id: user._id,
//       displayName: user.displayName,
//       email: user.email,
//       token: token,
//     });
//   } catch (error) {
//     console.error('Error during authentication:', error);
//     res.status(500).send('Error during authentication');
//   }
// });


app.post('/auth/linkedin/callback', async (req, res) => {
  try {
    const authHeader = req.headers['authorization'];
    const accessToken = authHeader && authHeader.split(' ')[1];
    
    if (!accessToken) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    // Get LinkedIn profile
    const profileResponse = await httpAdapter.get('https://api.linkedin.com/v2/userinfo', {
      headers: {
        'Authorization': `Bearer ${accessToken}`
      }
    });
    
    const linkedInProfile = profileResponse.data;
    
    // 1. Create or update User
    const user = await User.findOneAndUpdate(
      { linkedinId: linkedInProfile.sub },
      {
        linkedinId: linkedInProfile.sub,
        displayName: linkedInProfile.name,
        email: linkedInProfile.email,
        firstName: linkedInProfile.given_name,
        lastName: linkedInProfile.family_name,
        authProvider: 'linkedin',
        isVerified: true
      },
      { upsert: true, new: true }
    );

    // 2. Create or update Profile for the user
    const profileData = {
      userId: user._id,
      firstName: linkedInProfile.given_name,
      lastName: linkedInProfile.family_name,
      displayName: linkedInProfile.name,
      email: linkedInProfile.email,
      // profilePicture: linkedInProfile.picture || '',
      // socialLinks: {
      //   linkedin: `https://linkedin.com/in/${linkedInProfile.sub}`
      // },
      // bio: '',
      // headline: ''
    };

    const profile = await Profile.findOneAndUpdate(
      { userId: user._id },
      profileData,
      { upsert: true, new: true }
    );

    // Generate JWT token
    const token = jwt.sign(
      { 
        id: user._id, 
        email: user.email,
        profileId: profile._id 
      }, 
      SECRET_KEY, 
      { expiresIn: '24h' }
    );

    res.json({
      _id: user._id,
      displayName: user.displayName,
      email: user.email,
      token: token,
      profile: {
        id: profile._id,
        firstName: profile.firstName,
        lastName: profile.lastName,
        displayName: profile.displayName
      }
    });
    
  } catch (error) {
    console.error('LinkedIn callback error:', error);
    res.status(500).json({ 
      error: 'Authentication failed',
      details: error.message 
    });
  }
});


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
    
//     const profile = profileResponse.data;
    
//     // Save or update user in your database
//     const user = await User.findOneAndUpdate(
//       { linkedinId: profile.sub },
//       {
//         linkedinId: profile.sub,
//         displayName: profile.name,
//         email: profile.email,
//         firstName: profile.given_name,
//         lastName: profile.family_name,
//       },
//       { upsert: true, new: true }
//     );

//     // Generate JWT token
//     const token = jwt.sign({ id: user._id, email: user.email }, SECRET_KEY, {
//       expiresIn: '1h',
//     });

//     res.json({
//       _id: user._id,
//       displayName: user.displayName,
//       email: user.email,
//       token: token,
//     });
    
//   } catch (error) {
//     console.error('LinkedIn callback error:', error);
//     res.status(500).json({ error: 'Authentication failed' });
//   }
// });



// // Handle the LinkedIn callback and exchange the code for tokens
// app.get('/auth/linkedin/callback', async (req, res) => {
//   const code = req.query.code;
//   const state = req.query.state;

//   console.log(code,"code")
//   console.log(state,"state")
//   // Validate state
//   // if (!state || state !== req.session.state) {
//   //   return res.status(400).send('State parameter mismatch.');
//   // }

//     const clientID = '78wp5tgmqcpdlc';
//     const clientSecret = 'WPL_AP1.CRuOmRS7taxeaOdp.OafIpQ==';
//     const redirectUri = 'https://bimrely-frontend-nextjs.vercel.app/api/auth/callback/linkedin';


//   const tokenUrl = 'https://www.linkedin.com/oauth/v2/accessToken';
//   const tokenParams = new URLSearchParams({
//     grant_type: 'authorization_code',
//     code: code,
//     redirect_uri: redirectUri,
//     client_id: clientID,
//     client_secret: clientSecret
//   });

//   try {
//     const response = await axios.post(tokenUrl, tokenParams.toString(), {
//       headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
//     });

//     const accessToken = response.data.access_token;
//     const profile = await getLinkedInUserProfile(accessToken);
//     const user = await saveUserProfile(profile, accessToken);

//   // Generate JWT Token
//   const token = jwt.sign({ id: user._id, email: user.email }, SECRET_KEY, {
//     expiresIn: '1h',
//   });
//   // Redirect to frontend with token
//   res.redirect(
//     `https://bimrely-frontend-nextjs.vercel.app/auth/linkedin/callback?token=${token}&user=${user._id}`
//   );
//   } catch (error) {
//     console.error('Error during authentication:', error);
//     res.status(500).send('Error during authentication');
//   }
// });

// // Fetch the user's LinkedIn profile
async function getLinkedInUserProfile(accessToken) {
  const profileUrl = 'https://api.linkedin.com/v2/userinfo';
  try {
    const response = await httpAdapter.get(profileUrl, {
      headers: { 'Authorization': `Bearer ${accessToken}` }
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching LinkedIn profile:', error);
    throw error;
  }
}

async function saveUserProfile(profile, accessToken) {
  console.log("Profile data:", profile);

  const userData = {
    linkedinId: profile.sub, // Use 'sub' instead of 'id'
    displayName: profile.name,
    email: profile.email,
    firstName: profile.given_name,
    lastName: profile.family_name,
    accessToken,
  };

  try {
    // Check if the user already exists in the database
    let user = await User.findOne({ linkedinId: profile.sub }); // Query using 'sub'

    if (user) {
      // If user exists, update their profile information
      user.firstName = userData.firstName;
      user.lastName = userData.lastName;
      user.displayName = userData.displayName;
      user.email = userData.email;
      user.accessToken = userData.accessToken;

      const updatedUser = await user.save();
      console.log("User updated:", updatedUser);

      // Update the associated profile if it exists
      await Profile.findOneAndUpdate(
        { userId: updatedUser._id },
        {
          firstName: userData.firstName,
          lastName: userData.lastName,
        },
        { new: true, upsert: true } // Create if it doesn't exist
      );

      console.log("Profile updated for user:", updatedUser._id);
      return updatedUser;
    } else {
      // If user doesn't exist, create a new user
      const newUser = new User(userData);
      const savedUser = await newUser.save();
      console.log("New user saved:", savedUser);

      // Create an associated profile for the new user
      const profileData = {
        userId: savedUser._id,
        firstName: userData.firstName,
        lastName: userData.lastName,
      };

      const newProfile = await new Profile(profileData).save();
      console.log("Profile created for new user:", savedUser._id);

      return savedUser;
    }
  } catch (error) {
    console.error("Error saving user profile:", error);
    throw error;
  }
}





app.get('/api/login', passport.authenticate('google', { scope: ['email','profile'] }));



app.get(
  '/auth/google/callback',
  passport.authenticate('google', { 
    failureRedirect: `${process.env.FRONTEND_URL}/login`,
    session: false 
  }),
  async (req, res) => {
    try {
      const user = req.user;
      const token = jwt.sign(
        { id: user._id, email: user.email }, 
        SECRET_KEY, 
        { expiresIn: '1h' }
      );

      // Secure cookie settings for production
      const cookieOptions = {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 3600000 // 1 hour
      };

      res.cookie('token', token, cookieOptions);
      res.redirect(`https://bimrely-frontend-nextjs.vercel.app/auth/google/callback?token=${encodeURIComponent(token)}&user=${user._id}`);
    } catch (error) {
      console.error('Google callback error:', error);
      res.redirect(`${process.env.FRONTEND_URL}/login?error=auth_failed`);
    }
  }
);

// In your backend routes
app.post('/auth/social-login', async (req, res) => {
  try {
    const { provider, accessToken, user: socialUser } = req.body;

    // Verify the social token (optional but recommended)
    let verifiedProfile;
    if (provider === 'google') {
      const { data } = await httpAdapter.get(
        `https://www.googleapis.com/oauth2/v3/userinfo?access_token=${accessToken}`
      );
      verifiedProfile = data;
    } else if (provider === 'linkedin') {
      const { data } = await httpAdapter.get('https://api.linkedin.com/v2/userinfo', {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      verifiedProfile = data;
    }

    // Find or create user
    const user = await User.findOneAndUpdate(
      { email: socialUser.email },
      {
        $set: {
          [`${provider}Id`]: socialUser.id,
          name: socialUser.name,
          email: socialUser.email,
          profilePicture: socialUser.image,
          [`${provider}AccessToken`]: accessToken,
        },
      },
      { upsert: true, new: true }
    );

    // Generate JWT token
    const token = jwt.sign(
      {
        id: user._id,
        email: user.email,
        name: user.name,
      },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({ success: true, token, user });
  } catch (error) {
    console.error('Social login error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});





// app.get(
//   '/auth/google/callback',
//   passport.authenticate('google', { failureRedirect: 'https://bimrelyfrontend.vercel.app/login' }),
//   async (req, res) => {
//     try {
//       const user = req.user; // The user object from LinkedIn strategy
//       const token = jwt.sign({ id: user._id, email: user.email }, SECRET_KEY, {
//         expiresIn: '1h',
//       });

//       // Redirect to your frontend with token
//       res.redirect(
//         `https://bimrely-frontend-nextjs.vercel.app/auth/google/callback?token=${token}&user=${user._id}`
//       );
//     } catch (error) {
//       console.error('LinkedIn callback error:', error);
//       res.status(500).send('Internal Server ');
//     }
//   }
// );







app.get('/protected', isLoggedIn,async(req, res) => {
  
  
  // const {firstName} = req.body;

  // console.log(firstName);
  const data = await User.find();
  console.log(data)
  res.send(data);
});


routesForApp(app);

connectDB();



app.listen(process.env.PORT, () => {
  console.log(`server is running on port: ${process.env.PORT}`);
});

// export default pusher ;

// export { io };







// import express from 'express';
// import cors from 'cors'
// import bodyParser from 'body-parser';
// import 'dotenv/config';
// import {connectDB} from './db.js'
// import routesForApp from './Routes.js';
// // import session from 'express-session';
// // import path from 'path';

// // import passport from './middleware/linkedInAuth.js';
// // import { User } from './Models/userModel.js';
// // import { initialize } from './Socket/socket.js';
// // import http from 'http';
// // import { Server } from 'socket.io';








// const app = express();
// app.use(bodyParser.json({ limit: '10mb' }));
// app.use(bodyParser.urlencoded({ limit: '10mb', extended: true }));

// app.use(cors());
// app.use(express.json());









// app.get('/',(req,res) => {
//   res.send('Welcome to Node Babel')
//   console.log("running")
// })






// routesForApp(app);

// connectDB();

// app.listen(process.env.PORT, ()=>{
//   console.log(`server is running on port:" ${process.env.PORT}`);
 
//  });








// const __filename = new URL(import.meta.url).pathname;
// const __dirname = path.dirname(__filename);
// app.use('/images', express.static(path.join(__dirname, 'bim_copy', 'images')));
// const server = http.createServer(app);
// const io = new Server(server);

// io.on('connection', (socket) => {
//   console.log('a user connected');
// });

// initialize(server);

// app.use(
//     session({
//       secret: 'YOUR_SESSION_SECRET',
//       resave: false,
//       saveUninitialized: false,
//     })
//   );
  // server.js

// ... (existing code)

// Login route for google //
// app.get('/api/login', passport.authenticate('google', { scope: ['email','profile'] }));

// app.get(
//   '/auth/google/callback',
//   passport.authenticate('google', { 
//     successRedirect:'/protected',
//     failureRedirect: '/api/login/error' 
        
//   }),
//   (req, res) => {
//     // Successful authentication, redirect or respond with a success message
//     res.send('Authentication successful!');
//   }
// );


// Login route for linkedin //

// app.get('/api/login', passport.authenticate('linkedin', { scope:  ['email','profile'] }));

// app.get(
//   '/auth/linkedin/callback',
//   passport.authenticate('linkedin', { 
//     successRedirect:'/protected',
//     failureRedirect: '/api/login/error' 
        
//   }),
//   (req, res) => {
//     // Successful authentication, redirect or respond with a success message
//     res.send('Authentication successful!');
//   }
// );


  
  




// // // app.get('/api/login/error', (req, res) => {
// // //   res.status(401).json({ error: 'Login failed' });
// // // });


// // app.get('/logout', passport.authenticate('google',{ scope: ['email','profile']}),(req, res) => {
  
// //   req.session = null;
// //   req.logout(); // This is assuming you are using the `passport` library for authentication
// //   res.redirect('/'); // Redirect the user to the desired page after logout
// // });




// app.get('/protected', isLoggedIn,async(req, res) => {
  
//   // const {firstName} = req.body;

//   // console.log(firstName);
//   const data = await User.find();
//   res.send(data);
// });



// app.use(express.json());

// app.use(cors());

// app.use(bodyParser.json());


