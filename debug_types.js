// debug_types.js
import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

await mongoose.connect(process.env.MONGO_URI);

const Project = mongoose.model('Project', new mongoose.Schema({}, { strict: false }));

const types = await Project.distinct('type');
console.log('All unique types in DB:', types);

await mongoose.disconnect();