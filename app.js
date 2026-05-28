import express from 'express';
import cors from 'cors';
import bodyParser from 'body-parser';
import helmet from 'helmet';
import hpp from 'hpp';
import mongoSanitize from 'express-mongo-sanitize';
import compression from 'compression';
// import passport from './middleware/googleAuth.js';
import session from 'express-session';
import routesForApp from './Routes.js';
import config from './config/env.js';

const app = express();

// Apply global security headers
app.use(helmet());

// Prevent HTTP Parameter Pollution
app.use(hpp());

// Sanitize inputs to prevent NoSQL query injection
app.use(mongoSanitize());

// Compress response bodies
app.use(compression());

app.use(bodyParser.json({ limit: '10mb' }));
app.use(bodyParser.urlencoded({ limit: '10mb', extended: true }));

// Lock down CORS to authorized frontend domain
app.use(cors({
  origin: [config.frontendUrl],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
}));

app.use(express.json());

app.use(session({
  secret: config.sessionSecret,
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
}));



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