import rateLimit from 'express-rate-limit';
import { RedisStore } from 'rate-limit-redis';
import redisClient from './redis.js';

// Load test ke liye zyada limit
export const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: process.env.NODE_ENV === 'test' ? 1000 : 10,  // 👈 test mein zyada
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: 'Too many login attempts, try after 15 minutes' },
    keyGenerator: (req) => `login:${req.body?.email || req.ip}`,
    validate: { keyGeneratorIpFallback: false },
    store: new RedisStore({
        sendCommand: (...args) => redisClient.sendCommand(args),
    }),
});

export const registerLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    max: 5,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: 'Too many register attempts, try after 1 hour' },
    // 👇 Sirf email use karo
    keyGenerator: (req) => `register:${req.body?.email || 'unknown'}`,
    validate: { keyGeneratorIpFallback: false },
    store: new RedisStore({
        sendCommand: (...args) => redisClient.sendCommand(args),
    }),
});

export const generalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: 'Too many requests, try after 15 minutes' },
    store: new RedisStore({
        sendCommand: (...args) => redisClient.sendCommand(args),
    }),
});

// import rateLimit from 'express-rate-limit';
// import { RedisStore } from 'rate-limit-redis';
// import redisClient from './redis.js';

// // Login ke liye — strict
// export const loginLimiter = rateLimit({
//     windowMs: 15 * 60 * 1000,
//     max: 10,
//     standardHeaders: true,
//     legacyHeaders: false,
//     message: { success: false, message: 'Too many login attempts, try after 15 minutes' },
//     store: new RedisStore({
//         sendCommand: (...args) => redisClient.sendCommand(args),
//     }),
// });

// // Register ke liye
// export const registerLimiter = rateLimit({
//     windowMs: 60 * 60 * 1000,
//     max: 5,
//     standardHeaders: true,
//     legacyHeaders: false,
//     message: { success: false, message: 'Too many register attempts, try after 1 hour' },
//     store: new RedisStore({
//         sendCommand: (...args) => redisClient.sendCommand(args),
//     }),
// });

// // General routes ke liye
// export const generalLimiter = rateLimit({
//     windowMs: 15 * 60 * 1000,
//     max: 100,
//     standardHeaders: true,
//     legacyHeaders: false,
//     message: { success: false, message: 'Too many requests, try after 15 minutes' },
//     store: new RedisStore({
//         sendCommand: (...args) => redisClient.sendCommand(args),
//     }),
// });