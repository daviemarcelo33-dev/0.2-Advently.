export interface VerifiedSdaSource {
  id: string;
  section:
    | 'daily'
    | 'bible-study'
    | 'news'
    | 'mission'
    | 'learn'
    | 'events'
    | 'music'
    | 'crisis'
    | 'knowledge';
  name: string;
  organization: string;
  url: string;
  description: string;
}

export const VERIFIED_SDA_SOURCES: VerifiedSdaSource[] = [
  // Daily With God & Prayer
  {
    id: 'src-revival',
    section: 'daily',
    name: 'Revival & Reformation',
    organization: 'General Conference of Seventh-day Adventists',
    url: 'https://www.revivalandreformation.org',
    description: 'Official daily devotionals, Bible reading plans, and 100 Days of Prayer resources.',
  },
  {
    id: 'src-10days',
    section: 'daily',
    name: 'Ten Days of Prayer',
    organization: 'GC Ministerial Association',
    url: 'https://www.tendaysofprayer.org',
    description: 'Annual global January prayer initiative with multilingual daily guides.',
  },
  {
    id: 'src-egw',
    section: 'daily',
    name: 'EGW Writings',
    organization: 'Ellen G. White Estate',
    url: 'https://www.egwwritings.org',
    description: 'Official digital library of Ellen G. White devotionals and writings in multiple languages.',
  },

  // Bible Study & Sabbath School
  {
    id: 'src-absg',
    section: 'bible-study',
    name: 'Adult Bible Study Guide',
    organization: 'GC Sabbath School Department',
    url: 'https://adultbiblestudyguide.org',
    description: 'Official quarterly Sabbath School Bible study guides.',
  },
  {
    id: 'src-ssnet',
    section: 'bible-study',
    name: 'Sabbath School Net',
    organization: 'SSNet Study Resource',
    url: 'https://ssnet.org',
    description: 'Weekly and daily Sabbath School lesson discussions and study notes.',
  },
  {
    id: 'src-sspm',
    section: 'bible-study',
    name: 'Sabbath School & Personal Ministries',
    organization: 'General Conference',
    url: 'https://www.sabbathschoolpersonalministries.org',
    description: 'Official leader resources, small group guides, and ministry tools.',
  },

  // Global Alerts & Official News
  {
    id: 'src-ann',
    section: 'news',
    name: 'Adventist News Network (ANN)',
    organization: 'Official News Agency of the SDA Church',
    url: 'https://adventist.news',
    description: 'Verified global church news, press releases, and regional updates.',
  },
  {
    id: 'src-ar',
    section: 'news',
    name: 'Adventist Review',
    organization: 'Flagship SDA Journal',
    url: 'https://www.adventistreview.org',
    description: 'Official features, news analysis, and church life reporting.',
  },
  {
    id: 'src-gc',
    section: 'news',
    name: 'Adventist.org',
    organization: 'SDA World Church Official Portal',
    url: 'https://www.adventist.org',
    description: 'Official global church portal, statements, and world church directory.',
  },

  // Mission & Volunteering
  {
    id: 'src-mission',
    section: 'mission',
    name: 'Adventist Mission',
    organization: 'General Conference Office of Adventist Mission',
    url: 'https://www.adventistmission.org',
    description: 'Official mission quarterlies, 13th Sabbath projects, and missionary stories.',
  },
  {
    id: 'src-avs',
    section: 'mission',
    name: 'Adventist Volunteer Service (AVS)',
    organization: 'General Conference',
    url: 'https://www.adventistvolunteers.org',
    description: 'Official global short-term and long-term volunteer service placement portal.',
  },
  {
    id: 'src-adra',
    section: 'mission',
    name: 'ADRA International',
    organization: 'Adventist Development and Relief Agency',
    url: 'https://adra.org',
    description: 'Global humanitarian development, clean water, education, and community relief.',
  },

  // Learn & Education
  {
    id: 'src-alc',
    section: 'learn',
    name: 'Adventist Learning Community',
    organization: 'NAD Office of Education',
    url: 'https://www.adventistlearningcommunity.com',
    description: 'Continuing education courses, ministry training, and educator resources.',
  },
  {
    id: 'src-ed',
    section: 'learn',
    name: 'Adventist Education (GC)',
    organization: 'GC Education Department',
    url: 'https://www.adventist.education',
    description: 'Official global Seventh-day Adventist education framework and resources.',
  },
  {
    id: 'src-nad-ed',
    section: 'learn',
    name: 'AdventistEducation.org',
    organization: 'North American Division Education',
    url: 'https://adventisteducation.org',
    description: 'Curriculum standards, school directory, and teacher development.',
  },
  {
    id: 'src-whiteestate',
    section: 'learn',
    name: 'Ellen G. White Estate',
    organization: 'Official Historical & Research Archive',
    url: 'https://whiteestate.org',
    description: 'Verified historical research, biographies, and study guides.',
  },

  // Events
  {
    id: 'src-ev-10days',
    section: 'events',
    name: 'Ten Days of Prayer Schedule',
    organization: 'GC Ministerial Association',
    url: 'https://www.tendaysofprayer.org',
    description: 'Annual global January prayer event dates and downloadable kits.',
  },
  {
    id: 'src-ev-hopetv',
    section: 'events',
    name: 'Hope Channel',
    organization: 'Official SDA Television Network',
    url: 'https://hopetv.org',
    description: 'Live global broadcasts, church programmes, and evangelistic series.',
  },

  // Music & Hymnal
  {
    id: 'src-hymnary',
    section: 'music',
    name: 'Hymnary.org — SDA Hymnal (1985)',
    organization: 'Calvin Institute Hymnary Index',
    url: 'https://hymnary.org/hymnal/SDAH1985',
    description: 'Comprehensive historical metadata, composers, tunes, and meters for 1985 SDAH.',
  },
  {
    id: 'src-advhymns',
    section: 'music',
    name: 'Adventist Hymns Directory',
    organization: 'SDA Hymnal Topical & Meter Index',
    url: 'https://adventisthymns.com',
    description: 'Numerical, alphabetical, topical, and scriptural SDA Hymnal reference.',
  },

  // Crisis & Emergency
  {
    id: 'src-crisis-adra',
    section: 'crisis',
    name: 'ADRA Emergency Response',
    organization: 'Adventist Development and Relief Agency',
    url: 'https://adra.org',
    description: 'Official Adventist disaster response and humanitarian relief updates.',
  },
  {
    id: 'src-crisis-gc',
    section: 'crisis',
    name: 'Official SDA Church Statements',
    organization: 'Seventh-day Adventist World Church',
    url: 'https://www.adventist.org',
    description: 'Authoritative denominational guidance and global office contacts.',
  },

  // Knowledge Library
  {
    id: 'src-beliefs',
    section: 'knowledge',
    name: '28 Fundamental Beliefs',
    organization: 'Seventh-day Adventist World Church',
    url: 'https://www.adventist.org/beliefs/',
    description: 'Official statements of faith grouped across Scripture, salvation, church, and hope.',
  },
  {
    id: 'src-kb-egw',
    section: 'knowledge',
    name: 'EGW Writings Research Portal',
    organization: 'Ellen G. White Estate',
    url: 'https://www.egwwritings.org',
    description: 'Searchable archive of Ellen G. White books, letters, and manuscripts.',
  },
];

