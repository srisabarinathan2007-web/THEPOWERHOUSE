import type { PortfolioCategory, PortfolioItem, TeamMember } from '../types';

export const STUDIO_IMAGES = {
  studioProduction: '/src/assets/images/studio_cinema_production_1796695718753.jpg',
  commercialAuto: '/src/assets/images/portfolio_commercial_auto_1796695718408.jpg',
  weddingFilm: '/src/assets/images/portfolio_wedding_film_1796695719891.jpg',
  eventConcert: '/src/assets/images/portfolio_event_concert_1796695718738.jpg',
  fashionReel: '/src/assets/images/portfolio_fashion_reel_1796695718376.jpg',
  directorPortrait: '/src/assets/images/team_director_portrait_1796695718910.jpg',
};

export interface ServiceItem {
  id: string;
  index: string;
  title: string;
  description: string;
  deliverables: string;
  image?: string;
  visualType: 'cinema' | 'photo' | 'event' | 'shoot' | 'wedding' | 'reels' | 'commercial' | 'motion';
}

export const SERVICES_LIST: ServiceItem[] = [
  {
    id: 'video-editing',
    index: '01',
    title: 'VIDEO EDITING',
    description:
      'Professional video editing, transitions, color grading, sound design, and cinematic storytelling.',
    deliverables: '4K Master · DaVinci Color Grade · Spatial Audio Mix',
    image: STUDIO_IMAGES.studioProduction,
    visualType: 'cinema',
  },
  {
    id: 'photo-editing',
    index: '02',
    title: 'PHOTO EDITING',
    description:
      'Professional retouching, color correction, creative compositions, and image enhancement.',
    deliverables: 'RAW Grading · High-End Retouch · Print Calibration',
    image: STUDIO_IMAGES.fashionReel,
    visualType: 'photo',
  },
  {
    id: 'event-photography',
    index: '03',
    title: 'EVENT PHOTOGRAPHY',
    description:
      'Capturing memorable moments at college events, celebrations, functions, and special occasions.',
    deliverables: 'Multi-Photographer · Rapid Gallery · Same-Day Highlights',
    image: STUDIO_IMAGES.eventConcert,
    visualType: 'event',
  },
  {
    id: 'video-shoots',
    index: '04',
    title: 'VIDEO SHOOTS',
    description:
      'Professional video shooting, camera work, and cinematic production.',
    deliverables: 'Cinema Prime Lenses · Gimbal & Dolly · Pro Lighting Rig',
    visualType: 'shoot',
  },
  {
    id: 'wedding-films',
    index: '05',
    title: 'WEDDING PHOTOGRAPHY & CINEMATIC FILMS',
    description:
      'Wedding photography, cinematic wedding videos, and memorable storytelling.',
    deliverables: 'Candid Stills · Documentary Film · Teaser & Full Edit',
    image: STUDIO_IMAGES.weddingFilm,
    visualType: 'wedding',
  },
  {
    id: 'social-media-reels',
    index: '06',
    title: 'SOCIAL MEDIA REELS',
    description:
      'Instagram reels, promotional videos, short-form content, and creative edits.',
    deliverables: '9:16 Vertical Cut · Dynamic Pacing · Hook Optimization',
    visualType: 'reels',
  },
  {
    id: 'commercial-advertisement',
    index: '07',
    title: 'COMMERCIAL ADVERTISEMENT',
    description:
      'Business advertisements, promotional campaigns, and brand videos.',
    deliverables: 'Concept to Cut · Commercial Lighting · Broadcast Specs',
    image: STUDIO_IMAGES.commercialAuto,
    visualType: 'commercial',
  },
  {
    id: 'motion-graphics',
    index: '08',
    title: 'MOTION GRAPHICS',
    description:
      'Animated titles, logo animations, visual effects, and motion design.',
    deliverables: '3D Title Sequences · Logo Stings · VFX Compositing',
    visualType: 'motion',
  },
];

export const PORTFOLIO_CATEGORIES: Array<'All Projects' | PortfolioCategory> = [
  'All Projects',
  'Photography',
  'Video Editing',
  'Event Shoots',
  'Cinematic Videos',
  'Wedding Films',
  'Social Media Reels',
  'Commercial Projects',
];

