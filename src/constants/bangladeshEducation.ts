import type { PdfDocumentRecord } from '../types';

export type InstitutionTypeId =
  | 'school_college'
  | 'polytechnic'
  | 'public_university'
  | 'private_university'
  | 'medical_college'
  | 'national_college'
  | 'madrasah';

export type EducationBoardId =
  | 'dhaka'
  | 'chattogram'
  | 'rajshahi'
  | 'cumilla'
  | 'jashore'
  | 'barishal'
  | 'sylhet'
  | 'dinajpur'
  | 'mymensingh'
  | 'madrasah'
  | 'bteb'
  | 'ugc'
  | 'nu';

export interface EducationBoardEntry {
  id: EducationBoardId;
  code: string;
  nameEn: string;
  nameBn: string;
  category: 'general' | 'specialized' | 'higher';
}

export interface InstitutionEntry {
  name: string;
  type: InstitutionTypeId;
  boardId: EducationBoardId;
  location?: string;
}

export const EDUCATION_BOARDS: EducationBoardEntry[] = [
  // 9 General Education Boards of Bangladesh
  { id: 'dhaka', code: 'DHA', nameEn: 'Dhaka Education Board', nameBn: 'ঢাকা শিক্ষা বোর্ড', category: 'general' },
  { id: 'chattogram', code: 'CHI', nameEn: 'Chattogram Education Board', nameBn: 'চট্টগ্রাম শিক্ষা বোর্ড', category: 'general' },
  { id: 'rajshahi', code: 'RAJ', nameEn: 'Rajshahi Education Board', nameBn: 'রাজশাহী শিক্ষা বোর্ড', category: 'general' },
  { id: 'cumilla', code: 'COM', nameEn: 'Cumilla Education Board', nameBn: 'কুমিল্লা শিক্ষা বোর্ড', category: 'general' },
  { id: 'jashore', code: 'JES', nameEn: 'Jashore Education Board', nameBn: 'যশোর শিক্ষা বোর্ড', category: 'general' },
  { id: 'barishal', code: 'BAR', nameEn: 'Barishal Education Board', nameBn: 'বরিশাল শিক্ষা বোর্ড', category: 'general' },
  { id: 'sylhet', code: 'SYL', nameEn: 'Sylhet Education Board', nameBn: 'সিলেট শিক্ষা বোর্ড', category: 'general' },
  { id: 'dinajpur', code: 'DIN', nameEn: 'Dinajpur Education Board', nameBn: 'দিনাজপুর শিক্ষা বোর্ড', category: 'general' },
  { id: 'mymensingh', code: 'MYM', nameEn: 'Mymensingh Education Board', nameBn: 'ময়মনসিংহ শিক্ষা বোর্ড', category: 'general' },
  // 2 Specialized National Boards
  { id: 'madrasah', code: 'MAD', nameEn: 'Bangladesh Madrasah Education Board', nameBn: 'বাংলাদেশ মাদ্রাসা শিক্ষা বোর্ড', category: 'specialized' },
  { id: 'bteb', code: 'TEC', nameEn: 'Bangladesh Technical Education Board (BTEB)', nameBn: 'বাংলাদেশ কারিগরি শিক্ষা বোর্ড (BTEB)', category: 'specialized' },
  // Higher Education Authorities
  { id: 'ugc', code: 'UGC', nameEn: 'University Grants Commission (Universities)', nameBn: 'বিশ্ববিদ্যালয় মঞ্জুরি কমিশন (UGC / বিশ্ববিদ্যালয়)', category: 'higher' },
  { id: 'nu', code: 'NU', nameEn: 'National University & Affiliated Colleges', nameBn: 'জাতীয় বিশ্ববিদ্যালয় ও অধিভুক্ত কলেজ', category: 'higher' },
];

export const INSTITUTION_TYPES: Array<{
  id: InstitutionTypeId;
  nameEn: string;
  nameBn: string;
  defaultBoardId: EducationBoardId;
}> = [
  { id: 'school_college', nameEn: 'School & College (SSC / HSC)', nameBn: 'স্কুল ও কলেজ (মাধ্যমিক / উচ্চমাধ্যমিক)', defaultBoardId: 'dhaka' },
  { id: 'polytechnic', nameEn: 'Polytechnic & Technical (BTEB)', nameBn: 'পলিটেকনিক ও কারিগরি ইনস্টিটিউট', defaultBoardId: 'bteb' },
  { id: 'public_university', nameEn: 'Public University', nameBn: 'পাবলিক বিশ্ববিদ্যালয়', defaultBoardId: 'ugc' },
  { id: 'private_university', nameEn: 'Private University', nameBn: 'প্রাইভেট বিশ্ববিদ্যালয়', defaultBoardId: 'ugc' },
  { id: 'medical_college', nameEn: 'Medical & Dental College', nameBn: 'মেডিকেল ও ডেন্টাল কলেজ', defaultBoardId: 'ugc' },
  { id: 'national_college', nameEn: 'National University & Govt. College', nameBn: 'জাতীয় বিশ্ববিদ্যালয় ও সরকারি কলেজ', defaultBoardId: 'nu' },
  { id: 'madrasah', nameEn: 'Madrasah (Dakhil / Alim / Fazil / Kamil)', nameBn: 'মাদ্রাসা (দাখিল / আলিম / ফাজিল / কামিল)', defaultBoardId: 'madrasah' },
];

