import mongoose from "mongoose";


export const connectDB = async () => {
    const {connection} = await mongoose.connect(process.env.MONGO_URI, {
        maxPoolSize: 50,        // 👈 50 concurrent connections
        minPoolSize: 10,        // 👈 10 connections hamesha ready
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 45000,
    });
    console.log(`connect MongoDB with ${connection.host} ${process.env.port}`);
}
// export const connectDB = async ()=>{

//     const {connection} = await mongoose.connect(process.env.MONGO_URI);
//     console.log(`connect MongoDB with ${connection.host} ${process.env.port}` );
// }