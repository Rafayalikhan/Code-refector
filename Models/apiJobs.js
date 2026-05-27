import mongoose, { Schema } from 'mongoose';

const jobApiSchema = new Schema({
  job_id: String,
  job_title: String,
  employer_name: String,
  employer_logo: String,
  job_city: String,
  job_country: String,
  job_posted_at_datetime_utc: Date,
  job_max_salary: Number,
  job_publisher: String,
  job_employment_type: String,
  job_description: String,
  job_apply_link: String,
}, { timestamps: true });

jobApiSchema.index({ job_title: 1 });
jobApiSchema.index({ job_city: 1 });
jobApiSchema.index({ job_country: 1 });
jobApiSchema.index({ job_posted_at_datetime_utc: -1 }); // Latest first
jobApiSchema.index({ job_title: 1, job_city: 1, job_country: 1 }); // Compound search

export const JobApi = mongoose.model('JobApi', jobApiSchema);