// Complete Public Universities of Bangladesh (UGC Recognized)
export const PUBLIC_UNIVERSITY_ENTRIES: InstitutionEntry[] = [
  'University of Dhaka (DU)',
  'University of Rajshahi (RU)',
  'Bangladesh Agricultural University (BAU)',
  'Bangladesh University of Engineering and Technology (BUET)',
  'University of Chittagong (CU)',
  'Jahangirnagar University (JU)',
  'Islamic University, Bangladesh (IU)',
  'Shahjalal University of Science and Technology (SUST)',
  'Khulna University (KU)',
  'National University (NU)',
  'Bangladesh Open University (BOU)',
  'Bangladesh Medical University (BSMMU)',
  'Gazipur Agricultural University (BSMRAU)',
  'Hajee Mohammad Danesh Science and Technology University (HSTU)',
  'Mawlana Bhashani Science and Technology University (MBSTU)',
  'Patuakhali Science and Technology University (PSTU)',
  'Sher-e-Bangla Agricultural University (SAU)',
  'Chittagong University of Engineering and Technology (CUET)',
  'Rajshahi University of Engineering and Technology (RUET)',
  'Khulna University of Engineering and Technology (KUET)',
  'Dhaka University of Engineering and Technology (DUET)',
  'Noakhali Science and Technology University (NSTU)',
  'Jagannath University (JnU)',
  'Comilla University (CoU)',
  'Jatiya Kabi Kazi Nazrul Islam University (JKKNIU)',
  'Chattogram Veterinary and Animal Sciences University (CVASU)',
  'Sylhet Agricultural University (Sylhet AU)',
  'Jashore University of Science and Technology (JUST)',
  'Pabna University of Science and Technology (PUST)',
  'Begum Rokeya University, Rangpur (BRUR)',
  'Bangladesh University of Professionals (BUP)',
  'University of Barishal (BU)',
  'Gopalganj Science and Technology University (BSMRSTU)',
  'Bangladesh University of Textiles (BUTEX)',
  'Rangamati Science and Technology University (RMSTU)',
  'Bangladesh Maritime University (BMU)',
  'Islamic Arabic University (IAU)',
  'Chattogram Medical University (CMU)',
  'Rajshahi Medical University (RMU)',
  'Sylhet Medical University (SMU)',
  'Rabindra University, Bangladesh (RUB)',
  'University of Frontier Technology (BDU), Gazipur',
  'Netrokona University (Sheikh Hasina University)',
  'Khulna Agricultural University (KAU)',
  'Jamalpur Science and Technology University',
  'Aviation and Aerospace University, Bangladesh',
  'Chandpur Science and Technology University',
  'Kishoreganj University',
  'Hobiganj Agricultural University',
  'Sunamganj Science and Technology University',
  'Pirojpur Science and Technology University',
  'Naogaon University',
  'Mujibnagar University, Meherpur',
  'Kurigram Agricultural University',
  'Satkhira University of Science and Technology',
].map((name) => ({ name, type: 'public_university', boardId: 'ugc' }));