export const PLACEHOLDER_PORTFOLIO: PortfolioItem[] = [
  {
    id: 'sample-commercial-auto',
    title: 'Obsidian Coupe — Night Studio Commercial',
    category: 'Commercial Projects',
    clientLabel: 'Showcase Sample',
    year: '2026',
    summary: 'Anamorphic studio commercial production lit with tungsten orange edge beams and concrete reflections.',
    details:
      'Shot in a blacked-out soundstage using cinema prime optics and programmable tungsten rim tubes. Graded for deep shadow retention and metallic specular roll-off.',
    mediaUrl: STUDIO_IMAGES.commercialAuto,
    mediaType: 'image',
    aspect: 'wide',
    featured: true,
  },
  {
    id: 'sample-wedding-golden',
    title: 'Golden Courtyard — Heritage Wedding Film',
    category: 'Wedding Films',
    clientLabel: 'Showcase Sample',
    year: '2026',
    summary: 'Documentary wedding film and candid editorial stills captured during golden hour.',
    details:
      'Two-camera cinema coverage paired with natural-light candid photography, edited into a narrative highlight film and archival print gallery.',
    mediaUrl: STUDIO_IMAGES.weddingFilm,
    mediaType: 'image',
    aspect: 'standard',
    featured: true,
  },
  {
    id: 'sample-event-stage',
    title: 'Mainstage Live — Arena Concert & Cultural Fest',
    category: 'Event Shoots',
    clientLabel: 'Showcase Sample',
    year: '2026',
    summary: 'High-energy multi-camera stage photography and live crowd atmosphere coverage.',
    details:
      'Telephoto stage framing balanced with wide crowd perspectives, capturing volumetric stage beams and live soundcheck storytelling.',
    mediaUrl: STUDIO_IMAGES.eventConcert,
    mediaType: 'image',
    aspect: 'standard',
  },
  {
    id: 'sample-fashion-reel',
    title: 'Sculpted Amber — Editorial Portrait & Reel',
    category: 'Photography',
    clientLabel: 'Showcase Sample',
    year: '2026',
    summary: 'High-contrast portrait direction and precision skin-tone retouching in dark studio lighting.',
    details:
      'Controlled single-key tungsten edge lighting with subtle fill ratios, paired with vertical 9:16 social cutdowns for campaign launch.',
    mediaUrl: STUDIO_IMAGES.fashionReel,
    mediaType: 'image',
    aspect: 'tall',
  },
  {
    id: 'sample-cinema-bts',
    title: 'Dolly Track Sequence — Narrative Production',
    category: 'Cinematic Videos',
    clientLabel: 'Showcase Sample',
    year: '2026',
    summary: 'Full cinema camera dolly rig production with live director monitoring and boom audio.',
    details:
      'Precision dolly track movement synced with atmospheric studio haze and warm tungsten backlights for dramatic narrative depth.',
    mediaUrl: STUDIO_IMAGES.studioProduction,
    mediaType: 'image',
    aspect: 'wide',
  },
  {
    id: 'sample-video-edit',
    title: 'Tempo & Grade — High-Impact Reel Cut',
    category: 'Video Editing',
    clientLabel: 'Showcase Sample',
    year: '2026',
    summary: 'Rhythm-locked editing, speed-ramping, sound design, and cinema film emulation.',
    details:
      'Delivered across 16:9 cinema master and 9:16 vertical social formats with custom foley stems and dynamic title cards.',
    mediaUrl: STUDIO_IMAGES.directorPortrait,
    mediaType: 'image',
    aspect: 'standard',
  },
];

export const PLACEHOLDER_TEAM: TeamMember[] = [
  {
    id: 'team-rohan',
    name: 'Rohan',
    role: 'Creative Director & Lead Cinematographer',
    bio: 'Leads narrative cinematography, commercial camera direction, and visual storytelling across every studio production.',
    photoUrl: STUDIO_IMAGES.studioProduction,
    socialUrl: 'https://wa.me/919514786331',
    orderIndex: 1,
  },
  {
    id: 'team-sabari',
    name: 'Sabari',
    role: 'Executive Producer & Post-Production Lead',
    bio: 'Oversees client productions, color grading, sound design, motion graphics, and final master delivery.',
    photoUrl: STUDIO_IMAGES.directorPortrait,
    socialUrl: 'https://wa.me/919080778261',
    orderIndex: 2,
  },
  {
    id: 'team-crew',
    name: 'Production Collective',
    role: 'Photography, Reels & Motion Unit',
    bio: 'Specialized event photographers, Gimbal operators, and 3D motion artists collaborating on multi-crew shoots.',
    photoUrl: STUDIO_IMAGES.fashionReel,
    socialUrl: '#contact',
    orderIndex: 3,
  },
];

