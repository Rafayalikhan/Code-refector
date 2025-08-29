import { JobApi } from './Models/apiJobs.js';

export const deleteOldJobs = async () => {
  try {
    // 
    const fortyFiveDaysAgo = new Date();
    fortyFiveDaysAgo.setDate(fortyFiveDaysAgo.getDate() - 45);
    
    console.log(' Cleaning jobs older than 45 days...');
    console.log('Delete threshold date:', fortyFiveDaysAgo.toDateString());

    // 
    const oldJobs = await JobApi.find({
      job_posted_at_datetime_utc: { $lt: fortyFiveDaysAgo }
    });

    console.log(` Found ${oldJobs.length} jobs older than 45 days`);

    // 
    const result = await JobApi.deleteMany({
      job_posted_at_datetime_utc: { $lt: fortyFiveDaysAgo }
    });

    console.log(` Deleted ${result.deletedCount} jobs older than 45 days`);
    
    return result.deletedCount;
  } catch (error) {
    console.error(' Error deleting old jobs:', error.message);
    throw error;
  }
};

// Additional: 
export const deleteOldJobsFallback = async () => {
  try {
    const fortyFiveDaysAgo = new Date();
    fortyFiveDaysAgo.setDate(fortyFiveDaysAgo.getDate() - 45);

    const result = await JobApi.deleteMany({
      $or: [
        { job_posted_at_datetime_utc: { $lt: fortyFiveDaysAgo } },
        { 
          job_posted_at_datetime_utc: { $exists: false },
          createdAt: { $lt: fortyFiveDaysAgo }
        }
      ]
    });

    console.log(`Deleted ${result.deletedCount} jobs older than 45 days (with fallback)`);
    return result.deletedCount;
  } catch (error) {
    console.error(' Error in fallback cleanup:', error.message);
    throw error;
  }
};



// import { JobApi } from './Models/apiJobs.js';

// export const deleteOldJobs = async () => {
//   try {
//     const tenDaysAgo = new Date();
//     tenDaysAgo.setDate(tenDaysAgo.getDate() - 10);
    
//     const result = await JobApi.deleteMany({
//       job_posted_at_datetime_utc: { $lt: tenDaysAgo }
//     });
    
//     console.log(`Deleted ${result.deletedCount} jobs older than 10 days`);
//     return result.deletedCount;
//   } catch (error) {
//     console.error('Error deleting old jobs:', error.message);
//     throw error;
//   }
// };