// Complete UGC-Approved Private Universities of Bangladesh
export const PRIVATE_UNIVERSITY_ENTRIES: InstitutionEntry[] = [
  'North South University (NSU)',
  'BRAC University (BRACU)',
  'Independent University, Bangladesh (IUB)',
  'American International University-Bangladesh (AIUB)',
  'East West University (EWU)',
  'Ahsanullah University of Science and Technology (AUST)',
  'Daffodil International University (DIU)',
  'United International University (UIU)',
  'University of Asia Pacific (UAP)',
  'International University of Business Agriculture and Technology (IUBAT)',
  'International Islamic University Chittagong (IIUC)',
  'Bangladesh University of Business and Technology (BUBT)',
  'Southeast University (SEU)',
  'Stamford University Bangladesh',
  'University of Liberal Arts Bangladesh (ULAB)',
  'Green University of Bangladesh (GUB)',
  'Uttara University',
  'Premier University, Chattogram',
  'City University, Dhaka',
  'Northern University Bangladesh (NUB)',
  'Primeasia University',
  'State University of Bangladesh (SUB)',
  'World University of Bangladesh (WUB)',
  'Eastern University',
  'Manarat International University (MIU)',
  'Asian University of Bangladesh (AUB)',
  'Bangladesh University',
  'Dhaka International University (DIU)',
  'Leading University, Sylhet',
  'Metropolitan University, Sylhet',
  'Sylhet International University (SIU)',
  'North East University Bangladesh (NEUB)',
  'Port City International University (PCIU)',
  'BGC Trust University Bangladesh',
  'Southern University Bangladesh',
  'East Delta University (EDU)',
  'Chittagong Independent University (CIU)',
  'University of Science and Technology Chittagong (USTC)',
  'University of Creative Technology Chittagong (UCTC)',
  'Varendra University, Rajshahi',
  'Khwaja Yunus Ali University (KYAU)',
  'Gono Bishwabidyalay, Savar',
  'Presidency University, Dhaka',
  'University of Information Technology and Sciences (UITS)',
  'Atish Dipankar University of Science and Technology (ADUST)',
  'Victoria University of Bangladesh (VUB)',
  'Royal University of Dhaka (RUD)',
  'Bangladesh Islami University (BIU)',
  'Prime University',
  'The Millennium University',
  'The People\'s University of Bangladesh',
  'Central Women\'s University',
  'Shanto-Mariam University of Creative Technology',
  'BGMEA University of Fashion and Technology (BUFT)',
  'Bangladesh University of Health Sciences (BUHS)',
  'ASA University Bangladesh (ASAUB)',
  'Hamdard University Bangladesh',
  'Z. H. Sikder University of Science and Technology',
  'Fareast International University',
  'European University of Bangladesh (EUB)',
  'Sonargaon University',
  'Canadian University of Bangladesh (CUB)',
  'German University Bangladesh',
  'Notre Dame University Bangladesh (NDUB)',
  'First Capital University of Bangladesh',
  'Rajshahi Science and Technology University (RSTU)',
  'North Western University, Khulna',
  'Northern University of Business and Technology Khulna (NUBTK)',
  'Cox\'s Bazar International University',
  'Ranada Prasad Shaha University (RPSU)',
  'Times University Bangladesh',
  'CCN University of Science and Technology',
  'Bangladesh Army University of Science and Technology (BAUST), Saidpur',
  'Bangladesh Army University of Engineering and Technology (BAUET), Qadirabad',
  'Bangladesh Army International University of Science and Technology (BAIUST), Cumilla',
  'University of Global Village (UGV), Barishal',
  'Global University Bangladesh (GUB), Barishal',
  'Anwer Khan Modern University',
  'Britannia University, Cumilla',
  'Feni University',
  'Sheikh Fazilatunnesa Mujib University, Jamalpur',
  'Rabindra Maitree University, Kushtia',
  'Central University of Science and Technology (CUST)',
  'University of South Asia',
  'Pundra University of Science and Technology, Bogura',
  'Ishakha International University, Kishoreganj',
  'EXIM Bank Agricultural University Bangladesh',
  'Tagore University of Creative Arts',
  'University of Scholars',
  'ZNRF University of Management Sciences (ZUMS)',
  'Bandarban University',
  'Trust University, Barishal',
  'International Standard University (ISU)',
  'University of Brahmanbaria',
  'Khulna Khan Bahadur Ahsanullah University',
  'R. T. M. Al-Kabir Technical University, Sylhet',
  'University of Skill Enrichment and Technology (USET)',
  'Microland University of Science and Technology',
  'Lalon University of Science and Arts, Kushtia',
  'Grameen University',
  'International Islamic University of Science and Technology Bangladesh',
  'N.P.I. University of Bangladesh, Manikganj',
  'University of Development Alternative (UODA)',
].map((name) => ({ name, type: 'private_university', boardId: 'ugc' }));

// All 49+ Government Polytechnic & Specialized Technical Institutes (BTEB)
export const POLYTECHNIC_ENTRIES: InstitutionEntry[] = [
  'Dhaka Polytechnic Institute',
  'Dhaka Mohila Polytechnic Institute',
  'Bangladesh Institute of Glass and Ceramics (BIGC)',
  'Graphic Arts Institute, Dhaka',
  'Chattogram Polytechnic Institute',
  'Chattogram Mohila Polytechnic Institute',
  'Bangladesh-Sweden Polytechnic Institute (Kaptai)',
  'Cumilla Polytechnic Institute',
  'Bangladesh Survey Institute, Cumilla',
  'Rajshahi Polytechnic Institute',
  'Rajshahi Mohila Polytechnic Institute',
  'Khulna Polytechnic Institute',
  'Khulna Mohila Polytechnic Institute',
  'Sylhet Polytechnic Institute',
  'Barishal Polytechnic Institute',
  'Rangpur Polytechnic Institute',
  'Mymensingh Polytechnic Institute',
  'Bogura Polytechnic Institute',
  'Pabna Polytechnic Institute',
  'Dinajpur Polytechnic Institute',
  'Faridpur Polytechnic Institute',
  'Tangail Polytechnic Institute',
  'Feni Polytechnic Institute',
  'Feni Computer Institute',
  'Jashore Polytechnic Institute',
  'Kushtia Polytechnic Institute',
  'Patuakhali Polytechnic Institute',
  'Barguna Polytechnic Institute',
  'Bhola Polytechnic Institute',
  'Brahmanbaria Polytechnic Institute',
  'Chandpur Polytechnic Institute',
  'Cox\'s Bazar Polytechnic Institute',
  'Lakshmipur Polytechnic Institute',
  'Noakhali Polytechnic Institute',
  'Gazipur Polytechnic Institute',
  'Gopalganj Polytechnic Institute',
  'Kishoreganj Polytechnic Institute',
  'Manikganj Polytechnic Institute',
  'Munshiganj Polytechnic Institute',
  'Narayanganj Polytechnic Institute',
  'Narsingdi Polytechnic Institute',
  'Shariatpur Polytechnic Institute',
  'Bagerhat Polytechnic Institute',
  'Jhenaidah Polytechnic Institute',
  'Magura Polytechnic Institute',
  'Satkhira Polytechnic Institute',
  'Sirajganj Polytechnic Institute',
  'Natore Polytechnic Institute',
  'Naogaon Polytechnic Institute',
  'Chapainawabganj Polytechnic Institute',
  'Kurigram Polytechnic Institute',
  'Thakurgaon Polytechnic Institute',
  'Moulvibazar Polytechnic Institute',
  'Habiganj Polytechnic Institute',
  'Sherpur Polytechnic Institute',
  'Daffodil Polytechnic Institute',
  'National Polytechnic Institute (NPI)',
].map((name) => ({ name, type: 'polytechnic', boardId: 'bteb' }));

