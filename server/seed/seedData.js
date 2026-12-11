const bcrypt = require('bcryptjs');
const User = require('../models/User');
const ProviderProfile = require('../models/ProviderProfile');
const Category = require('../models/Category');
const Requirement = require('../models/Requirement');
const Bid = require('../models/Bid');
const Question = require('../models/Question');
const Order = require('../models/Order');
const Transaction = require('../models/Transaction');
const Review = require('../models/Review');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const Notification = require('../models/Notification');
const Dispute = require('../models/Dispute');
const Watchlist = require('../models/Watchlist');
const AuditLog = require('../models/AuditLog');
const PlatformSetting = require('../models/PlatformSetting');

async function seedDatabase({ silent = false } = {}) {
  // Clear existing collections
  await Promise.all([
    User.deleteMany({}),
    ProviderProfile.deleteMany({}),
    Category.deleteMany({}),
    Requirement.deleteMany({}),
    Bid.deleteMany({}),
    Question.deleteMany({}),
    Order.deleteMany({}),
    Transaction.deleteMany({}),
    Review.deleteMany({}),
    Conversation.deleteMany({}),
    Message.deleteMany({}),
    Notification.deleteMany({}),
    Dispute.deleteMany({}),
    Watchlist.deleteMany({}),
    AuditLog.deleteMany({}),
    PlatformSetting.deleteMany({}),
  ]);

  await PlatformSetting.create([
    { key: 'commissionPercent', value: 5 },
    { key: 'antiSnipe', value: { windowMinutes: 3, extendMinutes: 5, maxExtensions: 3 } },
  ]);

  // 1. Categories (12)
  const categoryDefs = [
    {
      name: 'Home Services',
      slug: 'home-services',
      icon: 'Home',
      description: 'Deep cleaning, pest control, shifting & home upkeep',
      subcategories: ['Deep Cleaning', 'Pest Control', 'Sofa & Carpet Care', 'Packers & Movers'],
      sortOrder: 1,
    },
    {
      name: 'Construction',
      slug: 'construction',
      icon: 'HardHat',
      description: 'Civil works, renovation, waterproofing & masonry',
      subcategories: ['Modular Kitchen', 'Tiling & Flooring', 'Waterproofing', 'False Ceiling'],
      sortOrder: 2,
    },
    {
      name: 'Electrical',
      slug: 'electrical',
      icon: 'Zap',
      description: 'Wiring, inverter setup, lighting & panel upgrades',
      subcategories: ['Full House Rewiring', 'UPS & Inverter', 'Solar Rooftop', 'Smart Lighting'],
      sortOrder: 3,
    },
    {
      name: 'Plumbing',
      slug: 'plumbing',
      icon: 'Droplets',
      description: 'Pipe fitting, motor repair, bathroom remodeling',
      subcategories: ['Bathroom Fitting', 'Leakage Repair', 'Borewell Motor', 'Overhead Tank'],
      sortOrder: 4,
    },
    {
      name: 'Painting',
      slug: 'painting',
      icon: 'Paintbrush',
      description: 'Interior, exterior, texture & waterproof coatings',
      subcategories: ['Interior 2BHK/3BHK', 'Exterior Weathercoat', 'Wood Polish', 'Texture Wall'],
      sortOrder: 5,
    },
    {
      name: 'Photography',
      slug: 'photography',
      icon: 'Camera',
      description: 'Weddings, corporate shoots, product & drone videography',
      subcategories: ['Wedding Candid', 'Corporate Event', 'Product Shoot', 'Maternity & Kids'],
      sortOrder: 6,
    },
    {
      name: 'Web Development',
      slug: 'web-development',
      icon: 'Code2',
      description: 'Websites, SaaS apps, e-commerce & API integrations',
      subcategories: ['Business Website', 'E-Commerce Store', 'MERN Web App', 'WordPress'],
      sortOrder: 7,
    },
    {
      name: 'Digital Marketing',
      slug: 'digital-marketing',
      icon: 'Megaphone',
      description: 'SEO, Meta/Google Ads, branding & social media',
      subcategories: ['Local SEO', 'Performance Ads', 'Social Media Management', 'Brand Identity'],
      sortOrder: 8,
    },
    {
      name: 'Event Management',
      slug: 'event-management',
      icon: 'PartyPopper',
      description: 'Stage decor, catering coordination, corporate & family events',
      subcategories: ['Wedding Decor', 'Birthday Party', 'Corporate Summit', 'Sound & Lighting'],
      sortOrder: 9,
    },
    {
      name: 'Transport',
      slug: 'transport',
      icon: 'Truck',
      description: 'Goods carrier, house shifting, intercity logistics',
      subcategories: ['Intercity Shifting', 'Commercial Freight', 'Mini Truck Rental'],
      sortOrder: 10,
    },
    {
      name: 'Tutoring',
      slug: 'tutoring',
      icon: 'GraduationCap',
      description: 'Math, coding, spoken English, music & exam prep',
      subcategories: ['CBSE/ICSE Coaching', 'Full-Stack Coding', 'IELTS Prep', 'Carnatic Music'],
      sortOrder: 11,
    },
    {
      name: 'Repair & Maintenance',
      slug: 'repair-maintenance',
      icon: 'Wrench',
      description: 'AC service, appliance repair, CCTV & carpentry',
      subcategories: ['AC Service & Gas', 'Washing Machine', 'CCTV Installation', 'Carpentry'],
      sortOrder: 12,
    },
  ];
  const categories = await Category.insertMany(categoryDefs);
  const catBySlug = Object.fromEntries(categories.map((c) => [c.slug, c]));

  // Pre-hash common passwords for fast seeding
  const salt = await bcrypt.genSalt(10);
  const adminHash = await bcrypt.hash('Admin@123', salt);
  const customerHash = await bcrypt.hash('Customer@123', salt);
  const providerHash = await bcrypt.hash('Provider@123', salt);

  // 2. Users: 1 Admin, 5 Customers, 10 Providers
  const admin = await User.collection.insertOne({
    name: 'Siddharth Menon',
    email: 'admin@bidnest.com',
    password: adminHash,
    role: 'admin',
    phone: '+91 98400 10001',
    city: 'Coimbatore',
    address: 'Race Course Road, Coimbatore',
    avatar: '',
    isBlocked: false,
    refreshTokens: [],
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  const customerDefs = [
    { name: 'Priya Nair', email: 'customer@bidnest.com', city: 'Coimbatore', phone: '+91 98422 11001', address: 'RS Puram, Coimbatore' },
    { name: 'Arjun Karthik', email: 'arjun.customer@bidnest.com', city: 'Chennai', phone: '+91 98401 22002', address: 'Adyar, Chennai' },
    { name: 'Divya Ramesh', email: 'divya.customer@bidnest.com', city: 'Bengaluru', phone: '+91 99001 33003', address: 'Indiranagar, Bengaluru' },
    { name: 'Santhosh Kumar', email: 'santhosh.customer@bidnest.com', city: 'Madurai', phone: '+91 97890 44004', address: 'KK Nagar, Madurai' },
    { name: 'Meera Krishnan', email: 'meera.customer@bidnest.com', city: 'Pollachi', phone: '+91 94431 55005', address: 'Mahalingapuram, Pollachi' },
  ];

  const customers = await User.insertMany(
    customerDefs.map((c) => ({
      ...c,
      password: customerHash,
      role: 'customer',
      isBlocked: false,
    }))
  );
  // Wait: User.insertMany triggers pre-save? No, insertMany skips pre-save hooks, which is good because password is already hashed!

  const providerDefs = [
    {
      name: 'Vikram Raj',
      email: 'provider@bidnest.com',
      city: 'Coimbatore',
      phone: '+91 98422 70001',
      businessName: 'Kovai Elite Painters & Decor',
      bio: '12+ years delivering dust-free interior & exterior painting with Asian Paints certified applicators across Coimbatore & Pollachi.',
      skills: ['Interior Painting', 'Waterproofing', 'Texture Finishes', 'Wood Polish'],
      cats: ['painting', 'home-services', 'construction'],
      areas: ['Coimbatore', 'Pollachi', 'Tiruppur'],
      exp: 12,
      certs: ['Asian Paints Master Applicator', 'Berger Pro Shield Certified'],
      status: 'verified',
      ratingAvg: 4.85,
      ratingCount: 24,
      completedJobs: 42,
      totalEarnings: 485000,
    },
    {
      name: 'Anandavel Studio',
      email: 'provider2@bidnest.com',
      city: 'Chennai',
      phone: '+91 98400 70002',
      businessName: 'PixelCraft Weddings & Films',
      bio: 'Award-winning candid wedding photography, 4K drone cinematography, and corporate event coverage across South India.',
      skills: ['Candid Photography', '4K Cinematography', 'Drone Shoots', 'Album Design'],
      cats: ['photography', 'event-management'],
      areas: ['Chennai', 'Coimbatore', 'Bengaluru', 'Madurai'],
      exp: 9,
      certs: ['Sony Alpha Pro Partner', 'DGCA Drone Pilot License'],
      status: 'verified',
      ratingAvg: 4.9,
      ratingCount: 31,
      completedJobs: 58,
      totalEarnings: 920000,
    },
    {
      name: 'Karthik Subramanian',
      email: 'provider3@bidnest.com',
      city: 'Bengaluru',
      phone: '+91 99002 70003',
      businessName: 'Southern WebWorks Studio',
      bio: 'Full-stack MERN, Next.js, and Shopify agency building high-converting websites and custom business portals.',
      skills: ['React', 'Node.js', 'MongoDB', 'UI/UX Design', 'Shopify'],
      cats: ['web-development', 'digital-marketing'],
      areas: ['Bengaluru', 'Chennai', 'Coimbatore'],
      exp: 7,
      certs: ['AWS Certified Developer', 'Google UX Certificate'],
      status: 'verified',
      ratingAvg: 4.75,
      ratingCount: 19,
      completedJobs: 29,
      totalEarnings: 760000,
    },
    {
      name: 'Murugan S',
      email: 'provider4@bidnest.com',
      city: 'Coimbatore',
      phone: '+91 98422 70004',
      businessName: 'SparkGrid Electrical & Solar',
      bio: 'Licensed Class-A electrical contractor for residential rewiring, inverter backup, and rooftop solar systems.',
      skills: ['House Wiring', 'Inverter Setup', 'Solar Rooftop', 'DB Panel Upgrade'],
      cats: ['electrical', 'repair-maintenance'],
      areas: ['Coimbatore', 'Pollachi', 'Madurai'],
      exp: 14,
      certs: ['TNEB Class-A Wireman License', 'MNRE Solar Installer'],
      status: 'verified',
      ratingAvg: 4.7,
      ratingCount: 22,
      completedJobs: 65,
      totalEarnings: 410000,
    },
    {
      name: 'Surya Prakash',
      email: 'provider5@bidnest.com',
      city: 'Madurai',
      phone: '+91 97891 70005',
      businessName: 'Apex BuildCorp & Interiors',
      bio: 'Turnkey home renovation, modular kitchens, false ceilings, and waterproofing specialists.',
      skills: ['Modular Kitchen', 'False Ceiling', 'Tiling', 'Waterproofing'],
      cats: ['construction', 'painting', 'home-services'],
      areas: ['Madurai', 'Coimbatore', 'Chennai'],
      exp: 11,
      certs: ['ISO 9001 Quality Contractor', 'Dr. Fixit Certified'],
      status: 'verified',
      ratingAvg: 4.6,
      ratingCount: 15,
      completedJobs: 23,
      totalEarnings: 840000,
    },
    {
      name: 'Lakshmi Narayanan',
      email: 'provider6@bidnest.com',
      city: 'Pollachi',
      phone: '+91 94431 70006',
      businessName: 'AquaFlow Plumbing & Sanitary',
      bio: 'Fast, clean plumbing solutions including concealed piping, pressure pumps, and bathroom remodeling.',
      skills: ['Concealed Piping', 'Leak Detection', 'Pump Installation', 'Sanitary Fitting'],
      cats: ['plumbing', 'repair-maintenance'],
      areas: ['Pollachi', 'Coimbatore'],
      exp: 8,
      certs: ['Jaquar Certified Plumber'],
      status: 'verified',
      ratingAvg: 4.65,
      ratingCount: 18,
      completedJobs: 51,
      totalEarnings: 275000,
    },
    {
      name: 'Rohan Deshmukh',
      email: 'provider7@bidnest.com',
      city: 'Bengaluru',
      phone: '+91 98801 70007',
      businessName: 'GrowthPulse Digital Agency',
      bio: 'ROI-driven SEO, Google Ads, and Meta performance marketing for local businesses and D2C brands.',
      skills: ['SEO', 'Google Ads', 'Meta Ads', 'Content Strategy'],
      cats: ['digital-marketing', 'web-development'],
      areas: ['Bengaluru', 'Chennai', 'Coimbatore'],
      exp: 6,
      certs: ['Google Ads Partner', 'Meta Blueprint Certified'],
      status: 'verified',
      ratingAvg: 4.8,
      ratingCount: 14,
      completedJobs: 27,
      totalEarnings: 390000,
    },
    {
      name: 'Senthil Nathan',
      email: 'pending1@bidnest.com',
      city: 'Coimbatore',
      phone: '+91 98422 70008',
      businessName: 'SwiftMove Packers & Logistics',
      bio: 'Safe intercity household shifting and commercial transport with GPS-tracked closed containers.',
      skills: ['Home Shifting', 'Bubble Packing', 'Vehicle Carrier'],
      cats: ['transport', 'home-services'],
      areas: ['Coimbatore', 'Chennai', 'Bengaluru'],
      exp: 5,
      certs: ['IBA Approved Transporter'],
      status: 'pending',
      ratingAvg: 0,
      ratingCount: 0,
      completedJobs: 0,
      totalEarnings: 0,
    },
    {
      name: 'Nithya Balaji',
      email: 'pending2@bidnest.com',
      city: 'Chennai',
      phone: '+91 98401 70009',
      businessName: 'BrightPath Academy & Tutors',
      bio: 'Personalized 1-on-1 coaching for CBSE Math/Science, JEE foundation, and Full-Stack coding.',
      skills: ['CBSE Math', 'Physics', 'Python', 'IELTS Coaching'],
      cats: ['tutoring'],
      areas: ['Chennai', 'Bengaluru'],
      exp: 6,
      certs: ['M.Sc Mathematics', 'Cambridge CELTA'],
      status: 'pending',
      ratingAvg: 0,
      ratingCount: 0,
      completedJobs: 0,
      totalEarnings: 0,
    },
    {
      name: 'Deepak Varma',
      email: 'pending3@bidnest.com',
      city: 'Madurai',
      phone: '+91 97890 70010',
      businessName: 'CoolAir HVAC & Appliance Care',
      bio: 'Split & window AC installation, inverter PCB repair, and washing machine servicing.',
      skills: ['AC Gas Refill', 'Inverter PCB Repair', 'Refrigerator Service'],
      cats: ['repair-maintenance', 'electrical'],
      areas: ['Madurai', 'Coimbatore'],
      exp: 4,
      certs: ['Daikin Service Technician'],
      status: 'pending',
      ratingAvg: 0,
      ratingCount: 0,
      completedJobs: 0,
      totalEarnings: 0,
    },
  ];

  const providerUsers = await User.insertMany(
    providerDefs.map((p) => ({
      name: p.name,
      email: p.email,
      password: providerHash,
      role: 'provider',
      phone: p.phone,
      city: p.city,
      address: `${p.city}, India`,
      isBlocked: false,
    }))
  );

  const providerProfiles = await ProviderProfile.insertMany(
    providerDefs.map((p, idx) => ({
      user: providerUsers[idx]._id,
      businessName: p.businessName,
      bio: p.bio,
      skills: p.skills,
      categories: p.cats.map((s) => catBySlug[s]._id),
      serviceAreas: p.areas,
      yearsOfExperience: p.exp,
      certifications: p.certs,
      isAvailable: true,
      verificationStatus: p.status,
      ratingAvg: p.ratingAvg,
      ratingCount: p.ratingCount,
      completedJobs: p.completedJobs,
      totalEarnings: p.totalEarnings,
    }))
  );

  const verifiedProviders = providerUsers.slice(0, 7);

  // 3. Requirements (28 realistic reverse auctions)
  const now = Date.now();
  const min = 60 * 1000;
  const hr = 60 * min;

  const reqSpecs = [
    // Closing very soon (great for live demo & anti-sniping!)
    {
      customerIdx: 0,
      title: '2BHK Full Interior Painting with Asian Paints Royale',
      description: 'Looking for complete interior wall putty touch-up, primer, and 2 coats of Asian Paints Royale Luxury Emulsion for a 1,150 sq.ft 2BHK apartment in RS Puram. Furniture masking and post-work cleanup required.',
      cat: 'painting',
      sub: 'Interior 2BHK/3BHK',
      bMin: 18000,
      bMax: 32000,
      city: 'Coimbatore',
      type: 'open',
      status: 'closing_soon',
      endsInMs: 12 * min,
      durHrs: 24,
    },
    {
      customerIdx: 1,
      title: 'Candid Wedding Photography & 4K Highlights Film (2 Days)',
      description: 'Need a 3-member crew for traditional + candid photography and 4K cinematic highlights for our family wedding in Adyar, Chennai. Deliverables: 500 edited photos + 15-min highlight film + 1 hardcover album.',
      cat: 'photography',
      sub: 'Wedding Candid',
      bMin: 45000,
      bMax: 85000,
      city: 'Chennai',
      type: 'open',
      status: 'closing_soon',
      endsInMs: 28 * min,
      durHrs: 72,
    },
    {
      customerIdx: 2,
      title: 'E-Commerce Website in React + Node.js for Handloom Boutique',
      description: 'Need a responsive e-commerce store with catalog filters, cart, simulated/Razorpay-ready checkout, order dashboard, and admin product management. Mobile-first UI is critical.',
      cat: 'web-development',
      sub: 'E-Commerce Store',
      bMin: 25000,
      bMax: 55000,
      city: 'Bengaluru',
      type: 'open',
      status: 'closing_soon',
      endsInMs: 48 * min,
      durHrs: 72,
    },
    // Active Open Auctions
    {
      customerIdx: 0,
      title: '3kVA Inverter & Dual Tubular Battery Setup for Home',
      description: 'Supply and installation of pure sine-wave 3kVA inverter wiring connected to 4 rooms, Wi-Fi router, and fridge circuit. Neat concealed cabling required.',
      cat: 'electrical',
      sub: 'UPS & Inverter',
      bMin: 12000,
      bMax: 22000,
      city: 'Coimbatore',
      type: 'open',
      status: 'open',
      endsInMs: 5 * hr,
      durHrs: 24,
    },
    {
      customerIdx: 3,
      title: 'Terrace Waterproofing (1,400 sq.ft) with Dr. Fixit Roofseal',
      description: 'Severe monsoon dampness in top-floor ceiling. Need crack filling, primer coat, and 2 coats of elastomeric waterproof membrane with minimum 5-year service warranty.',
      cat: 'construction',
      sub: 'Waterproofing',
      bMin: 28000,
      bMax: 46000,
      city: 'Madurai',
      type: 'open',
      status: 'open',
      endsInMs: 14 * hr,
      durHrs: 72,
    },
    {
      customerIdx: 4,
      title: 'Complete 2 Bathroom Concealed Plumbing & Sanitary Fitting',
      description: 'Renovating two bathrooms in Pollachi. Require CPVC hot/cold concealed piping, wall-hung commode frames, diverter installation, and pressure testing.',
      cat: 'plumbing',
      sub: 'Bathroom Fitting',
      bMin: 16000,
      bMax: 28000,
      city: 'Pollachi',
      type: 'open',
      status: 'open',
      endsInMs: 18 * hr,
      durHrs: 48,
    },
    {
      customerIdx: 2,
      title: '3-Month Local SEO & Google Ads Campaign for Dental Clinic',
      description: 'Looking to rank for dental implants and orthodontics in Indiranagar, Bengaluru. Include Google Business Profile optimization, 8 blog posts, and weekly ad spend reporting.',
      cat: 'digital-marketing',
      sub: 'Local SEO',
      bMin: 18000,
      bMax: 35000,
      city: 'Bengaluru',
      type: 'sealed',
      status: 'open',
      endsInMs: 22 * hr,
      durHrs: 72,
    },
    {
      customerIdx: 1,
      title: 'Corporate Annual Day Stage Decor, LED Wall & Sound Setup',
      description: 'Event for 250 employees at a hotel in Guindy, Chennai. Need 16x10 ft P3 LED wall, cordless mics, stage floral/truss decor, and on-site AV technician.',
      cat: 'event-management',
      sub: 'Corporate Summit',
      bMin: 55000,
      bMax: 95000,
      city: 'Chennai',
      type: 'sealed',
      status: 'open',
      endsInMs: 36 * hr,
      durHrs: 72,
    },
    {
      customerIdx: 0,
      title: 'Split AC 1.5 Ton Deep Jet Wash + 2 Units Gas Top-up',
      description: 'Servicing 3 split ACs (2 Daikin, 1 LG) in Race Course area. Include indoor/outdoor coil jet wash, drain pipe flushing, and R32 refrigerant check.',
      cat: 'repair-maintenance',
      sub: 'AC Service & Gas',
      bMin: 2500,
      bMax: 5500,
      city: 'Coimbatore',
      type: 'open',
      status: 'open',
      endsInMs: 8 * hr,
      durHrs: 24,
    },
    {
      customerIdx: 4,
      title: '3BHK Post-Renovation Deep Cleaning & Pest Treatment',
      description: 'Need mechanized floor scrubbing, kitchen degreasing, window track vacuuming, and herbal cockroach/ant gel treatment before move-in.',
      cat: 'home-services',
      sub: 'Deep Cleaning',
      bMin: 6000,
      bMax: 11000,
      city: 'Pollachi',
      type: 'open',
      status: 'open',
      endsInMs: 30 * hr,
      durHrs: 48,
    },
    {
      customerIdx: 2,
      title: 'Modular L-Shaped Kitchen Renovation (Marine Ply + Acrylic)',
      description: '10x8 ft kitchen needing BWR marine plywood carcasses, soft-close Hettich channels, and high-gloss acrylic shutters with quartz countertop cut-out.',
      cat: 'construction',
      sub: 'Modular Kitchen',
      bMin: 95000,
      bMax: 155000,
      city: 'Bengaluru',
      type: 'open',
      status: 'open',
      endsInMs: 60 * hr,
      durHrs: 168,
    },
    {
      customerIdx: 3,
      title: '2BHK Household Shifting from Madurai to Coimbatore',
      description: 'Complete packing with 3-ply corrugated sheets, bubble wrap, loading, closed-container transport (210 km), and unloading to 2nd floor with lift.',
      cat: 'transport',
      sub: 'Intercity Shifting',
      bMin: 14000,
      bMax: 24000,
      city: 'Madurai',
      type: 'open',
      status: 'open',
      endsInMs: 42 * hr,
      durHrs: 72,
    },
    {
      customerIdx: 1,
      title: '1-on-1 Full-Stack MERN Interview Prep & DSA Coaching (20 Hrs)',
      description: 'Looking for an experienced mentor for weekend live sessions covering React performance, Node scaling, and 30 curated DSA problems.',
      cat: 'tutoring',
      sub: 'Full-Stack Coding',
      bMin: 10000,
      bMax: 20000,
      city: 'Chennai',
      type: 'open',
      status: 'open',
      endsInMs: 52 * hr,
      durHrs: 72,
    },
    {
      customerIdx: 0,
      title: '4-Camera HD CCTV Installation with 1TB NVR & Mobile View',
      description: 'Independent villa perimeter coverage in Saibaba Colony. Supply & install 4 weatherproof night-vision IP cameras with neat PVC conduit wiring.',
      cat: 'repair-maintenance',
      sub: 'CCTV Installation',
      bMin: 13000,
      bMax: 22000,
      city: 'Coimbatore',
      type: 'open',
      status: 'open',
      endsInMs: 26 * hr,
      durHrs: 48,
    },
    {
      customerIdx: 2,
      title: 'B2B SaaS Product Explainer Landing Page + Framer Animations',
      description: 'Need a crisp, conversion-focused SaaS marketing website (5 pages) in React + Tailwind with interactive pricing calculator and blog CMS.',
      cat: 'web-development',
      sub: 'Business Website',
      bMin: 20000,
      bMax: 42000,
      city: 'Bengaluru',
      type: 'sealed',
      status: 'open',
      endsInMs: 65 * hr,
      durHrs: 168,
    },
    {
      customerIdx: 3,
      title: 'Exterior Weathercoat Repainting for 2-Storey Independent House',
      description: 'Scaffolding, pressure washing, crack-seal primer, and 2 coats of Apex Ultima Weatherproof exterior emulsion (~2,800 sq.ft wall area).',
      cat: 'painting',
      sub: 'Exterior Weathercoat',
      bMin: 35000,
      bMax: 58000,
      city: 'Madurai',
      type: 'open',
      status: 'open',
      endsInMs: 70 * hr,
      durHrs: 168,
    },
    {
      customerIdx: 1,
      title: 'Product Photography (40 SKUs Jewellery & Lifestyle Shots)',
      description: 'Studio white-background + 10 styled model shots for an upcoming D2C silver jewellery launch. High-res retouched PNG/JPG deliverables.',
      cat: 'photography',
      sub: 'Product Shoot',
      bMin: 15000,
      bMax: 28000,
      city: 'Chennai',
      type: 'open',
      status: 'open',
      endsInMs: 80 * hr,
      durHrs: 168,
    },
    {
      customerIdx: 4,
      title: '1.5 HP Borewell Submersible Pump Replacement & Starter Box',
      description: 'Existing pump motor burnt out. Need extraction, new CRI/Texmo 1.5 HP pump lowering, waterproof cable joint, and auto-cutoff starter panel.',
      cat: 'plumbing',
      sub: 'Borewell Motor',
      bMin: 14000,
      bMax: 23000,
      city: 'Pollachi',
      type: 'open',
      status: 'open',
      endsInMs: 19 * hr,
      durHrs: 48,
    },
    // Closed (awaiting customer award)
    {
      customerIdx: 0,
      title: 'Living Room Gypsum False Ceiling with Cove LED Lighting',
      description: '320 sq.ft hall ceiling design using Saint-Gobain gypsum boards, GI channels, and warm-white strip lighting + 6 recessed spotlights.',
      cat: 'construction',
      sub: 'False Ceiling',
      bMin: 24000,
      bMax: 38000,
      city: 'Coimbatore',
      type: 'open',
      status: 'closed',
      endsInMs: -3 * hr,
      durHrs: 48,
    },
    {
      customerIdx: 1,
      title: 'Instagram Reels & Performance Ad Creative Pack (12 Videos)',
      description: 'Script, shoot/edit 12 high-hook vertical reels for a skincare brand launch in Chennai.',
      cat: 'digital-marketing',
      sub: 'Performance Ads',
      bMin: 18000,
      bMax: 30000,
      city: 'Chennai',
      type: 'open',
      status: 'closed',
      endsInMs: -10 * hr,
      durHrs: 72,
    },
    // Awarded / Completed (for orders, escrow, reviews, and savings stats!)
    {
      customerIdx: 0,
      title: 'Master Bedroom Wardrobe Polish & Texture Accent Wall',
      description: 'PU melamine polish for teakwood wardrobe + Italian stucco finish on 120 sq.ft headboard wall.',
      cat: 'painting',
      sub: 'Texture Wall',
      bMin: 14000,
      bMax: 24000,
      city: 'Coimbatore',
      type: 'open',
      status: 'completed',
      endsInMs: -120 * hr,
      durHrs: 48,
    },
    {
      customerIdx: 1,
      title: 'Pre-Wedding Couple Shoot at Mahabalipuram & Pondicherry',
      description: 'Full-day outdoor shoot with 2 outfit changes, 80 retouched photos, and 3-minute teaser reel.',
      cat: 'photography',
      sub: 'Wedding Candid',
      bMin: 22000,
      bMax: 36000,
      city: 'Chennai',
      type: 'open',
      status: 'completed',
      endsInMs: -160 * hr,
      durHrs: 72,
    },
    {
      customerIdx: 2,
      title: 'Clinic Appointment Booking Portal (React + Express)',
      description: 'Patient appointment slot booking, doctor calendar, and SMS confirmation workflow for 4 doctors.',
      cat: 'web-development',
      sub: 'MERN Web App',
      bMin: 35000,
      bMax: 60000,
      city: 'Bengaluru',
      type: 'open',
      status: 'completed',
      endsInMs: -200 * hr,
      durHrs: 168,
    },
    {
      customerIdx: 0,
      title: '3-Phase Main DB Panel Upgrade & Earthing Pit Installation',
      description: 'Replace old fuse box with Havells 12-way TPN DB, RCCB protection, and copper chemical earthing.',
      cat: 'electrical',
      sub: 'DB Panel Upgrade',
      bMin: 12000,
      bMax: 20000,
      city: 'Coimbatore',
      type: 'open',
      status: 'awarded',
      endsInMs: -40 * hr,
      durHrs: 48,
    },
    {
      customerIdx: 3,
      title: '1,000L Overhead Tank Cleaning + Pressure Booster Pump Setup',
      description: 'Antibacterial tank cleaning and Grundfos booster pump installation for top-floor bathrooms.',
      cat: 'plumbing',
      sub: 'Overhead Tank',
      bMin: 8000,
      bMax: 15000,
      city: 'Madurai',
      type: 'open',
      status: 'awarded',
      endsInMs: -28 * hr,
      durHrs: 24,
    },
    {
      customerIdx: 2,
      title: 'Google Ads Audit & Landing Page Conversion Optimization',
      description: 'Reduce CPA by restructuring search campaigns and redesigning above-the-fold lead form.',
      cat: 'digital-marketing',
      sub: 'Performance Ads',
      bMin: 15000,
      bMax: 25000,
      city: 'Bengaluru',
      type: 'open',
      status: 'completed',
      endsInMs: -240 * hr,
      durHrs: 72,
    },
    // Expired & Cancelled & Draft
    {
      customerIdx: 4,
      title: 'Custom Teakwood Main Door Carving & Brass Fittings',
      description: 'Need traditional Chettinad style main door carving work in Pollachi.',
      cat: 'repair-maintenance',
      sub: 'Carpentry',
      bMin: 18000,
      bMax: 28000,
      city: 'Pollachi',
      type: 'open',
      status: 'expired',
      endsInMs: -48 * hr,
      durHrs: 48,
    },
    {
      customerIdx: 0,
      title: 'Home Office Ergonomic Desk & Acoustic Wall Paneling (Draft)',
      description: 'Draft requirement for custom wall shelving and acoustic felt panels in study room.',
      cat: 'construction',
      sub: 'False Ceiling',
      bMin: 15000,
      bMax: 26000,
      city: 'Coimbatore',
      type: 'open',
      status: 'draft',
      endsInMs: 72 * hr,
      durHrs: 72,
    },
  ];

  const requirements = [];
  for (const spec of reqSpecs) {
    const endsAt = new Date(now + spec.endsInMs);
    const startsAt = new Date(endsAt.getTime() - spec.durHrs * hr);
    const reqDoc = await Requirement.create({
      customer: customers[spec.customerIdx]._id,
      title: spec.title,
      description: spec.description,
      category: catBySlug[spec.cat]._id,
      subcategory: spec.sub,
      budgetMin: spec.bMin,
      budgetMax: spec.bMax,
      city: spec.city,
      preferredStartDate: new Date(now + 5 * 24 * hr),
      durationHours: spec.durHrs,
      auctionType: spec.type,
      status: spec.status,
      startsAt,
      endsAt,
      originalEndsAt: endsAt,
      attachments: [],
    });
    requirements.push(reqDoc);
  }

  // 4. Create 90+ realistic bids with price-drop history
  const createdBidsByReq = new Map();
  let totalBidCount = 0;

  for (let i = 0; i < requirements.length; i++) {
    const reqDoc = requirements[i];
    if (['draft', 'expired'].includes(reqDoc.status)) continue;

    // Pick 3 to 5 providers to bid on each active/closed/awarded requirement
    const numBidders = i < 6 ? 5 : 4;
    const reqBids = [];

    for (let j = 0; j < numBidders; j++) {
      const provUser = verifiedProviders[(i + j) % verifiedProviders.length];
      // Ensure prices drop noticeably below budgetMax
      const baseRatio = 0.96 - j * 0.06; // 96%, 90%, 84%, 78%, 72% of budgetMax
      const initialAmount = Math.round((reqDoc.budgetMax * (baseRatio + 0.05)) / 100) * 100;
      const finalAmount = Math.max(
        Math.round((reqDoc.budgetMin * 0.85) / 100) * 100,
        Math.round((reqDoc.budgetMax * baseRatio) / 100) * 100
      );

      const history = [];
      if (finalAmount < initialAmount) {
        const midAmount = Math.round(((initialAmount + finalAmount) / 2) / 100) * 100;
        history.push({
          amount: initialAmount,
          deliveryDays: 7 + j,
          message: 'Initial competitive estimate covering materials and labor.',
          updatedAt: new Date(now - (12 - j) * hr),
        });
        if (midAmount > finalAmount && j % 2 === 0) {
          history.push({
            amount: midAmount,
            deliveryDays: 6 + j,
            message: 'Revised quote after optimizing material procurement.',
            updatedAt: new Date(now - (6 - j) * hr),
          });
        }
      }

      const bid = await Bid.create({
        requirement: reqDoc._id,
        provider: provUser._id,
        aliasLabel: `Provider #${j + 1}`,
        amount: finalAmount,
        deliveryDays: 3 + ((i + j) % 8),
        message: `We have completed 25+ similar projects in ${reqDoc.city}. Our quotation includes full material warranty, dedicated supervisor, and zero hidden charges.`,
        lineItems: [
          { item: 'Core Labor & Execution', cost: Math.round(finalAmount * 0.55) },
          { item: 'Premium Materials & Consumables', cost: Math.round(finalAmount * 0.35) },
          { item: 'Cleanup, QA & Warranty', cost: finalAmount - Math.round(finalAmount * 0.55) - Math.round(finalAmount * 0.35) },
        ],
        warranty: j % 2 === 0 ? '12-Month Service Warranty' : '6-Month Workmanship Guarantee',
        status: j === 1 && reqDoc.status === 'open' ? 'shortlisted' : 'active',
        history,
      });
      reqBids.push(bid);
      totalBidCount++;
    }

    reqBids.sort((a, b) => a.amount - b.amount);
    reqDoc.bidCount = reqBids.length;
    reqDoc.lowestBidAmount = reqBids[0].amount;
    reqDoc.lowestBidProvider = reqBids[0].provider;
    await reqDoc.save();
    createdBidsByReq.set(reqDoc._id.toString(), reqBids);
  }

  // 5. Orders, Transactions, Reviews for Awarded & Completed requirements
  const completedOrAwarded = requirements.filter((r) => ['awarded', 'completed'].includes(r.status));
  const createdOrders = [];

  for (let idx = 0; idx < completedOrAwarded.length; idx++) {
    const reqDoc = completedOrAwarded[idx];
    const reqBids = createdBidsByReq.get(reqDoc._id.toString()) || [];
    if (reqBids.length === 0) continue;

    const winningBid = reqBids[0];
    winningBid.status = 'awarded';
    await winningBid.save();

    await Bid.updateMany(
      { requirement: reqDoc._id, _id: { $ne: winningBid._id } },
      { $set: { status: 'not_selected' } }
    );

    reqDoc.awardedBid = winningBid._id;
    reqDoc.awardedProvider = winningBid.provider;
    await reqDoc.save();

    const isCompleted = reqDoc.status === 'completed';
    const commPct = 5;
    const commAmt = Math.round((winningBid.amount * commPct) / 100);
    const netAmt = winningBid.amount - commAmt;

    const order = await Order.create({
      orderNumber: `BN-2026120${idx + 1}-${1024 + idx * 17}`,
      requirement: reqDoc._id,
      bid: winningBid._id,
      customer: reqDoc.customer,
      provider: winningBid.provider,
      agreedAmount: winningBid.amount,
      commissionPercent: commPct,
      commissionAmount: commAmt,
      netProviderAmount: netAmt,
      status: isCompleted ? 'completed' : 'in_progress',
      escrowStatus: isCompleted ? 'released' : 'held',
      completedAt: isCompleted ? new Date(now - (idx + 1) * 24 * hr) : null,
      milestones: [
        { title: 'Scope Confirmation & Mobilization', status: 'completed', note: 'Verified on site' },
        { title: 'Core Service Execution', status: isCompleted ? 'completed' : 'in_progress', note: 'Going smoothly' },
        { title: 'Final Inspection & Handover', status: isCompleted ? 'completed' : 'pending', note: '' },
      ],
    });
    createdOrders.push(order);

    await Transaction.create({
      order: order._id,
      user: reqDoc.customer,
      type: 'escrow_deposit',
      amount: winningBid.amount,
      status: 'completed',
      referenceId: `ESC-SEED-${idx + 1}01`,
      description: `Escrow funded for Order #${order.orderNumber}`,
    });

    if (isCompleted) {
      await Transaction.create({
        order: order._id,
        user: winningBid.provider,
        type: 'escrow_release',
        amount: netAmt,
        status: 'completed',
        referenceId: `REL-SEED-${idx + 1}02`,
        description: `Escrow released for Order #${order.orderNumber}`,
      });

      await Review.create({
        order: order._id,
        requirement: reqDoc._id,
        reviewer: reqDoc.customer,
        reviewee: winningBid.provider,
        reviewerRole: 'customer',
        rating: idx % 2 === 0 ? 5 : 4,
        comment:
          'Super transparent reverse-auction experience! Saved over 20% compared to local quotes and the team finished ahead of schedule.',
      });
    }
  }

  // 6. Q&A Threads
  await Question.create([
    {
      requirement: requirements[0]._id,
      askedBy: verifiedProviders[0]._id,
      question: 'Is the apartment currently occupied or vacant? Will scaffolding be needed for balcony walls?',
      answer: 'The apartment is vacant until the 15th of this month. No external scaffolding needed—only balcony interior walls.',
      answeredBy: customers[0]._id,
      answeredAt: new Date(now - 2 * hr),
    },
    {
      requirement: requirements[0]._id,
      askedBy: verifiedProviders[4]._id,
      question: 'Should ceiling whitewash be included in the quote?',
      answer: 'Yes, please include ceiling distemper/emulsion for all rooms and hallway.',
      answeredBy: customers[0]._id,
      answeredAt: new Date(now - 1 * hr),
    },
    {
      requirement: requirements[2]._id,
      askedBy: verifiedProviders[2]._id,
      question: 'Do you already have a domain and product photos ready, or should we include catalog setup?',
      answer: 'Domain is registered and we have ~60 product photos ready in Google Drive.',
      answeredBy: customers[2]._id,
      answeredAt: new Date(now - 3 * hr),
    },
  ]);

  // 7. Conversations & Messages
  const conv1 = await Conversation.create({
    requirement: requirements[0]._id,
    participants: [customers[0]._id, verifiedProviders[0]._id],
    lastMessage: 'We can bring Asian Paints Royale shade cards tomorrow morning at 10 AM.',
    lastMessageAt: new Date(now - 15 * min),
    unreadCounts: { [customers[0]._id.toString()]: 1, [verifiedProviders[0]._id.toString()]: 0 },
  });

  await Message.create([
    {
      conversation: conv1._id,
      sender: customers[0]._id,
      text: 'Hi Vikram, saw your quote on the 2BHK painting requirement. Does it include Royale Matte finish?',
      readBy: [customers[0]._id, verifiedProviders[0]._id],
    },
    {
      conversation: conv1._id,
      sender: verifiedProviders[0]._id,
      text: 'Yes ma’am! Both Royale Luxury Emulsion and Matte are covered. We can bring Asian Paints Royale shade cards tomorrow morning at 10 AM.',
      readBy: [verifiedProviders[0]._id],
    },
  ]);

  // 8. Watchlist for demo provider
  await Watchlist.create([
    { user: verifiedProviders[0]._id, requirement: requirements[0]._id },
    { user: verifiedProviders[0]._id, requirement: requirements[4]._id },
    { user: verifiedProviders[0]._id, requirement: requirements[15]._id },
  ]);

  // 9. Notifications
  await Notification.create([
    {
      user: customers[0]._id,
      type: 'closing_soon',
      title: 'Auction Closing Soon',
      message: `Your auction "${requirements[0].title}" ends in under 15 minutes with ${requirements[0].bidCount} competing bids!`,
      link: `/auctions/${requirements[0]._id}`,
    },
    {
      user: customers[0]._id,
      type: 'new_bid',
      title: 'New Lower Quotation!',
      message: `A verified provider lowered their bid to ₹${requirements[0].lowestBidAmount?.toLocaleString('en-IN')} on "${requirements[0].title}".`,
      link: `/auctions/${requirements[0]._id}`,
    },
    {
      user: verifiedProviders[0]._id,
      type: 'verification_result',
      title: 'Verified Provider Badge Active',
      message: 'Kovai Elite Painters & Decor is verified. You have full access to bid on live reverse auctions.',
      link: '/browse',
    },
    {
      user: verifiedProviders[0]._id,
      type: 'new_message',
      title: 'New message from Priya Nair',
      message: 'Hi Vikram, saw your quote on the 2BHK painting requirement...',
      link: `/messages?conversation=${conv1._id}`,
    },
  ]);

  // 10. Sample Dispute for Admin
  if (createdOrders.length > 0) {
    await Dispute.create({
      order: createdOrders[createdOrders.length - 1]._id,
      requirement: createdOrders[createdOrders.length - 1].requirement,
      raisedBy: createdOrders[createdOrders.length - 1].customer,
      againstUser: createdOrders[createdOrders.length - 1].provider,
      reason: 'Minor schedule delay in material delivery',
      description: 'Provider requested a 1-day extension due to pump valve availability; logging here for timeline visibility.',
      status: 'open',
    });
  }

  await AuditLog.create({
    actor: admin.insertedId,
    action: 'SYSTEM_SEEDED',
    targetType: 'System',
    details: { requirements: requirements.length, bids: totalBidCount, orders: createdOrders.length },
  });

  if (!silent) {
    console.log('\n=======================================================');
    console.log(' BidNest Seed Complete!');
    console.log('-------------------------------------------------------');
    console.log(` Categories:   ${categories.length}`);
    console.log(` Customers:    ${customers.length}`);
    console.log(` Providers:    ${providerUsers.length} (7 verified, 3 pending)`);
    console.log(` Requirements: ${requirements.length}`);
    console.log(` Bids:         ${totalBidCount}`);
    console.log(` Orders:       ${createdOrders.length}`);
    console.log('-------------------------------------------------------');
    console.log(' Demo Credentials:');
    console.log('   Admin:    admin@bidnest.com    / Admin@123');
    console.log('   Customer: customer@bidnest.com / Customer@123');
    console.log('   Provider: provider@bidnest.com / Provider@123');
    console.log('=======================================================\n');
  }

  return {
    categories: categories.length,
    requirements: requirements.length,
    bids: totalBidCount,
    orders: createdOrders.length,
  };
}

module.exports = { seedDatabase };
