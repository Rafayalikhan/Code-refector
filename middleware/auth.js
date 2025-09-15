// backend/middleware/auth.js (update your auth middleware)

import jwt from "jsonwebtoken"
const SECRET_KEY = "SECRET";

export const auth = async (req, res, next) => {
  try {
    const token = req.headers.authorization;

    if (token) {
      token = token.split(" ")[1];
      let user = jwt.verify(token, SECRET_KEY);
      req.userId = user.id;
      return next();
    }

    // 
    if (req.originalUrl.includes('/share-job/')) {
      const jobId = req.params.id;
      // Redirect to login with return URL
      return res.redirect(`/login?returnUrl=${encodeURIComponent(req.originalUrl)}`);
    }

    res.status(401).json({ message: "Unauthorized User" });
  } catch (error) {
    res.status(401).json({ message: "Unauthorized User" });
  }
};

// import jwt from "jsonwebtoken"
// const SECRET_KEY = "SECRET";

// export const auth = async (req, res, next) => {
//     try {
//       // Check if Authorization header exists
//       if (!req.headers.authorization) {
//         return res.status(401).json({ message: "Authorization header missing" });
//       }
  
//       // Extract token (handle both "Bearer <token>" and raw token)
//       const authHeader = req.headers.authorization;
//       const token = authHeader.startsWith('Bearer ') 
//         ? authHeader.split(' ')[1] 
//         : authHeader;
  
//       if (!token) {
//         return res.status(401).json({ message: "No token provided" });
//       }
  
//       // Verify token
//       const decoded = jwt.verify(token, SECRET_KEY);
//       req.userId = decoded.id; // Make sure your JWT payload has 'id'
      
//       next();
//     } catch (error) {
//       console.error("JWT Verification Error:", error.message);
      
//       if (error.name === 'JsonWebTokenError') {
//         return res.status(401).json({ 
//           message: "Invalid token",
//           error: error.message 
//         });
//       }
      
//       return res.status(500).json({ 
//         message: "Authentication failed",
//         error: error.message 
//       });
//     }
//   };


// export const auth = async(req,res,next)=>{

// let token = req.headers.authorization;

// if(token){
//     token = token.split(" ")[1]; 
//      let user = jwt.verify(token,SECRET_KEY,);
//      req.userId = user.id;
// }
// else{
//     res.status(401).json({message:"unAuthorized User"});
// }

// next();

// }