// Government & Armed Forces Medical / Dental Colleges in Bangladesh
export const MEDICAL_COLLEGE_ENTRIES: InstitutionEntry[] = [
  'Dhaka Medical College (DMC)',
  'Sir Salimullah Medical College (SSMC)',
  'Shaheed Suhrawardy Medical College (ShSMC)',
  'Mugda Medical College, Dhaka',
  'Armed Forces Medical College (AFMC), Dhaka',
  'Dhaka Dental College',
  'Mymensingh Medical College (MMC)',
  'Chattogram Medical College (CMC)',
  'Rajshahi Medical College (RMC)',
  'Sylhet M. A. G. Osmani Medical College',
  'Sher-e-Bangla Medical College (SBMC), Barishal',
  'Rangpur Medical College (RpMC)',
  'Cumilla Medical College (CuMC)',
  'Khulna Medical College (KMC)',
  'Shaheed Ziaur Rahman Medical College, Bogura',
  'Faridpur Medical College',
  'Dinajpur Medical College (M. Abdur Rahim MC)',
  'Pabna Medical College',
  'Noakhali Medical College (Abdul Malek Ukil MC)',
  'Cox\'s Bazar Medical College',
  'Jashore Medical College',
  'Satkhira Medical College',
  'Kishoreganj Medical College (Shaheed Syed Nazrul Islam MC)',
  'Kushtia Medical College',
  'Gopalganj Medical College',
  'Gazipur Medical College (Shaheed Tajuddin Ahmad MC)',
  'Tangail Medical College',
  'Jamalpur Medical College',
  'Manikganj Medical College (Colonel Malek MC)',
  'Sirajganj Medical College (Shaheed M. Monsur Ali MC)',
  'Patuakhali Medical College',
  'Rangamati Medical College',
  'Netrokona Medical College',
  'Magura Medical College',
  'Naogaon Medical College',
  'Nilphamari Medical College',
  'Chandpur Medical College',
  'Sunamganj Medical College',
  'Bangladesh Medical College, Dhaka',
  'Ibrahim Medical College (BIRDEM)',
  'Holy Family Red Crescent Medical College',
].map((name) => ({ name, type: 'medical_college', boardId: 'ugc' }));