export const SDAH_SECTIONS: {id: string; label: string; min: number; max: number}[] = [
  {id: 'all', label: 'All Entries', min: 1, max: 9999},
  {id: 'sdah', label: 'Official SDAH (1–695)', min: 1, max: 695},
  {id: 'adoration', label: 'Adoration & Praise (1–38)', min: 1, max: 38},
  {id: 'morning', label: 'Morning Worship (39–45)', min: 39, max: 45},
  {id: 'evening', label: 'Evening Worship (46–58)', min: 46, max: 58},
  {id: 'closing', label: 'Closing Hymns (59–64)', min: 59, max: 64},
  {id: 'sabbath', label: 'The Sabbath (65–89)', min: 65, max: 89},
  {id: 'god', label: 'Trinity & God (90–118)', min: 90, max: 118},
  {id: 'jesus', label: 'Jesus Christ (119–264)', min: 119, max: 264},
  {id: 'spirit', label: 'Holy Spirit (265–271)', min: 265, max: 271},
  {id: 'scripture', label: 'Holy Scriptures (272–276)', min: 272, max: 276},
  {id: 'gospel', label: 'Gospel & Salvation (277–367)', min: 277, max: 367},
  {id: 'church', label: 'Church & Mission (368–437)', min: 368, max: 437},
  {id: 'life', label: 'Christian Life (438–634)', min: 438, max: 634},
  {id: 'home', label: 'Home, Youth & Children (635–682)', min: 635, max: 682},
  {id: 'responses', label: 'Responses & Amens (683–695)', min: 683, max: 695},
  {id: 'supplemental', label: 'Supplemental Songs (696+)', min: 696, max: 9999},
];

export function getVerifiedSources(section: VerifiedSdaSource['section']) {
  return VERIFIED_SDA_SOURCES.filter((s) => s.section === section);
}
