
import { createClient } from 'redis';

const redisClient = createClient({
  url: process.env.REDIS_URL || 'redis://localhost:6379',
  socket: {
    reconnectStrategy: (retries) => Math.min(retries * 50, 2000),
    connectTimeout: 10000,
  }
});

redisClient.on('error', (err) => console.error('Redis Error:', err));
redisClient.on('connect', () => console.log('✅ Redis Connected!'));
redisClient.on('reconnecting', () => console.log('🔄 Redis Reconnecting...'));

// 👇 Top-level await hata ke function mein dalo
const connectRedis = async () => {
  if (!redisClient.isOpen) {
    await redisClient.connect();
  }
};

connectRedis();

export default redisClient;

// import { createClient } from 'redis';

// const redisClient = createClient({
//     url: process.env.REDIS_URL || 'redis://localhost:6379'
// });

// redisClient.on('error', (err) => console.log('❌ Redis Error:', err));
// redisClient.on('connect', () => console.log('✅ Redis Connected!'));  // 👈 add karo

// await redisClient.connect();

// export default redisClient;