// Major Schools, Colleges & Cadet Colleges across ALL 9 General Boards + NU Colleges + Madrasahs
export const SCHOOL_COLLEGE_ENTRIES: InstitutionEntry[] = [
  // Dhaka Board
  { name: 'Notre Dame College, Dhaka', type: 'school_college', boardId: 'dhaka' },
  { name: 'Viqarunnisa Noon School and College', type: 'school_college', boardId: 'dhaka' },
  { name: 'Adamjee Cantonment College', type: 'school_college', boardId: 'dhaka' },
  { name: 'Holy Cross College, Dhaka', type: 'school_college', boardId: 'dhaka' },
  { name: 'Rajuk Uttara Model College', type: 'school_college', boardId: 'dhaka' },
  { name: 'Dhaka College', type: 'school_college', boardId: 'dhaka' },
  { name: 'Dhaka Residential Model College', type: 'school_college', boardId: 'dhaka' },
  { name: 'St. Joseph Higher Secondary School', type: 'school_college', boardId: 'dhaka' },
  { name: 'St. Gregory\'s High School and College', type: 'school_college', boardId: 'dhaka' },
  { name: 'Ideal School and College, Motijheel', type: 'school_college', boardId: 'dhaka' },
  { name: 'Monipur High School and College', type: 'school_college', boardId: 'dhaka' },
  { name: 'Willes Little Flower School and College', type: 'school_college', boardId: 'dhaka' },
  { name: 'Dhanmondi Government Boys\' High School', type: 'school_college', boardId: 'dhaka' },
  { name: 'Motijheel Government Boys\' High School', type: 'school_college', boardId: 'dhaka' },
  { name: 'Government Laboratory High School, Dhaka', type: 'school_college', boardId: 'dhaka' },
  { name: 'Birshreshtha Noor Mohammad Public College', type: 'school_college', boardId: 'dhaka' },
  { name: 'Birshreshtha Munshi Abdur Rouf Public College', type: 'school_college', boardId: 'dhaka' },
  { name: 'BAF Shaheen College, Dhaka', type: 'school_college', boardId: 'dhaka' },
  { name: 'BAF Shaheen College, Kurmitola', type: 'school_college', boardId: 'dhaka' },
  { name: 'Dhaka City College', type: 'school_college', boardId: 'dhaka' },
  { name: 'Milestone School and College', type: 'school_college', boardId: 'dhaka' },
  { name: 'Mirzapur Cadet College, Tangail', type: 'school_college', boardId: 'dhaka' },
  { name: 'Bindubashini Government Boys\' High School, Tangail', type: 'school_college', boardId: 'dhaka' },
  { name: 'Narayanganj Government Girls\' High School', type: 'school_college', boardId: 'dhaka' },
  { name: 'Faridpur Zilla School', type: 'school_college', boardId: 'dhaka' },
  { name: 'Kishoreganj Government Boys\' High School', type: 'school_college', boardId: 'dhaka' },
  { name: 'Savar Cantonment Public School and College', type: 'school_college', boardId: 'dhaka' },
  { name: 'Gazipur Cantonment Board High School', type: 'school_college', boardId: 'dhaka' },

  // Chattogram Board
  { name: 'Chittagong Collegiate School and College', type: 'school_college', boardId: 'chattogram' },
  { name: 'Dr. Khastagir Government Girls\' High School', type: 'school_college', boardId: 'chattogram' },
  { name: 'Government Muslim High School, Chattogram', type: 'school_college', boardId: 'chattogram' },
  { name: 'Chittagong College', type: 'school_college', boardId: 'chattogram' },
  { name: 'Government Hazi Muhammad Mohsin College', type: 'school_college', boardId: 'chattogram' },
  { name: 'Faujdarhat Cadet College', type: 'school_college', boardId: 'chattogram' },
  { name: 'Ispahani Public School and College, Chattogram', type: 'school_college', boardId: 'chattogram' },
  { name: 'Chittagong Cantonment Public College', type: 'school_college', boardId: 'chattogram' },
  { name: 'Nasirabad Government High School', type: 'school_college', boardId: 'chattogram' },
  { name: 'Cox\'s Bazar Government High School', type: 'school_college', boardId: 'chattogram' },
  { name: 'Rangamati Government High School', type: 'school_college', boardId: 'chattogram' },
  { name: 'Bandarban Government High School', type: 'school_college', boardId: 'chattogram' },
  { name: 'Khagrachari Government High School', type: 'school_college', boardId: 'chattogram' },

  // Rajshahi Board
  { name: 'Rajshahi Collegiate School', type: 'school_college', boardId: 'rajshahi' },
  { name: 'Rajshahi College', type: 'school_college', boardId: 'rajshahi' },
  { name: 'Rajshahi Government Girls\' High School', type: 'school_college', boardId: 'rajshahi' },
  { name: 'Rajshahi Cadet College', type: 'school_college', boardId: 'rajshahi' },
  { name: 'Pabna Cadet College', type: 'school_college', boardId: 'rajshahi' },
  { name: 'Pabna Zilla School', type: 'school_college', boardId: 'rajshahi' },
  { name: 'Bogura Zilla School', type: 'school_college', boardId: 'rajshahi' },
  { name: 'Government Azizul Haque College, Bogura', type: 'school_college', boardId: 'rajshahi' },
  { name: 'Armed Police Battalion Public School and College, Bogura', type: 'school_college', boardId: 'rajshahi' },
  { name: 'Joypurhat Girls\' Cadet College', type: 'school_college', boardId: 'rajshahi' },
  { name: 'Natore Government Boys\' High School', type: 'school_college', boardId: 'rajshahi' },
  { name: 'Naogaon K. D. Government High School', type: 'school_college', boardId: 'rajshahi' },
  { name: 'Sirajganj B. L. Government High School', type: 'school_college', boardId: 'rajshahi' },
  { name: 'Harimohan Government High School, Chapainawabganj', type: 'school_college', boardId: 'rajshahi' },

  // Cumilla Board
  { name: 'Comilla Zilla School', type: 'school_college', boardId: 'cumilla' },
  { name: 'Nawab Faizunnesa Government Girls\' High School', type: 'school_college', boardId: 'cumilla' },
  { name: 'Comilla Victoria Government College', type: 'school_college', boardId: 'cumilla' },
  { name: 'Comilla Cadet College', type: 'school_college', boardId: 'cumilla' },
  { name: 'Ispahani Public School and College, Cumilla', type: 'school_college', boardId: 'cumilla' },
  { name: 'Comilla Modern High School', type: 'school_college', boardId: 'cumilla' },
  { name: 'Feni Government Pilot High School', type: 'school_college', boardId: 'cumilla' },
  { name: 'Feni Girls\' Cadet College', type: 'school_college', boardId: 'cumilla' },
  { name: 'Noakhali Zilla School', type: 'school_college', boardId: 'cumilla' },
  { name: 'Hasan Ali Government High School, Chandpur', type: 'school_college', boardId: 'cumilla' },
  { name: 'Annada Government High School, Brahmanbaria', type: 'school_college', boardId: 'cumilla' },
  { name: 'Lakshmipur Adarsha Samad Government High School', type: 'school_college', boardId: 'cumilla' },

  // Jashore Board
  { name: 'Jessore Zilla School', type: 'school_college', boardId: 'jashore' },
  { name: 'Jessore Government Girls\' High School', type: 'school_college', boardId: 'jashore' },
  { name: 'Daud Public School and College, Jashore', type: 'school_college', boardId: 'jashore' },
  { name: 'Cantonment Public School and College, Jashore', type: 'school_college', boardId: 'jashore' },
  { name: 'Jhenaidah Cadet College', type: 'school_college', boardId: 'jashore' },
  { name: 'Khulna Zilla School', type: 'school_college', boardId: 'jashore' },
  { name: 'Government Coronation Girls\' High School, Khulna', type: 'school_college', boardId: 'jashore' },
  { name: 'Kushtia Zilla School', type: 'school_college', boardId: 'jashore' },
  { name: 'Satkhira Government High School', type: 'school_college', boardId: 'jashore' },
  { name: 'Bagerhat Government High School', type: 'school_college', boardId: 'jashore' },
  { name: 'Magura Government High School', type: 'school_college', boardId: 'jashore' },
  { name: 'Narail Government High School', type: 'school_college', boardId: 'jashore' },
  { name: 'Victoria Jubilee Government High School, Chuadanga', type: 'school_college', boardId: 'jashore' },

  // Barishal Board
  { name: 'Barishal Zilla School', type: 'school_college', boardId: 'barishal' },
  { name: 'Barishal Government Girls\' High School', type: 'school_college', boardId: 'barishal' },
  { name: 'Barishal Cadet College', type: 'school_college', boardId: 'barishal' },
  { name: 'Amrita Lal Dey College, Barishal', type: 'school_college', boardId: 'barishal' },
  { name: 'Patuakhali Government Jubilee High School', type: 'school_college', boardId: 'barishal' },
  { name: 'Bhola Government High School', type: 'school_college', boardId: 'barishal' },
  { name: 'Pirojpur Government High School', type: 'school_college', boardId: 'barishal' },
  { name: 'Barguna Zilla School', type: 'school_college', boardId: 'barishal' },
  { name: 'Jhalokati Government High School', type: 'school_college', boardId: 'barishal' },

  // Sylhet Board
  { name: 'Sylhet Government Pilot High School', type: 'school_college', boardId: 'sylhet' },
  { name: 'Sylhet Cadet College', type: 'school_college', boardId: 'sylhet' },
  { name: 'Blue Bird High School and College, Sylhet', type: 'school_college', boardId: 'sylhet' },
  { name: 'Jalalabad Cantonment Public School and College, Sylhet', type: 'school_college', boardId: 'sylhet' },
  { name: 'Sylhet Government Women\'s College', type: 'school_college', boardId: 'sylhet' },
  { name: 'Scholarshome, Sylhet', type: 'school_college', boardId: 'sylhet' },
  { name: 'Moulvibazar Government High School', type: 'school_college', boardId: 'sylhet' },
  { name: 'Habiganj Government High School', type: 'school_college', boardId: 'sylhet' },
  { name: 'Sunamganj Government Jubilee High School', type: 'school_college', boardId: 'sylhet' },

  // Dinajpur Board
  { name: 'Dinajpur Zilla School', type: 'school_college', boardId: 'dinajpur' },
  { name: 'Dinajpur Government Girls\' High School', type: 'school_college', boardId: 'dinajpur' },
  { name: 'Dinajpur Cantonment Public School and College', type: 'school_college', boardId: 'dinajpur' },
  { name: 'Rangpur Zilla School', type: 'school_college', boardId: 'dinajpur' },
  { name: 'Rangpur Cadet College', type: 'school_college', boardId: 'dinajpur' },
  { name: 'Cantonment Public School and College, Rangpur', type: 'school_college', boardId: 'dinajpur' },
  { name: 'Gaibandha Government Boys\' High School', type: 'school_college', boardId: 'dinajpur' },
  { name: 'Kurigram Government High School', type: 'school_college', boardId: 'dinajpur' },
  { name: 'Nilphamari Government High School', type: 'school_college', boardId: 'dinajpur' },
  { name: 'Lalmonirhat Government High School', type: 'school_college', boardId: 'dinajpur' },
  { name: 'Thakurgaon Government Boys\' High School', type: 'school_college', boardId: 'dinajpur' },
  { name: 'B. P. Government High School, Panchagarh', type: 'school_college', boardId: 'dinajpur' },

  // Mymensingh Board
  { name: 'Mymensingh Zilla School', type: 'school_college', boardId: 'mymensingh' },
  { name: 'Vidyamoyee Government Girls\' High School, Mymensingh', type: 'school_college', boardId: 'mymensingh' },
  { name: 'Mymensingh Girls\' Cadet College', type: 'school_college', boardId: 'mymensingh' },
  { name: 'Cantonment Public School and College, Momenshahi', type: 'school_college', boardId: 'mymensingh' },
  { name: 'Notre Dame College, Mymensingh', type: 'school_college', boardId: 'mymensingh' },
  { name: 'Jamalpur Zilla School', type: 'school_college', boardId: 'mymensingh' },
  { name: 'Sherpur Government Victoria Academy', type: 'school_college', boardId: 'mymensingh' },
  { name: 'Anjuman Adarsha Government High School, Netrokona', type: 'school_college', boardId: 'mymensingh' },

  // National University & Govt. University Colleges
  { name: 'Government Titumir College, Dhaka', type: 'national_college', boardId: 'nu' },
  { name: 'Eden Mohila College, Dhaka', type: 'national_college', boardId: 'nu' },
  { name: 'Dhaka College (NU / DU Affiliated)', type: 'national_college', boardId: 'nu' },
  { name: 'Government Bangla College, Dhaka', type: 'national_college', boardId: 'nu' },
  { name: 'Kabi Nazrul Government College, Dhaka', type: 'national_college', boardId: 'nu' },
  { name: 'Begum Badrunnesa Government Girls\' College', type: 'national_college', boardId: 'nu' },
  { name: 'Government Shaheed Suhrawardy College', type: 'national_college', boardId: 'nu' },
  { name: 'Ananda Mohan College, Mymensingh', type: 'national_college', boardId: 'nu' },
  { name: 'Brojomohun (BM) College, Barishal', type: 'national_college', boardId: 'nu' },
  { name: 'Carmichael College, Rangpur', type: 'national_college', boardId: 'nu' },
  { name: 'Murari Chand (MC) College, Sylhet', type: 'national_college', boardId: 'nu' },
  { name: 'Michael Madhusudan (MM) College, Jashore', type: 'national_college', boardId: 'nu' },
  { name: 'Government Brajalal (BL) College, Khulna', type: 'national_college', boardId: 'nu' },
  { name: 'Dinajpur Government College', type: 'national_college', boardId: 'nu' },
  { name: 'Rajshahi College (National University)', type: 'national_college', boardId: 'nu' },
  { name: 'Chittagong College (National University)', type: 'national_college', boardId: 'nu' },
  { name: 'Comilla Victoria Government College (NU)', type: 'national_college', boardId: 'nu' },
  { name: 'Tejgaon College, Dhaka', type: 'national_college', boardId: 'nu' },

  // Bangladesh Madrasah Education Board
  { name: 'Government Madrasah-e-Alia, Dhaka', type: 'madrasah', boardId: 'madrasah' },
  { name: 'Tamirul Millat Kamil Madrasah, Dhaka', type: 'madrasah', boardId: 'madrasah' },
  { name: 'Darunnajat Siddikia Kamil Madrasah', type: 'madrasah', boardId: 'madrasah' },
  { name: 'Government Madrasah-e-Alia, Sylhet', type: 'madrasah', boardId: 'madrasah' },
  { name: 'Jamea Ahmadia Sunnia Alia Kamil Madrasah, Chattogram', type: 'madrasah', boardId: 'madrasah' },
  { name: 'Sarsina Darussunnat Kamil Madrasah', type: 'madrasah', boardId: 'madrasah' },
  { name: 'Kaderia Tayyabia Alia Kamil Madrasah, Dhaka', type: 'madrasah', boardId: 'madrasah' },
  { name: 'Baitush Sharaf Adarsha Kamil Madrasah, Chattogram', type: 'madrasah', boardId: 'madrasah' },
  { name: 'Chattogram Nesaria Kamil Madrasah', type: 'madrasah', boardId: 'madrasah' },
  { name: 'Rajshahi Darus Salam Kamil Madrasah', type: 'madrasah', boardId: 'madrasah' },
];

