import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import type {
  AuthUser,
  OrderConfirmation,
  OrderStatus,
  Product,
  ProductCategory,
  ProductEdition,
  UserRole,
} from './src/types.ts';

interface StoredUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  salt: string;
  passwordHash: string;
}

interface StoredSession {
  token: string;
  userId: string;
  role: UserRole;
  name: string;
  email: string;
  expiresAt: number;
}

interface StoreState {
  users: StoredUser[];
  adminCredential: StoredUser | null;
  sessions: StoredSession[];
  products: Product[];
  orders: OrderConfirmation[];
}

interface AuthenticatedRequest extends Request {
  authSession?: StoredSession;
}

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'store.json');
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const ALLOWED_ORDER_STATUSES: ReadonlyArray<OrderStatus> = [
  'Pending',
  'Processing',
  'Shipped',
  'Delivered',
];
const ALLOWED_CATEGORIES: ReadonlyArray<Exclude<ProductCategory, 'All'>> = [
  'Headphones',
  'Earbuds',
  'Amplification',
  'Accessories',
];
const ALLOWED_EDITIONS: ReadonlyArray<Exclude<ProductEdition, 'All'>> = [
  'Pro Series',
  'Sport Edition',
  'Limited',
];

const SEED_PRODUCTS: Product[] = [
  {
    id: 'valence-one',
    name: 'Valence One Wireless',
    category: 'Headphones',
    edition: 'Pro Series',
    availability: 'In Stock',
    stock: 28,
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
    stock: 7,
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
    stock: 42,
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
    stock: 9,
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
    stock: 19,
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
    stock: 34,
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

const SEED_ORDERS: OrderConfirmation[] = [
  {
    orderId: 'VL-842190',
    userId: 'cust-demo',
    customerName: 'Alex Rivera',
    customerEmail: 'customer@valence.audio',
    items: [
      {
        key: 'valence-one::Titanium Silver',
        productId: 'valence-one',
        name: 'Valence One Wireless',
        variant: 'Titanium Silver',
        swatchHex: '#d4d4d8',
        price: 429,
        image: '/src/assets/images/product_valence_one_1795964345714.jpg',
        quantity: 1,
      },
    ],
    subtotal: 429,
    tax: 34.32,
    shipping: 0,
    total: 463.32,
    loyaltyPoints: 463,
    placedAt: 'Nov 24 · 14:20',
    status: 'Processing',
  },
  {
    orderId: 'VL-719402',
    userId: 'cust-elena',
    customerName: 'Elena Sato',
    customerEmail: 'elena@soundcraft.io',
    items: [
      {
        key: 'valence-studio-pro::Titanium Silver',
        productId: 'valence-studio-pro',
        name: 'Valence Studio Pro',
        variant: 'Titanium Silver',
        swatchHex: '#d4d4d8',
        price: 549,
        image: '/src/assets/images/product_valence_studio_1795964346682.jpg',
        quantity: 1,
      },
      {
        key: 'valence-dac-amp::Brushed Titanium',
        productId: 'valence-dac-amp',
        name: 'Valence Portable DAC',
        variant: 'Brushed Titanium',
        swatchHex: '#71717a',
        price: 179,
        image: '/src/assets/images/product_valence_dac_1795964347766.jpg',
        quantity: 1,
      },
    ],
    subtotal: 728,
    tax: 58.24,
    shipping: 0,
    total: 786.24,
    loyaltyPoints: 786,
    placedAt: 'Nov 18 · 09:45',
    status: 'Delivered',
  },
];

function hashPassword(password: string, salt = crypto.randomBytes(16).toString('hex')): {
  salt: string;
  hash: string;
} {
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash: derived };
}

function verifyPassword(password: string, salt: string, storedHex: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(storedHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

function verifySecretString(input: string, expected: string): boolean {
  const a = crypto.createHash('sha256').update(input).digest();
  const b = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

function sanitizeImageUrl(raw: unknown): string {
  if (typeof raw !== 'string') {
    return '/src/assets/images/product_valence_one_1795964345714.jpg';
  }
  const trimmed = raw.trim();
  if (trimmed.startsWith('/')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return trimmed;
    }
  } catch {
    // Fallback below
  }
  return '/src/assets/images/product_valence_one_1795964345714.jpg';
}

function loadStore(): StoreState {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  if (fs.existsSync(STORE_PATH)) {
    try {
      const raw = fs.readFileSync(STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as Partial<StoreState>;
      const now = Date.now();
      return {
        users: Array.isArray(parsed.users) ? parsed.users : [],
        adminCredential: parsed.adminCredential ?? null,
        sessions: Array.isArray(parsed.sessions)
          ? parsed.sessions.filter((s) => s.expiresAt > now)
          : [],
        products:
          Array.isArray(parsed.products) && parsed.products.length > 0
            ? parsed.products
            : SEED_PRODUCTS,
        orders: Array.isArray(parsed.orders) ? parsed.orders : SEED_ORDERS,
      };
    } catch {
      // Fall through to clean re-seed if file is corrupted
    }
  }

  const demoCustomer: StoredUser = {
    id: 'cust-demo',
    name: 'Alex Rivera',
    email: 'customer@valence.audio',
    role: 'customer',
    salt: '',
    passwordHash: '',
  };

  const initial: StoreState = {
    users: [demoCustomer],
    adminCredential: null,
    sessions: [],
    products: SEED_PRODUCTS,
    orders: SEED_ORDERS,
  };
  saveStore(initial);
  return initial;
}

function saveStore(state: StoreState): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(STORE_PATH, JSON.stringify(state, null, 2), 'utf8');
}

function createSession(store: StoreState, user: AuthUser): StoredSession {
  const now = Date.now();
  store.sessions = store.sessions.filter((s) => s.expiresAt > now);
  const session: StoredSession = {
    token: crypto.randomBytes(32).toString('hex'),
    userId: user.id,
    role: user.role,
    name: user.name,
    email: user.email,
    expiresAt: now + SESSION_TTL_MS,
  };
  store.sessions.push(session);
  saveStore(store);
  return session;
}

function toAuthUser(user: { id: string; name: string; email: string; role: UserRole }): AuthUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

function parseCookieHeader(cookieHeader: string | undefined): Record<string, string> {
  if (!cookieHeader) return {};
  const result: Record<string, string> = {};
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const value = part.slice(idx + 1).trim();
    if (key) {
      try {
        result[key] = decodeURIComponent(value);
      } catch {
        result[key] = value;
      }
    }
  }
  return result;
}

function setSessionCookie(req: Request, res: Response, token: string): void {
  const isSecure =
    req.secure ||
    req.headers['x-forwarded-proto'] === 'https' ||
    process.env.NODE_ENV === 'production';
  const parts = [
    `valence_session=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`,
    isSecure ? 'SameSite=None' : 'SameSite=Lax',
  ];
  if (isSecure) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

function clearSessionCookie(req: Request, res: Response): void {
  const isSecure =
    req.secure ||
    req.headers['x-forwarded-proto'] === 'https' ||
    process.env.NODE_ENV === 'production';
  const parts = [
    'valence_session=',
    'Path=/',
    'HttpOnly',
    'Max-Age=0',
    isSecure ? 'SameSite=None' : 'SameSite=Lax',
  ];
  if (isSecure) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '200kb' }));
  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (err instanceof SyntaxError && 'body' in err) {
      res.status(400).json({ error: 'Malformed JSON request body.' });
      return;
    }
    next(err);
  });

  const store = loadStore();

  const extractToken = (req: Request): string | null => {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.slice(7).trim();
      if (token) return token;
    }
    const cookies = parseCookieHeader(req.headers.cookie);
    return cookies.valence_session || null;
  };

  const extractSession = (req: Request): StoredSession | null => {
    const token = extractToken(req);
    if (!token) return null;
    const now = Date.now();
    const matched = store.sessions.find((s) => s.token === token && s.expiresAt > now);
    return matched ?? null;
  };

  const requireAuth = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const session = extractSession(req);
    if (!session) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    req.authSession = session;
    next();
  };

  const requireAdmin = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const session = extractSession(req);
    if (!session) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    if (session.role !== 'admin') {
      res.status(403).json({ error: 'Store owner privileges required' });
      return;
    }
    req.authSession = session;
    next();
  };

  // --- Auth Routes ---
  app.get('/api/auth/status', (_req, res) => {
    const envAdminConfigured = Boolean(
      process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0
    );
    res.json({
      adminClaimed: Boolean(store.adminCredential),
      envAdminConfigured,
      ownerEmail: store.adminCredential?.email ?? 'owner@valence.audio',
    });
  });

  app.post('/api/auth/claim-admin', (req, res) => {
    const envPass = process.env.ADMIN_PASSCODE?.trim();
    if (envPass) {
      res.status(403).json({
        error: 'Admin passcode is managed via server environment configuration.',
      });
      return;
    }
    if (store.adminCredential) {
      res.status(409).json({
        error: 'Owner account has already been claimed. Please sign in.',
      });
      return;
    }

    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : 'Store Owner';
    const email =
      typeof req.body?.email === 'string'
        ? req.body.email.trim().toLowerCase()
        : 'owner@valence.audio';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!name || name.length > 80) {
      res.status(400).json({ error: 'Please provide a valid owner display name.' });
      return;
    }
    if (!EMAIL_PATTERN.test(email)) {
      res.status(400).json({ error: 'Please provide a valid owner email address.' });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Owner password must be at least 6 characters.' });
      return;
    }

    const { salt, hash } = hashPassword(password);
    const adminUser: StoredUser = {
      id: 'owner-admin',
      name,
      email,
      role: 'admin',
      salt,
      passwordHash: hash,
    };
    store.adminCredential = adminUser;
    saveStore(store);

    const authUser = toAuthUser(adminUser);
    const session = createSession(store, authUser);
    setSessionCookie(req, res, session.token);
    res.status(201).json({ token: session.token, user: authUser });
  });

  app.post('/api/auth/signup', (req, res) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const email =
      typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!name || name.length > 80) {
      res.status(400).json({ error: 'Please enter your full name.' });
      return;
    }
    if (!EMAIL_PATTERN.test(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Password must be at least 6 characters.' });
      return;
    }
    if (
      store.users.some((u) => u.email.toLowerCase() === email) ||
      store.adminCredential?.email.toLowerCase() === email
    ) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const { salt, hash } = hashPassword(password);
    const newUser: StoredUser = {
      id: `cust-${crypto.randomBytes(6).toString('hex')}`,
      name,
      email,
      role: 'customer',
      salt,
      passwordHash: hash,
    };
    store.users.push(newUser);
    saveStore(store);

    const authUser = toAuthUser(newUser);
    const session = createSession(store, authUser);
    setSessionCookie(req, res, session.token);
    res.status(201).json({ token: session.token, user: authUser });
  });

  app.post('/api/auth/demo-customer', (req, res) => {
    let demoUser = store.users.find((u) => u.id === 'cust-demo');
    if (!demoUser) {
      demoUser = {
        id: 'cust-demo',
        name: 'Alex Rivera',
        email: 'customer@valence.audio',
        role: 'customer',
        salt: '',
        passwordHash: '',
      };
      store.users.push(demoUser);
      saveStore(store);
    }

    const authUser = toAuthUser(demoUser);
    const session = createSession(store, authUser);
    setSessionCookie(req, res, session.token);
    res.json({ token: session.token, user: authUser });
  });

  app.post('/api/auth/login', (req, res) => {
    const email =
      typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const requestedRole = req.body?.role === 'admin' ? 'admin' : 'customer';

    if (!EMAIL_PATTERN.test(email) || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    if (requestedRole === 'admin') {
      const envPass = process.env.ADMIN_PASSCODE?.trim();
      if (envPass) {
        const expectedEmail = store.adminCredential?.email.toLowerCase() || 'owner@valence.audio';
        if (email !== expectedEmail || !verifySecretString(password, envPass)) {
          res.status(401).json({ error: 'Invalid owner credentials.' });
          return;
        }
        const adminAuth: AuthUser = {
          id: 'owner-admin',
          name: store.adminCredential?.name || 'Store Owner',
          email,
          role: 'admin',
        };
        const session = createSession(store, adminAuth);
        setSessionCookie(req, res, session.token);
        res.json({ token: session.token, user: adminAuth });
        return;
      }

      if (!store.adminCredential) {
        res.status(400).json({
          error: 'No owner account has been claimed yet. Complete first-run setup first.',
        });
        return;
      }

      if (
        store.adminCredential.email.toLowerCase() !== email ||
        !verifyPassword(password, store.adminCredential.salt, store.adminCredential.passwordHash)
      ) {
        res.status(401).json({ error: 'Invalid owner email or password.' });
        return;
      }

      const authUser = toAuthUser(store.adminCredential);
      const session = createSession(store, authUser);
      setSessionCookie(req, res, session.token);
      res.json({ token: session.token, user: authUser });
      return;
    }

    const customer = store.users.find((u) => u.email.toLowerCase() === email);
    if (!customer || !customer.passwordHash) {
      res.status(401).json({
        error:
          email === 'customer@valence.audio'
            ? 'Use the Demo Customer button or create a custom account.'
            : 'Invalid email or password.',
      });
      return;
    }

    if (!verifyPassword(password, customer.salt, customer.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const authUser = toAuthUser(customer);
    const session = createSession(store, authUser);
    setSessionCookie(req, res, session.token);
    res.json({ token: session.token, user: authUser });
  });

  app.get('/api/auth/me', (req, res) => {
    const session = extractSession(req);
    if (!session) {
      res.json({ user: null });
      return;
    }
    res.json({
      user: {
        id: session.userId,
        name: session.name,
        email: session.email,
        role: session.role,
      },
    });
  });

  app.patch('/api/auth/profile', requireAuth, (req: AuthenticatedRequest, res) => {
    const session = req.authSession!;
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const email =
      typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';

    if (!name || name.length > 80) {
      res.status(400).json({ error: 'Please enter a valid display name.' });
      return;
    }
    if (!EMAIL_PATTERN.test(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }

    const emailConflictInUsers = store.users.some(
      (u) => u.id !== session.userId && u.email.toLowerCase() === email
    );
    const emailConflictInAdmin =
      session.role !== 'admin' &&
      store.adminCredential?.email.toLowerCase() === email;
    if (emailConflictInUsers || emailConflictInAdmin) {
      res.status(409).json({ error: 'That email address is already linked to another account.' });
      return;
    }

    if (session.role === 'admin' && store.adminCredential) {
      store.adminCredential.name = name;
      store.adminCredential.email = email;
    } else {
      const user = store.users.find((u) => u.id === session.userId);
      if (user) {
        user.name = name;
        user.email = email;
      }
    }

    for (const s of store.sessions) {
      if (s.userId === session.userId && s.role === session.role) {
        s.name = name;
        s.email = email;
      }
    }
    saveStore(store);

    res.json({
      user: {
        id: session.userId,
        name,
        email,
        role: session.role,
      },
    });
  });

  app.post('/api/auth/logout', (req, res) => {
    const token = extractToken(req);
    if (token) {
      store.sessions = store.sessions.filter((s) => s.token !== token);
      saveStore(store);
    }
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  // --- Public Products & Admin Product Management ---
  app.get('/api/products', (_req, res) => {
    res.json({ products: store.products });
  });

  app.post('/api/products', requireAdmin, (req, res) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const tagline = typeof req.body?.tagline === 'string' ? req.body.tagline.trim() : '';
    const description =
      typeof req.body?.description === 'string' ? req.body.description.trim() : '';
    const category = req.body?.category as Exclude<ProductCategory, 'All'>;
    const edition = req.body?.edition as Exclude<ProductEdition, 'All'>;
    const availability = req.body?.availability === 'Limited' ? 'Limited' : 'In Stock';
    const price = Number(req.body?.price);
    const stock = Number(req.body?.stock);
    const image = sanitizeImageUrl(req.body?.image);

    if (!name || name.length > 80) {
      res.status(400).json({ error: 'Product name is required (max 80 characters).' });
      return;
    }
    if (!ALLOWED_CATEGORIES.includes(category)) {
      res.status(400).json({ error: 'Invalid product category.' });
      return;
    }
    if (!ALLOWED_EDITIONS.includes(edition)) {
      res.status(400).json({ error: 'Invalid product edition.' });
      return;
    }
    if (!Number.isFinite(price) || price <= 0 || price > 100000) {
      res.status(400).json({ error: 'Price must be a valid positive number.' });
      return;
    }
    if (!Number.isInteger(stock) || stock < 0 || stock > 100000) {
      res.status(400).json({ error: 'Stock must be a non-negative whole number.' });
      return;
    }

    const slugBase = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 32);
    const id = `${slugBase || 'valence-item'}-${crypto.randomBytes(2).toString('hex')}`;

    const newProduct: Product = {
      id,
      name,
      category,
      edition,
      availability: stock === 0 ? 'Limited' : availability,
      stock,
      tags: [
        category.toLowerCase(),
        edition.toLowerCase(),
        ...name.toLowerCase().split(/\s+/).slice(0, 4),
      ],
      tagline: tagline || `${edition} · Precision Valence Engineering`,
      price: Math.round(price * 100) / 100,
      image,
      badge: edition,
      description:
        description ||
        'Precision-engineered Valence audio instrument tuned for reference studio clarity.',
      defaultFinish: 'Matte Black',
      finishes: ['Matte Black', 'Titanium Silver'],
      rating: 4.9,
      reviewCount: 1,
      reviewSummary: 'Newly added Valence studio hardware release.',
      specs: [
        { label: 'Series', value: edition },
        { label: 'Category', value: category },
        { label: 'Stock Allocation', value: `${stock} units` },
        { label: 'Warranty', value: '2-Year Studio Coverage' },
      ],
      reviews: [
        {
          id: `rev-${id}-1`,
          author: 'Valence Acoustic Lab',
          role: 'QA Calibration',
          rating: 5,
          date: 'Nov 2026',
          verifiedVariant: 'Matte Black',
          comment: 'Passed reference anechoic chamber tolerance inspection.',
        },
      ],
    };

    store.products.unshift(newProduct);
    saveStore(store);
    res.status(201).json({ product: newProduct });
  });

  app.patch('/api/products/:id', requireAdmin, (req, res) => {
    const product = store.products.find((p) => p.id === req.params.id);
    if (!product) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }

    if (req.body?.price !== undefined) {
      const nextPrice = Number(req.body.price);
      if (!Number.isFinite(nextPrice) || nextPrice <= 0 || nextPrice > 100000) {
        res.status(400).json({ error: 'Price must be a valid positive number.' });
        return;
      }
      product.price = Math.round(nextPrice * 100) / 100;
    }

    if (req.body?.stock !== undefined) {
      const nextStock = Number(req.body.stock);
      if (!Number.isInteger(nextStock) || nextStock < 0 || nextStock > 100000) {
        res.status(400).json({ error: 'Stock must be a non-negative integer.' });
        return;
      }
      product.stock = nextStock;
    }

    if (req.body?.availability === 'In Stock' || req.body?.availability === 'Limited') {
      product.availability = req.body.availability;
    }

    if (typeof req.body?.name === 'string' && req.body.name.trim()) {
      product.name = req.body.name.trim().slice(0, 80);
    }

    if (typeof req.body?.tagline === 'string' && req.body.tagline.trim()) {
      product.tagline = req.body.tagline.trim().slice(0, 140);
    }

    saveStore(store);
    res.json({ product });
  });

  app.delete('/api/products/:id', requireAdmin, (req, res) => {
    const idx = store.products.findIndex((p) => p.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    store.products.splice(idx, 1);
    saveStore(store);
    res.json({ ok: true, id: req.params.id });
  });

  // --- Customer & Admin Orders ---
  app.get('/api/orders', requireAuth, (req: AuthenticatedRequest, res) => {
    const session = req.authSession!;
    const userOrders = store.orders.filter((o) => o.userId === session.userId);
    res.json({ orders: userOrders });
  });

  app.post('/api/orders', (req, res) => {
    const session = extractSession(req);
    const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];

    if (rawItems.length === 0 || rawItems.length > 50) {
      res.status(400).json({ error: 'Order must contain between 1 and 50 items.' });
      return;
    }

    const sanitizedItems: OrderConfirmation['items'] = [];
    let computedSubtotal = 0;

    for (const raw of rawItems) {
      if (!raw || typeof raw !== 'object') {
        res.status(400).json({ error: 'Invalid order item entry.' });
        return;
      }
      const productId = typeof raw.productId === 'string' ? raw.productId.trim().slice(0, 64) : '';
      const variant = typeof raw.variant === 'string' ? raw.variant.trim().slice(0, 64) : 'Standard';
      const quantity = Number(raw.quantity);
      const clientPrice = Number(raw.price);
      const name = typeof raw.name === 'string' ? raw.name.trim().slice(0, 80) : '';

      if (!productId || !name || !Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
        res.status(400).json({ error: 'Each item requires a valid product and quantity (1–99).' });
        return;
      }

      const catalogProd = store.products.find((p) => p.id === productId);
      const unitPrice =
        catalogProd && catalogProd.id !== 'valence-one'
          ? catalogProd.price
          : Number.isFinite(clientPrice) && clientPrice > 0 && clientPrice <= 100000
            ? Math.round(clientPrice * 100) / 100
            : catalogProd?.price ?? 0;

      if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
        res.status(400).json({ error: 'Invalid item price in order payload.' });
        return;
      }

      const swatchHex =
        typeof raw.swatchHex === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(raw.swatchHex.trim())
          ? raw.swatchHex.trim()
          : undefined;

      computedSubtotal += unitPrice * quantity;
      sanitizedItems.push({
        key: `${productId}::${variant}`,
        productId,
        name: catalogProd?.name || name,
        variant,
        swatchHex,
        price: unitPrice,
        image: catalogProd ? catalogProd.image : sanitizeImageUrl(raw.image),
        quantity,
      });
    }

    const subtotal = Math.round(computedSubtotal * 100) / 100;
    const rawShipping = Number(req.body?.shipping);
    const shipping =
      Number.isFinite(rawShipping) && rawShipping >= 0 && rawShipping <= 500
        ? Math.round(rawShipping * 100) / 100
        : subtotal >= 150
          ? 0
          : 15;
    const tax = Math.round(subtotal * 0.08 * 100) / 100;
    const total = Math.round((subtotal + tax + shipping) * 100) / 100;
    const loyaltyPoints = Math.round(total);

    const rawGuestEmail =
      typeof req.body?.customerEmail === 'string'
        ? req.body.customerEmail.trim().toLowerCase()
        : '';
    const customerName =
      session?.name ||
      (typeof req.body?.customerName === 'string' && req.body.customerName.trim()) ||
      'Guest Listener';
    const customerEmail =
      session?.email ||
      (EMAIL_PATTERN.test(rawGuestEmail) ? rawGuestEmail : 'guest@valence.audio');

    const orderId = `VL-${Math.floor(100000 + Math.random() * 900000)}`;
    const placedAt = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });

    const selectedFinish =
      typeof req.body?.selectedFinish === 'string' && req.body.selectedFinish.trim()
        ? req.body.selectedFinish.trim().slice(0, 64)
        : sanitizedItems[0]?.variant;

    const newOrder: OrderConfirmation = {
      orderId,
      userId: session?.userId,
      customerName: customerName.slice(0, 80),
      customerEmail: customerEmail.slice(0, 120),
      selectedFinish,
      items: sanitizedItems,
      subtotal,
      tax,
      shipping,
      total,
      loyaltyPoints,
      placedAt,
      status: 'Pending',
    };

    for (const item of sanitizedItems) {
      const prod = store.products.find((p) => p.id === item.productId);
      if (prod && typeof prod.stock === 'number') {
        prod.stock = Math.max(0, prod.stock - item.quantity);
        if (prod.stock <= 5 && prod.availability === 'In Stock') {
          prod.availability = 'Limited';
        }
      }
    }

    store.orders.unshift(newOrder);
    saveStore(store);
    res.status(201).json({ order: newOrder });
  });

  app.get('/api/admin/orders', requireAdmin, (_req, res) => {
    res.json({ orders: store.orders });
  });

  app.patch('/api/admin/orders/:orderId/status', requireAdmin, (req, res) => {
    const status = req.body?.status as OrderStatus;
    if (!ALLOWED_ORDER_STATUSES.includes(status)) {
      res.status(400).json({
        error: 'Status must be Pending, Processing, Shipped, or Delivered.',
      });
      return;
    }

    const order = store.orders.find((o) => o.orderId === req.params.orderId);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }

    order.status = status;
    saveStore(store);
    res.json({ order });
  });

  // --- Frontend Serving (Vite Dev Middleware or Static Production Build) ---
  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Valence Audio server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
