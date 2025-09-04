// utils/jobFetcher.js
// import axios from 'axios';
import { JobApi } from './Models/apiJobs.js';


const SEARCH_TERMS = [


    'BIM'
  // Core BIM Roles
//   'BIM Technician',
//   'Junior BIM Technician',
//   'Senior BIM Technician',
//   'BIM Modeler',
//   'Junior BIM Modeler',
//   'Senior BIM Modeler',
//   'BIM Coordinator',
//   'Junior BIM Coordinator',
//   'Senior BIM Coordinator',
//   'BIM Specialist',
//   'Junior BIM Specialist',
//   'Senior BIM Specialist',
//   'BIM Manager',
//   'Assistant BIM Manager',
//   'Senior BIM Manager',
//   'BIM Lead',
//   'Lead BIM Coordinator',
//   'BIM Director',
//   'Head of BIM',
//   'Digital Delivery Lead',


//   // Specialized / Emerging Roles
//   'BIM Sustainability Analyst',
//   '6D BIM Specialist',
//   'Facility Management BIM Specialist',
//   '7D BIM Specialist',
//   'Digital Asset Manager',
//   'Reality Capture Specialist',
//   'Scan-to-BIM Specialist',
//   'AI and BIM Integration Specialist',
//   'BIM Trainer',
//   'BIM Educator',
//   'Senior BIM Educator',




//   // Discipline-Specific BIM Roles
//   'Architectural BIM Modeler',
//   'Junior Architectural BIM Modeler',
//   'Senior Architectural BIM Modeler',
//   'Architectural BIM Technician',
//   'Structural BIM Modeler',
//   'Junior Structural BIM Modeler',
//   'Senior Structural BIM Modeler',
//   'Structural BIM Technician',
//   'MEP BIM Modeler',
//   'Junior MEP BIM Modeler',
//   'Senior MEP BIM Modeler',
//   'Civil BIM Modeler',
//   'Civil BIM Technician',
//   'Landscape BIM Modeler',

//   // Information Management & Standards
//   'Information Manager',
//   'Assistant Information Manager',
//   'Senior Information Manager',
//   'Digital Information Manager',
//   'ISO 19650 Information Manager',
//   'BIM Standards Coordinator',
//   'CDE Manager',
//   'Common Data Environment Manager',
//   'BIM Compliance Specialist',
//   'Data Compliance Specialist',

//   // Analysis & Coordination
//   'Clash Detection Specialist',
//   'Senior Clash Detection Specialist',
//   '4D BIM Specialist',
//   '5D BIM Specialist',
//   'BIM QAQC Specialist',
//   'Model Federation Coordinator',
//   'Digital Construction Coordinator',

//   // Automation, Coding & Advanced BIM
//   'BIM Automation Engineer',
//   'Junior BIM Automation Engineer',
//   'Senior BIM Automation Engineer',
//   'Computational Design Specialist',
//   'Parametric Designer',
//   'Grasshopper Specialist',
//   'Dynamo Specialist',
//   'BIM Programmer',
//   'Revit API Developer',
//   'Digital Twin Specialist',
//   'BIM GIS Integration Specialist',
//   'BIM Data Analyst',

//   // Project & Delivery BIM Roles
//   'Project BIM Coordinator',
//   'Project BIM Manager',
//   'Assistant Project BIM Manager',
//   'Senior Project BIM Manager',
//   'Design Technology Manager',
//   'Senior Design Technology Manager',
//   'Digital Engineering Manager',
//   'VDC Manager',
//   'Virtual Design and Construction Manager',
//   'Digital Delivery Manager',

//   // Leadership & Strategic Roles
//   'Director of Digital Delivery',
//   'Head of Digital Engineering',
//   'Chief Information Officer',
//   'BIM Consultant',
//   'Senior BIM Consultant',
//   'BIM Implementation Specialist',
//   'BIM Transformation Lead',


];

// Location configurations for BIM jobs
const LOCATION_CONFIGS = [


    {
    name: 'United Kingdom',
    location: 'United Kingdom',
    countryCode: 'UK'
  },

 
   {
    name: 'Dubai/UAE',
    location: 'Dubai, United Arab Emirates',
    countryCode: 'AE'
  },




  {
    name: 'Saudi Arabia',
    location: 'Saudi Arabia',
    countryCode: 'SA'
  },

 {
    name: 'Qatar',
    location: 'Qatar', 
    countryCode: 'QA'
  },


      {
    name: 'India',
    location: 'India',
    countryCode: 'IN'
  },

  {
    name: 'USA',
    location: 'United States',
    countryCode: 'US'
  },

  {
    name: 'Canada',
    location: 'Canada',
    countryCode: 'CA'
  },
 
  {
    name: 'Singapore',
    location: 'Singapore',
    countryCode: 'SG'
  },

 {
    name: 'Australia',
    location: 'Australia',
    countryCode: 'AU'
  },


];