export interface PackageCategoryItem {
  id: string;
  category: string;
  serviceTarget: string;
  audience: string;
  summary: string;
  includes: string[];
}

export const PACKAGES_LIST: PackageCategoryItem[] = [
  {
    id: 'pkg-video-editing',
    category: 'Video Editing Packages',
    serviceTarget: 'VIDEO EDITING',
    audience: 'For creators, films & agencies',
    summary: 'Frame-accurate assembly, DaVinci Resolve color grading, sound design, and final 4K mastering.',
    includes: [
      'Narrative pacing & clean transition design',
      'Custom color grading & LUT matching',
      'Audio cleanup, SFX & music licensing sync',
      'Dedicated revision cycles & master exports',
    ],
  },
  {
    id: 'pkg-photo-editing',
    category: 'Photo Editing Packages',
    serviceTarget: 'PHOTO EDITING',
    audience: 'For brands, portraits & campaigns',
    summary: 'High-precision RAW color correction, natural skin & texture retouching, and print-ready exports.',
    includes: [
      'RAW exposure & tonal calibration',
      'Editorial retouching & blemish cleanup',
      'Creative compositing & sky/backdrop work',
      'Web & print color-profile delivery',
    ],
  },
  {
    id: 'pkg-event-photo',
    category: 'Event Photography Packages',
    serviceTarget: 'EVENT PHOTOGRAPHY',
    audience: 'For college fests, corporate & live events',
    summary: 'Full-day or multi-day coverage with candid storytelling, stage framing, and rapid turnaround.',
    includes: [
      'Lead & secondary event photographers',
      'Stage, backstage & crowd coverage',
      'Curated highlight batch within 24 hours',
      'Full high-resolution private client gallery',
    ],
  },
  {
    id: 'pkg-video-shoot',
    category: 'Cinematic Video Shoot Packages',
    serviceTarget: 'VIDEO SHOOTS',
    audience: 'For brand films, music & narrative shoots',
    summary: 'Complete on-set camera crew, cinema optics, stabilized movement, and studio lighting setups.',
    includes: [
      '4K/6K cinema camera & prime lens kit',
      'Gimbal, slider & studio key lighting rig',
      'On-set director & camera operator',
      'Synced multi-track production audio',
    ],
  },
  {
    id: 'pkg-wedding',
    category: 'Wedding Packages',
    serviceTarget: 'WEDDING PHOTOGRAPHY & CINEMATIC FILMS',
    audience: 'For intimate & multi-day celebrations',
    summary: 'Timeless candid wedding photography paired with emotionally driven cinematic wedding films.',
    includes: [
      'Candid & traditional photography crew',
      'Cinematic highlight trailer & full feature film',
      'Drone & multi-cam ceremony coverage',
      'Archival online delivery & preview cuts',
    ],
  },
  {
    id: 'pkg-social-reels',
    category: 'Social Media Content Packages',
    serviceTarget: 'SOCIAL MEDIA REELS',
    audience: 'For growing brands & personal channels',
    summary: 'Monthly or campaign-based vertical video production engineered for retention and visual punch.',
    includes: [
      'Concept scripting & shot-list planning',
      'Dynamic 9:16 shooting & kinetic captions',
      'Trend-aware pacing & motion graphics',
      'Batch export ready for Instagram & Shorts',
    ],
  },
];

export const CONTACTS = [
  {
    name: 'Rohan',
    role: 'Creative Direction & Production',
    phoneDisplay: '+91 95147 86331',
    whatsappUrl: 'https://wa.me/919514786331',
  },
  {
    name: 'Sabari',
    role: 'Client Management & Post-Production',
    phoneDisplay: '+91 90807 78261',
    whatsappUrl: 'https://wa.me/919080778261',
  },
];