export const ALL_INSTITUTIONS: InstitutionEntry[] = [
  ...PUBLIC_UNIVERSITY_ENTRIES,
  ...PRIVATE_UNIVERSITY_ENTRIES,
  ...POLYTECHNIC_ENTRIES,
  ...MEDICAL_COLLEGE_ENTRIES,
  ...SCHOOL_COLLEGE_ENTRIES,
];

export const POLYTECHNIC_OPTIONS = POLYTECHNIC_ENTRIES.map((e) => e.name);

export const DEPARTMENT_OPTIONS = [
  // School / HSC Streams
  'Science (বিজ্ঞান)',
  'Business Studies (ব্যবসায় শিক্ষা)',
  'Humanities (মানবিক)',
  // University & Polytechnic Engineering / Tech
  'Computer Science & Engineering (CSE)',
  'Computer Science & Technology (CST)',
  'Electrical & Electronic Engineering (EEE)',
  'Electrical Technology',
  'Electronics Technology',
  'Civil Engineering / Technology',
  'Mechanical Engineering / Technology',
  'Software Engineering',
  'Data Science & AI',
  'Architecture & Interior Design',
  'Textile Engineering / Technology',
  'Power Technology',
  'Automobile Technology',
  'RAC Technology',
  'Food Technology',
  // Business, Medical, Science & Arts
  'BBA / Business Administration',
  'Accounting & Finance',
  'Economics',
  'Law (LLB / LLM)',
  'English Literature & Linguistics',
  'Bangla',
  'MBBS / Medical Science',
  'BDS / Dental Surgery',
  'Pharmacy (B.Pharm)',
  'Public Health / Nursing',
  'Mathematics & Statistics',
  'Physics',
  'Chemistry',
  'Agriculture',
  'Islamic Studies / Arabic (Alim/Fazil/Kamil)',
] as const;

