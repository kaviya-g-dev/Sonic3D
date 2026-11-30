import { BatteryEstimate, FinishId, HeadphoneFinish, HotspotSpec, Product } from '../types';

export const HEADPHONE_FINISHES: Record<FinishId, HeadphoneFinish> = {
  'matte-black': {
    id: 'matte-black',
    name: 'Matte Black',
    swatchHex: '#1c1c21',
    shellColor: '#1a1a1f',
    yokeColor: '#2c2c34',
    cushionColor: '#131316',
    accentColor: '#a1a1aa',
    rimLightColor: '#e4e4e7',
    rimIntensity: 2.2,
    metalness: 0.28,
    roughness: 0.56,
    clearcoat: 0.14,
    anisotropy: 0.2,
    price: 399,
    sku: 'VL-01-BLK',
    finishNote: 'Bead-blasted obsidian polymer with graphite steel yokes',
  },
  'neon-cyan': {
    id: 'neon-cyan',
    name: 'Neon Cyan',
    swatchHex: '#06b6d4',
    shellColor: '#0e3744',
    yokeColor: '#155e75',
    cushionColor: '#0f161b',
    accentColor: '#22d3ee',
    rimLightColor: '#06b6d4',
    rimIntensity: 3.4,
    metalness: 0.68,
    roughness: 0.24,
    clearcoat: 0.88,
    anisotropy: 0.5,
    price: 419,
    sku: 'VL-01-CYN',
    finishNote: 'Anodized electric cyan lacquer with luminous trim ring',
  },
  'crimson-red': {
    id: 'crimson-red',
    name: 'Crimson Red',
    swatchHex: '#dc2626',
    shellColor: '#7f1d1d',
    yokeColor: '#450a0a',
    cushionColor: '#181213',
    accentColor: '#f87171',
    rimLightColor: '#ef4444',
    rimIntensity: 3.2,
    metalness: 0.74,
    roughness: 0.22,
    clearcoat: 0.92,
    anisotropy: 0.55,
    price: 419,
    sku: 'VL-01-RED',
    finishNote: 'Deep metallic crimson clearcoat with dark ruby yokes',
  },
  'titanium-silver': {
    id: 'titanium-silver',
    name: 'Titanium Silver',
    swatchHex: '#d4d4d8',
    shellColor: '#cfd0d6',
    yokeColor: '#9ca3af',
    cushionColor: '#222227',
    accentColor: '#ffffff',
    rimLightColor: '#f8fafc',
    rimIntensity: 2.8,
    metalness: 0.94,
    roughness: 0.17,
    clearcoat: 0.42,
    anisotropy: 0.85,
    price: 429,
    sku: 'VL-01-SLV',
    finishNote: 'Brushed Grade-5 aerospace titanium with satin specular sheen',
  },
};

export const FINISH_LIST: HeadphoneFinish[] = [
  HEADPHONE_FINISHES['matte-black'],
  HEADPHONE_FINISHES['neon-cyan'],
  HEADPHONE_FINISHES['crimson-red'],
  HEADPHONE_FINISHES['titanium-silver'],
];

export const HOTSPOT_SPECS: HotspotSpec[] = [
  {
    id: 'headband',
    index: '01',
    title: 'Spring-Steel Acoustic Arch',
    subtitle: 'Weight-Distributing Headband',
    metric: '268 g Total',
    description:
      'Dual-density perforated calfskin crown cushion over a memory spring-steel core engineered for zero hotspot clamping across 12-hour studio sessions.',
    assembledPos: [0, 1.24, 0],
    explodedPos: [0, 1.92, 0],
  },
  {
    id: 'drivers',
    index: '02',
    title: '40 mm Beryllium Drivers',
    subtitle: 'Ultra-Low Distortion Transducer',
    metric: '10 Hz – 40 kHz',
    description:
      'Custom vapor-deposited beryllium dome paired with a pure copper voice coil and N52 neodymium ring magnet for <0.08% THD across the spectrum.',
    assembledPos: [0.68, -0.22, 0.2],
    explodedPos: [0.92, -0.22, 0.34],
  },
  {
    id: 'shells',
    index: '03',
    title: 'Acoustic Chamber & Hybrid ANC',
    subtitle: '8-Mic Adaptive Isolation',
    metric: '-48 dB ANC',
    description:
      'CNC-milled resonance-damped ear cup housing dual-core DSP silicon, 8 beamforming microphones, and lossless aptX / USB-C 24-bit/96kHz audio.',
    assembledPos: [-0.88, -0.22, 0.15],
    explodedPos: [-1.45, -0.22, 0.25],
  },
  {
    id: 'cushions',
    index: '04',
    title: 'Acoustic Seal Ear Cushions',
    subtitle: 'Magnetic Memory-Foam Rings',
    metric: '54 hrs Battery',
    description:
      'Slow-rebound viscoelastic memory foam wrapped in breathable micro-perforated lambskin with magnetic quick-release bayonet mounts.',
    assembledPos: [0.54, -0.45, 0.34],
    explodedPos: [0.46, -0.45, 0.44],
  },
];

