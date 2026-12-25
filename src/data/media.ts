export const CARE_PHOTOS = {
  heroCouple: {
    src: '/src/assets/images/hero_senior_couple_1798222272839.jpg',
    alt: 'Smiling Indian senior couple enjoying morning tea on a bright sunlit veranda',
    fallbackTitle: 'Warm Independent Living',
  },
  familyConnection: {
    src: '/src/assets/images/family_video_connection_1798222275530.jpg',
    alt: 'Senior Indian mother smiling warmly while speaking with family on a tablet in a sunlit room',
    fallbackTitle: 'Close Across Distance',
  },
  homeRoutine: {
    src: '/src/assets/images/home_health_routine_1798222273428.jpg',
    alt: 'Senior citizen checking blood pressure calmly at home beside a daily pill organizer and water glass',
    fallbackTitle: 'Simple Daily Routine',
  },
  founderPortrait: {
    src: '/src/assets/images/founder_dr_manju_1798222275011.jpg',
    alt: 'Dr. Manju T. Lalwani, Senior Eye Specialist and Surgeon',
    fallbackTitle: 'Dr. Manju T. Lalwani',
  },
  eyeHealthBanner: {
    src: '/src/assets/images/eye_health_banner_1798222276127.jpg',
    alt: 'Reading spectacles resting on soft pearl linen in gentle morning sunlight',
    fallbackTitle: 'Dedicated Eye Care',
  },
  activeSenior: {
    src: '/src/assets/images/active_senior_park_1798222277905.jpg',
    alt: 'Active senior citizen walking peacefully along a sunlit morning park path',
    fallbackTitle: 'Active & Reassured',
  },
} as const;

export type CarePhotoKey = keyof typeof CARE_PHOTOS;
