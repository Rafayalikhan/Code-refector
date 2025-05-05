import { Router } from 'express';
import { Signup, changePassword, resetPassword, setPassword, submitFeedback } from '../Controllers/UserController.js';
import { SignIn } from '../Controllers/UserController.js';
import {createUserProfile,
    editUserProfile,logOut,getProfile, 
    getAllProfiles,getProfileByUserId,
    linkedinToken,
  linkedinProfile,
  createLinkedinUser,
  linkedinCallback

}from '../Controllers/UserController.js';
import {auth} from '../middleware/auth.js'
import linkedinPassport from '../middleware/linkedinAuth.js';

// import { googleauth } from '../middleware/googleAuth.js';
import passport from '../middleware/googleAuth.js';
const router = Router();



// Add LinkedIn routes
router.get('/linkedin', linkedinPassport.authenticate('linkedin'));
router.get('/linkedin/callback', 
  linkedinPassport.authenticate('linkedin', { 
    session: false,
    failureRedirect: '/auth/sign-in' 
  }),
  linkedinCallback
);

// LinkedIn NextAuth integration routes
router.post('/linkedin/token', linkedinToken);
router.get('/linkedin/profile', linkedinProfile);
router.post('/linkedin/create-user', createLinkedinUser);



router.post('/logout-user',logOut);
router.post('/register-user',Signup);
router.post('/login-user',SignIn);


// routes/profile.js
router.get('/all-profiles', auth, getAllProfiles);

router.get('/profile',auth,getProfile)
// In your routes file
router.get('/profile/:userId',auth, getProfileByUserId);


// router.get('/profile/:userId',auth,getProfileById)
router.post('/create-profile',auth,createUserProfile)
router.put('/edit-profile/:profileId',auth,editUserProfile)




router.post('/forget-password', auth,resetPassword)
router.put('/set-password/:token',auth, setPassword)


router.put('/change-password', auth, changePassword);
router.post('/submit-feedback', auth,submitFeedback)
// router.get('/login',passport.authenticate('google', { scope: ['profile', 'email']}));
// router.get('/auth/google/callback',
//   passport.authenticate('google', { failureRedirect: '/api/login/error' }),
//   (req, res) => {
//     // Successful authentication, redirect or respond with a success message
//     res.send('Authentication successful!');
//   })

export default router;