export const ENGINEERING_HIGHLIGHTS = [
  { value: '40 mm', label: 'Beryllium Planar Drivers' },
  { value: '-48 dB', label: '8-Mic Adaptive ANC' },
  { value: '54 hrs', label: 'Lossless Battery Endurance' },
  { value: '10 Hz – 40 kHz', label: 'Studio Frequency Range' },
];

export const VARIANT_SWATCH_HEX: Record<string, string> = {
  'Matte Black': '#1c1c21',
  'Neon Cyan': '#06b6d4',
  'Crimson Red': '#dc2626',
  'Titanium Silver': '#d4d4d8',
  'Graphite Cyan': '#0891b2',
  'Gunmetal Slate': '#52525b',
  'Brushed Titanium': '#71717a',
  'Obsidian Charcoal': '#27272a',
};

export const PRODUCTS: Product[] = [
  {
    id: 'valence-one',
    name: 'Valence One Wireless',
    category: 'Headphones',
    edition: 'Pro Series',
    availability: 'In Stock',
    tags: ['wireless', 'anc', 'beryllium', 'usb-c', 'lossless', 'flagship', 'studio'],
    tagline: 'Flagship ANC · 40 mm Beryllium Drivers',
    price: 399,
    image: '/src/assets/images/product_valence_one_1795964345714.jpg',
    badge: 'Pro Series',
    description:
      'Reference-grade wireless studio headphones milled from aerospace aluminum and acoustic polymer, delivering 54 hours of uninterrupted lossless listening.',
    defaultFinish: 'Matte Black',
    finishes: ['Matte Black', 'Neon Cyan', 'Crimson Red', 'Titanium Silver'],
    linked3DFinishId: 'matte-black',
    rating: 4.9,
    reviewCount: 218,
    reviewSummary:
      'Praised for neutral beryllium transient speed, deep -48 dB cabin isolation, and zero-fatigue clamping force.',
    specs: [
      { label: 'Transducer', value: '40 mm Beryllium Dome' },
      { label: 'Frequency Response', value: '10 Hz – 40,000 Hz' },
      { label: 'Noise Cancellation', value: 'Hybrid 8-Mic (-48 dB)' },
      { label: 'Battery & USB-C', value: '54 hrs · 24-bit / 96 kHz' },
    ],
    reviews: [
      {
        id: 'rev-v1-1',
        author: 'Marcus Halvorsen',
        role: 'Mastering Engineer',
        rating: 5,
        date: 'Oct 2026',
        verifiedVariant: 'Matte Black',
        comment:
          'USB-C lossless mode translates mix balances on flights cleanly without the bloated low-mid shelf typical of ANC cans.',
      },
      {
        id: 'rev-v1-2',
        author: 'Elena Sato',
        role: 'Film Score Producer',
        rating: 5,
        date: 'Sep 2026',
        verifiedVariant: 'Titanium Silver',
        comment:
          'Wore them through a 10-hour Tokyo-to-LA edit session—the lambskin cushions never trapped heat and the hinge stayed silent.',
      },
    ],
  },
  {
    id: 'valence-studio-pro',
    name: 'Valence Studio Pro',
    category: 'Headphones',
    edition: 'Limited',
    availability: 'Limited',
    tags: ['planar', 'open-back', 'mastering', 'titanium', 'audiophile', 'wired'],
    tagline: 'Open-Back Planar Magnetic Reference',
    price: 549,
    image: '/src/assets/images/product_valence_studio_1795964346682.jpg',
    badge: 'Limited Run',
    description:
      'Designed for critical mastering rooms. Features a 98 mm ultra-thin planar diaphragm behind CNC-slotted titanium grilles for zero-resonance soundstage.',
    defaultFinish: 'Titanium Silver',
    finishes: ['Titanium Silver', 'Matte Black'],
    linked3DFinishId: 'titanium-silver',
    rating: 4.9,
    reviewCount: 94,
    reviewSummary:
      'Audiophiles highlight pinpoint stereo imaging, linear bass extension down to 12 Hz, and machined titanium rigidity.',
    specs: [
      { label: 'Transducer', value: '98 mm Planar Magnetic' },
      { label: 'Impedance', value: '32 Ω · 101 dB/mW' },
      { label: 'Cable Termination', value: 'Dual Mini-XLR to 6.35 mm' },
      { label: 'Chassis Weight', value: '345 g Machined Titanium' },
    ],
    reviews: [
      {
        id: 'rev-sp-1',
        author: 'Daniel Okafor',
        role: 'Acoustic Consultant',
        rating: 5,
        date: 'Nov 2026',
        verifiedVariant: 'Titanium Silver',
        comment:
          'Vocal reverb tails and room decay stand out effortlessly. Easy enough to drive from my portable DAC without giving up headroom.',
      },
      {
        id: 'rev-sp-2',
        author: 'Nora Lindqvist',
        role: 'Classical Recording Engineer',
        rating: 4.8,
        date: 'Aug 2026',
        verifiedVariant: 'Matte Black',
        comment:
          'String timbre is remarkably natural and uncolored. Build tolerances on the mini-XLR jacks feel heirloom grade.',
      },
    ],
  },
  {
    id: 'valence-air-anc',
    name: 'Valence Air ANC',
    category: 'Earbuds',
    edition: 'Sport Edition',
    availability: 'In Stock',
    tags: ['earbuds', 'iem', 'true wireless', 'sport', 'ip55', 'ldac', 'anc'],
    tagline: 'True Wireless · Coaxial Dual Drivers',
    price: 229,
    image: '/src/assets/images/product_valence_buds_1795964346535.jpg',
    badge: 'Sport Edition',
    description:
      'Pocket-sized precision acoustics pairing an 11 mm dynamic woofer with a balanced armature tweeter inside an anodized graphite charging vault.',
    defaultFinish: 'Graphite Cyan',
    finishes: ['Graphite Cyan', 'Matte Black'],
    linked3DFinishId: 'neon-cyan',
    rating: 4.7,
    reviewCount: 163,
    reviewSummary:
      'Runners and commuters note a locked-in IP55 seal, crisp coaxial treble separation, and rock-solid LDAC connection.',
    specs: [
      { label: 'Driver Array', value: '11 mm Dynamic + Planar Tweeter' },
      { label: 'Total Endurance', value: '36 hrs with Wireless Case' },
      { label: 'Ingress Rating', value: 'IP55 Sweat & Dust Sealed' },
      { label: 'Wireless Codec', value: 'LDAC · aptX Lossless · AAC' },
    ],
    reviews: [
      {
        id: 'rev-air-1',
        author: 'Trevor Park',
        role: 'Marathon Runner & Sound Designer',
        rating: 5,
        date: 'Oct 2026',
        verifiedVariant: 'Graphite Cyan',
        comment:
          'Zero wind buffeting outdoors and they stay seated through tempo intervals. The anodized case still looks brand new.',
      },
      {
        id: 'rev-air-2',
        author: 'Sonia Patel',
        role: 'Broadcast Editor',
        rating: 4.5,
        date: 'Sep 2026',
        verifiedVariant: 'Matte Black',
        comment:
          'Dialogue clarity on calls in busy transit hubs is miles ahead of my previous earbuds, with surprisingly tight sub-bass.',
      },
    ],
  },
  {
    id: 'valence-desk-stand',
    name: 'Valence Desk Stand',
    category: 'Accessories',
    edition: 'Limited',
    availability: 'Limited',
    tags: ['stand', 'aluminum', 'cnc', 'desk', 'holder', 'accessory'],
    tagline: 'CNC Anodized Aluminum · Weighted Base',
    price: 89,
    image: '/src/assets/images/product_valence_stand_1795964347020.jpg',
    badge: 'Limited',
    description:
      'Milled from a single billet of 6061 aluminum with a contoured saddle radius engineered to preserve headband leather and cushion geometry.',
    defaultFinish: 'Gunmetal Slate',
    finishes: ['Gunmetal Slate', 'Titanium Silver'],
    rating: 4.9,
    reviewCount: 78,
    reviewSummary:
      'Owners love the 780 g micro-suction base stability and wide contoured saddle that prevents headband creasing.',
    specs: [
      { label: 'Material', value: 'Bead-Blasted 6061 Aluminum' },
      { label: 'Base Mass', value: '780 g Micro-Suction Pad' },
      { label: 'Height', value: '272 mm Clearance' },
      { label: 'Saddle Width', value: '58 mm Contoured Arc' },
    ],
    reviews: [
      {
        id: 'rev-st-1',
        author: 'Hannah Becker',
        role: 'Industrial Designer',
        rating: 5,
        date: 'Oct 2026',
        verifiedVariant: 'Gunmetal Slate',
        comment:
          'Zero wobble when lifting headphones off one-handed. The matte bead-blasted finish matches the Valence desk setup seamlessly.',
      },
      {
        id: 'rev-st-2',
        author: 'Owen Morales',
        role: 'Post-Production Mixer',
        rating: 4.8,
        date: 'Jul 2026',
        verifiedVariant: 'Titanium Silver',
        comment:
          'The 58 mm saddle spreads weight evenly across the calfskin arch so there is no indentation even after a full weekend.',
      },
    ],
  },
  {
    id: 'valence-dac-amp',
    name: 'Valence Portable DAC',
    category: 'Amplification',
    edition: 'Pro Series',
    availability: 'In Stock',
    tags: ['dac', 'amp', 'amplifier', 'usb-c', 'balanced', 'ess sabre', 'dsd'],
    tagline: 'Dual ESS Sabre · Balanced 4.4 mm Output',
    price: 179,
    image: '/src/assets/images/product_valence_dac_1795964347766.jpg',
    badge: 'Pro Series',
    description:
      'Pocketable USB-C DAC and Class-A headphone amplifier featuring a tactile 64-step knurled aluminum attenuator and bit-perfect DSD256 decoding.',
    defaultFinish: 'Brushed Titanium',
    finishes: ['Brushed Titanium'],
    rating: 4.8,
    reviewCount: 112,
    reviewSummary:
      'Reviewers praise the dead-silent 132 dB noise floor, tactile 64-step volume wheel, and effortless 4.4 mm planar drive.',
    specs: [
      { label: 'DAC Architecture', value: 'Dual ES9039Q2M Reference' },
      { label: 'Output Power', value: '620 mW @ 32 Ω Balanced' },
      { label: 'Dynamic Range', value: '132 dB SNR' },
      { label: 'Inputs / Outputs', value: 'USB-C · 3.5 mm & 4.4 mm' },
    ],
    reviews: [
      {
        id: 'rev-dac-1',
        author: 'Liam Gallagher-Cho',
        role: 'Foley Recordist',
        rating: 5,
        date: 'Nov 2026',
        verifiedVariant: 'Brushed Titanium',
        comment:
          'Drives Studio Pro via the balanced 4.4 mm jack with authoritative sub-bass grip and zero hiss on sensitive IEMs.',
      },
      {
        id: 'rev-dac-2',
        author: 'Priya Nair',
        role: 'Software Architect',
        rating: 4.7,
        date: 'Sep 2026',
        verifiedVariant: 'Brushed Titanium',
        comment:
          'The stepped volume wheel feels like precision camera gear and avoids sudden loudness spikes when plugging in.',
      },
    ],
  },
  {
    id: 'valence-vault-case',
    name: 'Valence Vault Case',
    category: 'Accessories',
    edition: 'Sport Edition',
    availability: 'In Stock',
    tags: ['case', 'travel', 'nylon', 'protective', 'waterproof', 'storage'],
    tagline: 'Ballistic Nylon · Molded Velvet Shell',
    price: 69,
    image: '/src/assets/images/product_valence_case_1795964347717.jpg',
    badge: 'Sport Edition',
    description:
      'Crush-resistant travel enclosure wrapped in 1680D ballistic nylon with a recessed magnetic cable tray and water-repellent YKK AquaGuard zipper.',
    defaultFinish: 'Obsidian Charcoal',
    finishes: ['Obsidian Charcoal'],
    rating: 4.8,
    reviewCount: 139,
    reviewSummary:
      'Frequent flyers commend the crush-resistant shell, AquaGuard weather sealing, and magnetic cable organizer tray.',
    specs: [
      { label: 'Exterior Shell', value: 'EVA Core + 1680D Nylon' },
      { label: 'Interior Lining', value: 'Micro-Velvet Acoustic Cradle' },
      { label: 'Dimensions', value: '225 × 190 × 68 mm' },
      { label: 'Weight', value: '215 g' },
    ],
    reviews: [
      {
        id: 'rev-case-1',
        author: 'Claire Tremblay',
        role: 'Touring FOH Engineer',
        rating: 5,
        date: 'Oct 2026',
        verifiedVariant: 'Obsidian Charcoal',
        comment:
          'Tossed into overhead bins weekly alongside Pelican cases—the rigid EVA shell has kept my headphones spotless.',
      },
      {
        id: 'rev-case-2',
        author: 'Arjun Mehta',
        role: 'Documentary Cinematographer',
        rating: 4.7,
        date: 'Aug 2026',
        verifiedVariant: 'Obsidian Charcoal',
        comment:
          'The recessed magnetic tray holds a USB-C cable and 4.4 mm adapter cleanly without ever touching the ear cups.',
      },
    ],
  },
];