export const SEMESTER_OPTIONS = [
  // University & Polytechnic Semesters (1st - 12th)
  '1st Semester',
  '2nd Semester',
  '3rd Semester',
  '4th Semester',
  '5th Semester',
  '6th Semester',
  '7th Semester',
  '8th Semester',
  '9th Semester',
  '10th Semester',
  '11th Semester',
  '12th Semester',
  // School & College Classes (Bangladesh NCTB / Board)
  'Class 6 (JSC)',
  'Class 7 (JSC)',
  'Class 8 (JSC)',
  'Class 9 (SSC / Dakhil)',
  'Class 10 (SSC / Dakhil)',
  'HSC 1st Year (Class 11 / Alim)',
  'HSC 2nd Year (Class 12 / Alim)',
  // Honours / Degree / Medical / Masters
  '1st Year (Honours / Prof)',
  '2nd Year (Honours / Prof)',
  '3rd Year (Honours / Prof)',
  '4th Year (Honours / Prof)',
  '5th Year (Final Prof)',
  'Masters / Kamil',
] as const;

export function getSemestersForInstitutionType(type?: string): string[] {
  if (type === 'school_college') {
    return [
      'Class 6 (JSC)',
      'Class 7 (JSC)',
      'Class 8 (JSC)',
      'Class 9 (SSC / Dakhil)',
      'Class 10 (SSC / Dakhil)',
      'HSC 1st Year (Class 11 / Alim)',
      'HSC 2nd Year (Class 12 / Alim)',
      '1st Semester',
      '2nd Semester',
      '3rd Semester',
    ];
  }
  if (type === 'polytechnic') {
    return [
      '1st Semester',
      '2nd Semester',
      '3rd Semester',
      '4th Semester',
      '5th Semester',
      '6th Semester',
      '7th Semester',
      '8th Semester',
    ];
  }
  if (type === 'medical_college') {
    return [
      '1st Year (Honours / Prof)',
      '2nd Year (Honours / Prof)',
      '3rd Year (Honours / Prof)',
      '4th Year (Honours / Prof)',
      '5th Year (Final Prof)',
    ];
  }
  if (type === 'national_college') {
    return [
      '1st Year (Honours / Prof)',
      '2nd Year (Honours / Prof)',
      '3rd Year (Honours / Prof)',
      '4th Year (Honours / Prof)',
      'Masters / Kamil',
    ];
  }
  if (type === 'madrasah') {
    return [
      'Class 6 (JSC)',
      'Class 7 (JSC)',
      'Class 8 (JSC)',
      'Class 9 (SSC / Dakhil)',
      'Class 10 (SSC / Dakhil)',
      'HSC 1st Year (Class 11 / Alim)',
      'HSC 2nd Year (Class 12 / Alim)',
      '1st Year (Honours / Prof)',
      '2nd Year (Honours / Prof)',
      '3rd Year (Honours / Prof)',
      'Masters / Kamil',
    ];
  }
  if (type === 'public_university' || type === 'private_university') {
    return [
      '1st Semester',
      '2nd Semester',
      '3rd Semester',
      '4th Semester',
      '5th Semester',
      '6th Semester',
      '7th Semester',
      '8th Semester',
      '9th Semester',
      '10th Semester',
      '11th Semester',
      '12th Semester',
      '1st Year (Honours / Prof)',
      '2nd Year (Honours / Prof)',
      '3rd Year (Honours / Prof)',
      '4th Year (Honours / Prof)',
      'Masters / Kamil',
    ];
  }
  return [...SEMESTER_OPTIONS];
}