export const fetchAndSaveJobs = async () => {
  try {
    console.log(' Starting location-based BIM job fetch...');
    
    let totalJobsSaved = 0;

    for (const locationConfig of LOCATION_CONFIGS) {
      console.log(`\n Processing ${locationConfig.name}...`);
      
      for (const searchTerm of SEARCH_TERMS) {
        console.log(`    Searching: ${searchTerm} in ${locationConfig.location}`);
        
        try {
          const response = await axios.get('https://jsearch.p.rapidapi.com/search', {
            params: {
              query: `${searchTerm} in ${locationConfig.location}`,
              page: '1',
              num_pages: '1',
            },
            headers: {
              'X-RapidAPI-Key': process.env.RAPIDAPI_KEY || '622e902bd8msh1139c0b10a4db77p1b98c8jsn7ff60b995272',
              'X-RapidAPI-Host': 'jsearch.p.rapidapi.com'
            },
            timeout: 15000
          });

          console.log('   API Response status:', response.status);
          console.log('   Total jobs found:', response.data.data?.length || 0);

          if (!response.data.data || response.data.data.length === 0) {
            console.log(`    No ${searchTerm} jobs found in ${locationConfig.name}`);
            continue;
          }

          const jobs = response.data.data.map(job => {
            console.log('   Processing job:', job.job_title);
            
            return {
              job_id: job.job_id || `temp_${Date.now()}_${Math.random()}`,
              job_title: job.job_title || 'No Title',
              employer_name: job.employer_name || 'Unknown Employer',
              employer_logo: job.employer_logo || null,
              job_city: job.job_city || locationConfig.location,
              job_country: job.job_country || locationConfig.name,
              job_posted_at_datetime_utc: job.job_posted_at_datetime_utc ? 
                new Date(job.job_posted_at_datetime_utc) : new Date(),
              job_max_salary: job.job_max_salary || null,
              job_publisher: job.job_publisher || 'Unknown',
              job_employment_type: job.job_employment_type || 'Full-time',
              job_description: job.job_description || 'No description available',
              job_apply_link: job.job_apply_link || '#',
              job_category: searchTerm,
              job_region: locationConfig.countryCode,
              search_location: locationConfig.location
            };
          });

          console.log('   Saving jobs to database...');

          // Save jobs with bulk operation for efficiency
          const bulkOps = jobs.map(job => ({
            updateOne: {
              filter: { job_id: job.job_id },
              update: { 
                $setOnInsert: job,
                $set: { updatedAt: new Date() }
              },
              upsert: true
            }
          }));

          if (bulkOps.length > 0) {
            const result = await JobApi.bulkWrite(bulkOps);
            console.log(`    ${searchTerm}: ${result.upsertedCount} new jobs from ${locationConfig.name}`);
            totalJobsSaved += result.upsertedCount;
          }

          // Add delay to avoid rate limiting (1 second between requests)
          await new Promise(resolve => setTimeout(resolve, 1000));
          
        } catch (apiError) {
          console.error(`    Error fetching ${searchTerm} in ${locationConfig.name}:`, apiError.message);
          
          if (apiError.response) {
            console.error('   API Response status:', apiError.response.status);
          }
          continue;
        }
      }
    }
    
    console.log(`\n Location-based BIM job fetch completed! Total new jobs saved: ${totalJobsSaved}`);
    return totalJobsSaved;
    
  } catch (error) {
    console.error(' Error in automated job fetch:');
    console.error('Error message:', error.message);
    console.error('Error code:', error.code);
    
    if (error.response) {
      console.error('API Response status:', error.response.status);
      console.error('API Response data:', error.response.data);
    }
  }
};

// export const fetchAndSaveJobs = async () => {
//   try {
//     console.log(' Starting automated job fetch...');
    
//     for (const searchTerm of SEARCH_TERMS) {
//       console.log(` Fetching jobs for: ${searchTerm}`);
      
//       // Step 1: Check if API is responding
//       const response = await axios.get('https://jsearch.p.rapidapi.com/search', {
//         params: {
//           query: searchTerm,
//           page: '1',
//           num_pages: '1',
//         },
//         headers: {
//           'X-RapidAPI-Key': process.env.RAPIDAPI_KEY || 'e98e90d379mshe0700d7a1db3f40p17f022jsn8da99719078c',
//           'X-RapidAPI-Host': 'jsearch.p.rapidapi.com'
//         },
//         timeout: 10000
//       });

//       console.log(' API Response status:', response.status);
//       console.log(' Total jobs found:', response.data.data?.length || 0);

//       // Step 2: Check if data exists
//       if (!response.data.data || response.data.data.length === 0) {
//         console.log(' No jobs found in API response');
//         continue;
//       }

//       const jobs = response.data.data.map(job => {
//         console.log(' Processing job:', job.job_title);
        
//         return {
//           job_id: job.job_id || `temp_${Date.now()}_${Math.random()}`,
//           job_title: job.job_title || 'No Title',
//           employer_name: job.employer_name || 'Unknown Employer',
//           employer_logo: job.employer_logo || null,
//           job_city: job.job_city || 'Remote',
//           job_country: job.job_country || 'International',
//           job_posted_at_datetime_utc: job.job_posted_at_datetime_utc ? new Date(job.job_posted_at_datetime_utc) : new Date(),
//           job_max_salary: job.job_max_salary || null,
//           job_publisher: job.job_publisher || 'Unknown',
//           job_employment_type: job.job_employment_type || 'Full-time',
//           job_description: job.job_description || 'No description available',
//           job_apply_link: job.job_apply_link || '#'
//         };
//       });

//       console.log(' Saving jobs to database...');

//       // Step 3: Save jobs one by one for better debugging
//       let savedCount = 0;
//       for (const job of jobs) {
//         try {
//           const result = await JobApi.findOneAndUpdate(
//             { job_id: job.job_id },
//             job,
//             { upsert: true, new: true }
//           );
//           savedCount++;
//           console.log(` Saved job: ${job.job_title}`);
//         } catch (saveError) {
//           console.error(' Error saving job:', saveError.message);
//         }
//       }

//       console.log(` ${searchTerm}: ${savedCount} jobs processed`);
//     }
    
//     console.log(' Automated job fetch completed');
//   } catch (error) {
//     console.error(' Error in automated job fetch:');
//     console.error('Error message:', error.message);
//     console.error('Error code:', error.code);
    
//     if (error.response) {
//       console.error('API Response status:', error.response.status);
//       console.error('API Response data:', error.response.data);
//     }
//   }
// };

