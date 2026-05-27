import express from 'express';
import cors from 'cors';
import bodyParser from 'body-parser';
import 'dotenv/config';
import passport from './middleware/googleAuth.js';
import session from 'express-session';
import routesForApp from './Routes.js';

const app = express();

app.use(bodyParser.json({ limit: '10mb' }));
app.use(bodyParser.urlencoded({ limit: '10mb', extended: true }));
app.use(cors());
app.use(express.json());

app.use(session({
  secret: process.env.SESSION_SECRET || 'keyboard cat',
  resave: false,
  saveUninitialized: true,
}));

app.use(passport.initialize());
app.use(passport.session());

app.get('/', (req, res) => {
  res.send('Welcome to Node Babel');
});

routesForApp(app);

// Global error handler
app.use((err, req, res, next) => {
  console.error('🔴 Global Error:', err.message);
  res.status(500).json({ 
    success: false, 
    message: err.message 
  });
});

export default app;  // 👈 Export karo