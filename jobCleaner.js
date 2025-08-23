import { JobApi } from './Models/apiJobs.js';

export const deleteOldJobs = async () => {
  try {
    const tenDaysAgo = new Date();
    tenDaysAgo.setDate(tenDaysAgo.getDate() - 10);
    
    const result = await JobApi.deleteMany({
      job_posted_at_datetime_utc: { $lt: tenDaysAgo }
    });
    
    console.log(`Deleted ${result.deletedCount} jobs older than 10 days`);
    return result.deletedCount;
  } catch (error) {
    console.error('Error deleting old jobs:', error.message);
    throw error;
  }
};