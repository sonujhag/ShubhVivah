import {
  CreatedFor,
  Diet,
  FamilyStatus,
  FamilyType,
  FamilyValues,
  Habit,
  MaritalStatus,
  ReportReason,
} from '../models/matrimony.models';

export const CREATED_FOR_OPTIONS: CreatedFor[] = [
  'Self',
  'Son',
  'Daughter',
  'Brother',
  'Sister',
  'Friend',
  'Relative',
];

export const MARITAL_STATUSES: MaritalStatus[] = [
  'Never Married',
  'Divorced',
  'Widowed',
  'Awaiting Divorce',
  'Annulled',
];

export const RELIGIONS: string[] = [
  'Hindu',
  'Muslim',
  'Christian',
  'Sikh',
  'Jain',
  'Buddhist',
  'Parsi',
  'Jewish',
  'No Religion / Spiritual',
  'Other',
];

export const COMMUNITIES: string[] = [
  'Open to All',
  'Agarwal',
  'Arora',
  'Bania',
  'Brahmin',
  'Brahmin - Maithil',
  'Brahmin - Iyer / Iyengar',
  'Bhumihar',
  'Christian - Catholic',
  'Christian - Protestant',
  'Gujarati',
  'Jain - Digambar',
  'Jain - Shwetambar',
  'Jat',
  'Kayastha',
  'Khatri',
  'Kshatriya',
  'Kurmi',
  'Lingayat',
  'Maratha',
  'Marwari',
  'Muslim - Shia',
  'Muslim - Sunni',
  'Nair',
  'Patel',
  'Punjabi',
  'Rajput',
  'Reddy',
  'SC / ST',
  'Sikh - Jat',
  'Sikh - Ramgarhia',
  'Sindhi',
  'Teli',
  'Vaishya',
  'Yadav',
  'Other',
];

export const MOTHER_TONGUES: string[] = [
  'Hindi',
  'Bengali',
  'Marathi',
  'Telugu',
  'Tamil',
  'Gujarati',
  'Urdu',
  'Kannada',
  'Odia',
  'Malayalam',
  'Punjabi',
  'Assamese',
  'Maithili',
  'Bhojpuri',
  'Rajasthani',
  'Haryanvi',
  'Konkani',
  'Sindhi',
  'Nepali',
  'English',
  'Other',
];

export const INDIAN_STATES: string[] = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jammu & Kashmir',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Ladakh',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Puducherry',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
  'Outside India / NRI',
];

export const EDUCATIONS: string[] = [
  'High School / 12th',
  'Diploma',
  'Bachelor (B.A / B.Sc / B.Com)',
  'B.Tech / B.E',
  'BBA / BCA',
  'MBBS / BDS',
  'LLB',
  'Master (M.A / M.Sc / M.Com)',
  'M.Tech / M.E',
  'MBA / PGDM',
  'MCA',
  'MD / MS',
  'CA / CS / CFA',
  'PhD / Doctorate',
  'Other',
];

export const OCCUPATIONS: string[] = [
  'Software Engineer / IT',
  'Doctor / Healthcare',
  'Engineer (Core)',
  'Government / Civil Services',
  'Banking / Finance / CA',
  'Business / Entrepreneur',
  'Teacher / Professor',
  'Lawyer / Legal',
  'Defence / Armed Forces',
  'Design / Architecture',
  'Marketing / Sales / HR',
  'Media / Content / Arts',
  'Student / Preparing',
  'Homemaker',
  'Other',
];

export const DIETS: Diet[] = ['Vegetarian', 'Eggetarian', 'Non-Vegetarian', 'Jain', 'Vegan'];
export const HABITS: Habit[] = ['No', 'Occasionally', 'Yes'];
export const FAMILY_TYPES: FamilyType[] = ['Nuclear', 'Joint', 'Other'];
export const FAMILY_VALUES: FamilyValues[] = ['Traditional', 'Moderate', 'Liberal'];
export const FAMILY_STATUSES: FamilyStatus[] = ['Middle Class', 'Upper Middle Class', 'Rich / Affluent'];

export const REPORT_REASONS: ReportReason[] = [
  'Fake Profile',
  'Inappropriate Photo',
  'Harassment',
  'Spam / Scam',
  'Already Married',
  'Other',
];

export const HEIGHT_OPTIONS: { cm: number; label: string }[] = Array.from({ length: 30 }, (_, i) => {
  const inchesTotal = 53 + i; // 4'5" (135 cm) to 6'10" (208 cm)
  const ft = Math.floor(inchesTotal / 12);
  const inch = inchesTotal % 12;
  const cm = Math.round(inchesTotal * 2.54);
  return { cm, label: `${ft}'${inch}" (${cm} cm)` };
});

export function formatHeight(cm: number | null | undefined): string {
  if (!cm) return 'Not specified';
  const totalInches = Math.round(cm / 2.54);
  const ft = Math.floor(totalInches / 12);
  const inch = totalInches % 12;
  return `${ft}'${inch}" (${cm} cm)`;
}

export function formatIncome(lpa: number | null | undefined): string {
  if (lpa === null || lpa === undefined) return 'Not disclosed';
  if (lpa === 0) return 'Student / No Income';
  if (lpa >= 100) return `₹${(lpa / 100).toFixed(1)} Cr / yr`;
  return `₹${lpa} LPA`;
}