export const COMPARE_MODELS = [
  {
    name: 'Valence One',
    role: 'Wireless Flagship',
    price: '$399',
    driver: '40 mm Beryllium Dynamic',
    anc: 'Hybrid 8-Mic (-48 dB)',
    battery: '54 hrs + USB-C Lossless',
    weight: '268 g',
  },
  {
    name: 'Valence Studio Pro',
    role: 'Mastering Open-Back',
    price: '$549',
    driver: '98 mm Planar Magnetic',
    anc: 'Open-Back Acoustic',
    battery: 'Wired Balanced Mini-XLR',
    weight: '345 g',
  },
  {
    name: 'Valence Air ANC',
    role: 'True Wireless IEM',
    price: '$229',
    driver: '11 mm Coaxial Dual Driver',
    anc: 'Adaptive 6-Mic (-44 dB)',
    battery: '36 hrs with Vault Case',
    weight: '5.4 g / bud',
  },
];

export const VARIANT_BATTERY_ESTIMATES: Record<string, BatteryEstimate> = {
  'valence-one::Matte Black': {
    status: 'battery',
    hours: 54,
    maxHours: 70,
    ancOffHours: 68,
    fastCharge: '15 min = 5 hrs',
    summary: 'Hybrid ANC active · Bead-blasted acoustic enclosure',
  },
  'valence-one::Neon Cyan': {
    status: 'battery',
    hours: 50,
    maxHours: 70,
    ancOffHours: 62,
    fastCharge: '15 min = 4.5 hrs',
    summary: 'Hybrid ANC + luminous cyan rim LED active',
  },
  'valence-one::Crimson Red': {
    status: 'battery',
    hours: 52,
    maxHours: 70,
    ancOffHours: 65,
    fastCharge: '15 min = 5 hrs',
    summary: 'Hybrid ANC + metallic clearcoat acoustic chamber',
  },
  'valence-one::Titanium Silver': {
    status: 'battery',
    hours: 56,
    maxHours: 70,
    ancOffHours: 70,
    fastCharge: '15 min = 5.5 hrs',
    summary: 'Hybrid ANC + Grade-5 titanium thermal efficiency',
  },
  'valence-studio-pro::Titanium Silver': {
    status: 'wired',
    hours: null,
    maxHours: 100,
    fastCharge: 'Mini-XLR Wired',
    summary: 'Open-back planar · Continuous wired studio power',
  },
  'valence-studio-pro::Matte Black': {
    status: 'wired',
    hours: null,
    maxHours: 100,
    fastCharge: 'Mini-XLR Wired',
    summary: 'Open-back planar · Continuous wired studio power',
  },
  'valence-air-anc::Graphite Cyan': {
    status: 'battery',
    hours: 36,
    maxHours: 48,
    ancOffHours: 44,
    fastCharge: '10 min = 3 hrs',
    summary: '9 hrs buds + 27 hrs charging vault (ANC active)',
  },
  'valence-air-anc::Matte Black': {
    status: 'battery',
    hours: 38,
    maxHours: 48,
    ancOffHours: 46,
    fastCharge: '10 min = 3.5 hrs',
    summary: '9.5 hrs buds + 28.5 hrs charging vault (ANC active)',
  },
  'valence-dac-amp::Brushed Titanium': {
    status: 'bus-powered',
    hours: null,
    maxHours: 100,
    fastCharge: '5V Host Powered',
    summary: 'USB-C bus powered · Zero internal battery wear',
  },
};

export function getVariantBatteryEstimate(
  product: Product,
  variant: string
): BatteryEstimate {
  const key = `${product.id}::${variant}`;
  if (VARIANT_BATTERY_ESTIMATES[key]) {
    return VARIANT_BATTERY_ESTIMATES[key];
  }

  if (product.category === 'Headphones') {
    return {
      status: 'wired',
      hours: null,
      maxHours: 100,
      fastCharge: 'Wired Reference',
      summary: 'Continuous passive wired studio operation',
    };
  }

  if (product.category === 'Amplification') {
    return {
      status: 'bus-powered',
      hours: null,
      maxHours: 100,
      fastCharge: 'USB-C Powered',
      summary: 'Direct USB-C host power architecture',
    };
  }

  return {
    status: 'passive',
    hours: null,
    maxHours: 100,
    fastCharge: 'No Battery Needed',
    summary: 'Precision passive hardware enclosure',
  };
}