export const BATCH_OPTIONS = [
  '2019-20',
  '2020-21',
  '2021-22',
  '2022-23',
  '2023-24',
  '2024-25',
  '2025-26',
  '2026-27',
  'Spring 2025',
  'Summer 2025',
  'Fall 2025',
  'Spring 2026',
  'Summer 2026',
  'Fall 2026',
] as const;

export interface AcademicProfile {
  education_board?: string;
  institution_type?: string;
  polytechnic: string;
  department: string;
  semester: string;
  batch: string;
}

export function formatBoardName(boardId: string | undefined, lang: 'en' | 'bn'): string {
  if (!boardId) return '';
  const found = EDUCATION_BOARDS.find((b) => b.id === boardId);
  if (!found) return boardId;
  return lang === 'bn' ? found.nameBn : found.nameEn;
}

export function formatInstitutionTypeName(typeId: string | undefined, lang: 'en' | 'bn'): string {
  if (!typeId) return '';
  const found = INSTITUTION_TYPES.find((t) => t.id === typeId);
  if (!found) return typeId;
  return lang === 'bn' ? found.nameBn : found.nameEn;
}

export function getAcademicMatchScore(
  doc: PdfDocumentRecord,
  profile: AcademicProfile
): {
  score: number;
  reasons: Array<'sameBatchSemester' | 'samePolytechnic' | 'sameSemester' | 'sameDepartment' | 'sameBoard'>;
} {
  const reasons: Array<
    'sameBatchSemester' | 'samePolytechnic' | 'sameSemester' | 'sameDepartment' | 'sameBoard'
  > = [];
  let score = 0;

  const pBoard = (profile.education_board || '').trim().toLowerCase();
  const pPoly = profile.polytechnic.trim().toLowerCase();
  const pDept = profile.department.trim().toLowerCase();
  const pSem = profile.semester.trim().toLowerCase();
  const pBatch = profile.batch.trim().toLowerCase();

  const dBoard = (doc.education_board || '').trim().toLowerCase();
  const dPoly = (doc.polytechnic || '').trim().toLowerCase();
  const dDept = (doc.department || '').trim().toLowerCase();
  const dSem = (doc.semester || '').trim().toLowerCase();
  const dBatch = (doc.batch || '').trim().toLowerCase();

  const stripParen = (val: string) => val.replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
  const matchesSemester = Boolean(pSem && dSem && pSem === dSem);
  const matchesBatch = Boolean(pBatch && dBatch && pBatch === dBatch);
  const matchesInst = Boolean(pPoly && dPoly && pPoly === dPoly);
  const matchesDept = Boolean(
    pDept &&
      dDept &&
      (pDept === dDept || stripParen(pDept) === stripParen(dDept))
  );
  const matchesBoard = Boolean(pBoard && dBoard && pBoard === dBoard);

  if (matchesSemester && matchesBatch) {
    score += 55;
    reasons.push('sameBatchSemester');
  } else if (matchesSemester) {
    score += 30;
    reasons.push('sameSemester');
  }

  if (matchesBoard) {
    score += 15;
    reasons.push('sameBoard');
  }

  if (matchesInst && (matchesSemester || matchesDept || !pSem)) {
    score += 20;
    reasons.push('samePolytechnic');
  }

  if (matchesDept) {
    score += 15;
    reasons.push('sameDepartment');
  }

  if (!pSem && matchesBatch) {
    score += 20;
    reasons.push('sameBatchSemester');
  }

  return { score, reasons };
}

