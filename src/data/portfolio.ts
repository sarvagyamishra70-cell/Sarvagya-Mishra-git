export type ArtCategory = 'all' | 'sketch' | 'pyro';

export interface ArtworkItem {
  id: string;
  category: Exclude<ArtCategory, 'all'>;
  title: string;
  src: string;
}

export interface TechProject {
  id: string;
  badge: string;
  title: string;
  description: string;
  image: string;
  imageAlt: string;
  videoSrc?: string;
  url?: string;
}

export const PORTRAIT_IMAGE = '/assets/portfolio/asset_01.jpg';

export const PERSONAL_TRAITS = [
  'Curious',
  'Creative',
  'Learning by doing',
  'Independent thinker',
];

export const ARTWORKS: ArtworkItem[] = [
  { id: 'art-1', category: 'sketch', title: 'Pencil portrait', src: '/assets/portfolio/asset_05.jpg' },
  { id: 'art-2', category: 'pyro', title: 'Pyrography on wood', src: '/assets/portfolio/asset_06.jpg' },
  { id: 'art-3', category: 'sketch', title: 'Pencil portrait', src: '/assets/portfolio/asset_07.jpg' },
  { id: 'art-4', category: 'sketch', title: 'Pencil portrait', src: '/assets/portfolio/asset_08.jpg' },
  { id: 'art-5', category: 'sketch', title: 'Pencil portrait', src: '/assets/portfolio/asset_09.jpg' },
  { id: 'art-6', category: 'pyro', title: 'Pyrography on wood', src: '/assets/portfolio/asset_10.jpg' },
  { id: 'art-7', category: 'sketch', title: 'Pencil portrait', src: '/assets/portfolio/asset_11.jpg' },
  { id: 'art-8', category: 'sketch', title: 'Pencil portrait', src: '/assets/portfolio/asset_12.jpg' },
];

export const TECH_PROJECTS: TechProject[] = [
  {
    id: 'go-offline',
    badge: 'Music App',
    title: 'Go Offline',
    description:
      'An offline music player for locally stored music, with a simple, lightweight interface.',
    image: '/assets/portfolio/asset_02.jpg',
    imageAlt: 'Go Offline app screenshots',
  },
  {
    id: 'petrol-pump-manager',
    badge: 'App concept',
    title: 'Petrol Pump Manager',
    description:
      'An application concept for managing petrol pump operations — fuel stock, sales, expenses, reports and business activity.',
    image: '/assets/portfolio/asset_03.jpg',
    imageAlt: 'Petrol Pump Manager app screenshots',
  },
  {
    id: 'nagartrack',
    badge: 'App',
    title: 'NagarTrack',
    description:
      'A smart attendance and field-tracking app: register workers, mark attendance, organize teams in workspaces, and search and manage staff records. Works in offline mode with data saved on the device.',
    image: '/assets/portfolio/asset_04.jpg',
    imageAlt: 'NagarTrack app screenshots',
  },
];

export const NAGARI_MART_VIDEO = '/assets/aistudio/1000354299_72a8c48e.mp4';

export const FEATURED_WEBSITE = {
  id: 'nagari-mart',
  badge: 'Live Website',
  title: 'Nagari Mart',
  description:
    'A local food & grocery delivery website — browse restaurants, street food, and daily essentials with fast ordering via WhatsApp.',
  url: 'https://nagrimart.nagrimart.workers.dev/',
  hostname: 'nagrimart.nagrimart.workers.dev',
  videoSrc: NAGARI_MART_VIDEO,
};

export const PHONE_PROJECTS: TechProject[] = [
  {
    id: 'nagari-mart-phone',
    badge: FEATURED_WEBSITE.badge,
    title: FEATURED_WEBSITE.title,
    description: FEATURED_WEBSITE.description,
    image: '',
    imageAlt: 'Nagari Mart app screen recording',
    videoSrc: NAGARI_MART_VIDEO,
    url: FEATURED_WEBSITE.url,
  },
  ...TECH_PROJECTS,
];

export const INTERESTS = [
  'Movies & TV',
  'Music',
  'Filmmaking & storytelling',
  'Creative games',
  'Artificial intelligence',
  'New creative tools',
  'How things work',
];

export const SKILLS = [
  'Pencil sketching & portraits',
  'Pyrography',
  'Creative visual design',
  'Basic computer skills',
  'Basic MS Excel',
  'Internet & email',
  'Experimenting with AI tools',
  'Creative problem-solving',
];
