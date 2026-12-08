import {
  type ChannelAssumptionInput,
  runMarketingSimulation,
} from './simulation-engine';

export const DEMO_DISCLAIMER =
  'DEMO DATA — FICTIONAL BUSINESS — NOT REAL CUSTOMER DATA';

export interface DemoProfileDefinition {
  slug: string;
  name: string;
  category: string;
  shortDescription: string;
  exampleProduct: string;
  sellingPrice: string;
  variableCost: string;
  currency: string;
  marketingBudget: string;
  campaignDuration: string;
  location: string;
  disclaimer: string;
  channels: ChannelAssumptionInput[];
  campaigns: Array<{
    name: string;
    channel: string;
    status: string;
    budget: string;
    notes: string;
  }>;
  repeatAssumptionNote?: string;
}

const RAW_DEMO_DEFINITIONS: DemoProfileDefinition[] = [
  {
    slug: 'rangriti-fashion-house',
    name: 'Rangriti Fashion House',
    category: 'Clothing & Fashion',
    shortDescription:
      'Boutique ethnic wear and handloom saree label running festive social and creator campaigns.',
    exampleProduct: 'Designer Saree',
    sellingPrice: '2499.00',
    variableCost: '1450.00',
    currency: 'INR',
    marketingBudget: '120000.00',
    campaignDuration: '30 Days (Illustrative Festive Cycle)',
    location: 'Jaipur, India (Fictional)',
    disclaimer: DEMO_DISCLAIMER,
    channels: [
      {
        channelCode: 'INSTAGRAM_ADS',
        channelName: 'Instagram Ads',
        calculationModel: 'CPC',
        allocatedBudget: '55000.00',
        estimatedCpc: '11.00',
        leadConversionRatePct: '5.50',
        leadToCustomerRatePct: '24.00',
      },
      {
        channelCode: 'FACEBOOK_ADS',
        channelName: 'Facebook Ads',
        calculationModel: 'CPC',
        allocatedBudget: '35000.00',
        estimatedCpc: '10.00',
        leadConversionRatePct: '4.50',
        leadToCustomerRatePct: '20.00',
      },
      {
        channelCode: 'INFLUENCER_MARKETING',
        channelName: 'Influencer Marketing',
        calculationModel: 'FIXED_TRAFFIC',
        allocatedBudget: '30000.00',
        estimatedVisits: '3200',
        leadConversionRatePct: '6.00',
        leadToCustomerRatePct: '22.00',
      },
    ],
    campaigns: [
      {
        name: 'Festive Silk Saree Showcase',
        channel: 'Instagram Ads',
        status: 'Sample Active',
        budget: '55000.00',
        notes: 'Illustrative reel and carousel collection ads',
      },
      {
        name: 'Bridal Trousseau Retargeting',
        channel: 'Facebook Ads',
        status: 'Sample Active',
        budget: '35000.00',
        notes: 'Illustrative catalog retargeting campaign',
      },
      {
        name: 'Regional Creator Lookbook',
        channel: 'Influencer Marketing',
        status: 'Sample Completed',
        budget: '30000.00',
        notes: 'Illustrative creator styling collaborations',
      },
    ],
  },
  {
    slug: 'brightpath-academy',
    name: 'BrightPath Academy',
    category: 'Education & Coaching',
    shortDescription:
      'Test-prep coaching institute modeling lead generation and admission conversions across search and video.',
    exampleProduct: 'Competitive Exam Preparation Course',
    sellingPrice: '8999.00',
    variableCost: '2500.00',
    currency: 'INR',
    marketingBudget: '180000.00',
    campaignDuration: '45 Days (Illustrative Batch Intake)',
    location: 'Pune, India (Fictional)',
    disclaimer: DEMO_DISCLAIMER,
    channels: [
      {
        channelCode: 'GOOGLE_SEARCH_ADS',
        channelName: 'Google Search Ads',
        calculationModel: 'CPC',
        allocatedBudget: '80000.00',
        estimatedCpc: '20.00',
        leadConversionRatePct: '8.00',
        leadToCustomerRatePct: '18.00',
      },
      {
        channelCode: 'INSTAGRAM_ADS',
        channelName: 'Instagram Ads',
        calculationModel: 'CPC',
        allocatedBudget: '50000.00',
        estimatedCpc: '12.50',
        leadConversionRatePct: '5.00',
        leadToCustomerRatePct: '12.00',
      },
      {
        channelCode: 'YOUTUBE_ADS',
        channelName: 'YouTube Ads',
        calculationModel: 'CPC',
        allocatedBudget: '50000.00',
        estimatedCpc: '14.00',
        leadConversionRatePct: '4.50',
        leadToCustomerRatePct: '15.00',
      },
    ],
    campaigns: [
      {
        name: 'Exam Intent Search Capture',
        channel: 'Google Search Ads',
        status: 'Sample Active',
        budget: '80000.00',
        notes: 'Illustrative high-intent course keyword campaign',
      },
      {
        name: 'Free Mock Test Lead Form',
        channel: 'Instagram Ads',
        status: 'Sample Active',
        budget: '50000.00',
        notes: 'Illustrative lead-gen campaign for free diagnostic test',
      },
      {
        name: 'Faculty Strategy Walkthroughs',
        channel: 'YouTube Ads',
        status: 'Sample Active',
        budget: '50000.00',
        notes: 'Illustrative video discovery ads',
      },
    ],
  },
  {
    slug: 'futurebridge-education-campus',
    name: 'FutureBridge Education Campus',
    category: 'School & University',
    shortDescription:
      'Higher-education campus evaluating enquiry-to-admission funnel economics for annual enrollment.',
    exampleProduct: 'Annual Admission Program',
    sellingPrice: '45000.00',
    variableCost: '20000.00',
    currency: 'INR',
    marketingBudget: '300000.00',
    campaignDuration: '60 Days (Illustrative Admissions Window)',
    location: 'Bengaluru, India (Fictional)',
    disclaimer: DEMO_DISCLAIMER,
    channels: [
      {
        channelCode: 'GOOGLE_SEARCH_ADS',
        channelName: 'Google Search Ads',
        calculationModel: 'CPC',
        allocatedBudget: '140000.00',
        estimatedCpc: '35.00',
        leadConversionRatePct: '7.00',
        leadToCustomerRatePct: '10.00',
      },
      {
        channelCode: 'INSTAGRAM_ADS',
        channelName: 'Instagram Ads',
        calculationModel: 'CPC',
        allocatedBudget: '90000.00',
        estimatedCpc: '18.00',
        leadConversionRatePct: '4.50',
        leadToCustomerRatePct: '6.00',
      },
      {
        channelCode: 'FACEBOOK_ADS',
        channelName: 'Facebook Ads',
        calculationModel: 'CPC',
        allocatedBudget: '70000.00',
        estimatedCpc: '17.50',
        leadConversionRatePct: '4.00',
        leadToCustomerRatePct: '6.50',
      },
    ],
    campaigns: [
      {
        name: 'Undergraduate Admissions Search',
        channel: 'Google Search Ads',
        status: 'Sample Active',
        budget: '140000.00',
        notes: 'Illustrative parent and student search enquiries',
      },
      {
        name: 'Campus Tour & Open House',
        channel: 'Instagram Ads',
        status: 'Sample Active',
        budget: '90000.00',
        notes: 'Illustrative campus life reels and registration',
      },
      {
        name: 'Parent Information Sessions',
        channel: 'Facebook Ads',
        status: 'Sample Active',
        budget: '70000.00',
        notes: 'Illustrative webinar sign-up campaign',
      },
    ],
  },
  {
    slug: 'celebrationcraft-events',
    name: 'CelebrationCraft Events',
    category: 'Wedding & Events',
    shortDescription:
      'Full-service wedding planning studio tracking high-ticket consultation leads and booking conversion.',
    exampleProduct: 'Wedding Planning Package',
    sellingPrice: '250000.00',
    variableCost: '160000.00',
    currency: 'INR',
    marketingBudget: '150000.00',
    campaignDuration: '45 Days (Illustrative Wedding Season)',
    location: 'Udaipur, India (Fictional)',
    disclaimer: DEMO_DISCLAIMER,
    channels: [
      {
        channelCode: 'INSTAGRAM_ADS',
        channelName: 'Instagram Ads',
        calculationModel: 'CPC',
        allocatedBudget: '65000.00',
        estimatedCpc: '16.25',
        leadConversionRatePct: '3.50',
        leadToCustomerRatePct: '5.00',
      },
      {
        channelCode: 'GOOGLE_SEARCH_ADS',
        channelName: 'Google Search Ads',
        calculationModel: 'CPC',
        allocatedBudget: '50000.00',
        estimatedCpc: '25.00',
        leadConversionRatePct: '5.00',
        leadToCustomerRatePct: '6.00',
      },
      {
        channelCode: 'INFLUENCER_MARKETING',
        channelName: 'Influencer Marketing',
        calculationModel: 'FIXED_TRAFFIC',
        allocatedBudget: '35000.00',
        estimatedVisits: '1800',
        leadConversionRatePct: '4.00',
        leadToCustomerRatePct: '5.50',
      },
    ],
    campaigns: [
      {
        name: 'Destination Decor Portfolio',
        channel: 'Instagram Ads',
        status: 'Sample Active',
        budget: '65000.00',
        notes: 'Illustrative visual showcase for couples',
      },
      {
        name: 'Luxury Wedding Planner Search',
        channel: 'Google Search Ads',
        status: 'Sample Active',
        budget: '50000.00',
        notes: 'Illustrative consultation booking ads',
      },
      {
        name: 'Bridal Stylist Collaborations',
        channel: 'Influencer Marketing',
        status: 'Sample Active',
        budget: '35000.00',
        notes: 'Illustrative vendor spotlight features',
      },
    ],
  },
  {
    slug: 'dailyneeds-mart',
    name: 'DailyNeeds Mart',
    category: 'Local Retail',
    shortDescription:
      'Neighborhood grocery and essentials store combining local search, social, and WhatsApp re-orders.',
    exampleProduct: 'Monthly Household Essentials Basket',
    sellingPrice: '1499.00',
    variableCost: '1050.00',
    currency: 'INR',
    marketingBudget: '60000.00',
    campaignDuration: '30 Days (Illustrative Monthly Cycle)',
    location: 'Ahmedabad, India (Fictional)',
    disclaimer: DEMO_DISCLAIMER,
    repeatAssumptionNote:
      'Illustrative repeat assumption: customers purchasing monthly essentials baskets may reorder across subsequent months if retention remains consistent (not included in single-cycle baseline revenue above).',
    channels: [
      {
        channelCode: 'GOOGLE_SEARCH_ADS',
        channelName: 'Google Search Ads',
        calculationModel: 'CPC',
        allocatedBudget: '25000.00',
        estimatedCpc: '10.00',
        leadConversionRatePct: '10.00',
        leadToCustomerRatePct: '35.00',
      },
      {
        channelCode: 'INSTAGRAM_ADS',
        channelName: 'Instagram Ads',
        calculationModel: 'CPC',
        allocatedBudget: '20000.00',
        estimatedCpc: '8.00',
        leadConversionRatePct: '7.50',
        leadToCustomerRatePct: '28.00',
      },
      {
        channelCode: 'WHATSAPP_MARKETING',
        channelName: 'WhatsApp Marketing',
        calculationModel: 'FIXED_TRAFFIC',
        allocatedBudget: '15000.00',
        estimatedVisits: '2400',
        leadConversionRatePct: '12.00',
        leadToCustomerRatePct: '40.00',
      },
    ],
    campaigns: [
      {
        name: 'Near-Me Grocery & Essentials',
        channel: 'Google Search Ads',
        status: 'Sample Active',
        budget: '25000.00',
        notes: 'Illustrative 5km radius local search ads',
      },
      {
        name: 'Weekend Basket Specials',
        channel: 'Instagram Ads',
        status: 'Sample Active',
        budget: '20000.00',
        notes: 'Illustrative local geo-targeted offers',
      },
      {
        name: 'Monthly Refill Broadcasts',
        channel: 'WhatsApp Marketing',
        status: 'Sample Active',
        budget: '15000.00',
        notes: 'Illustrative opt-in customer broadcast list',
      },
    ],
  },
];

export function buildDemoProfilesData() {
  return RAW_DEMO_DEFINITIONS.map((def) => {
    const simulation = runMarketingSimulation({
      sellingPrice: def.sellingPrice,
      productCost: def.variableCost,
      totalBudget: def.marketingBudget,
      channels: def.channels,
    });

    return {
      slug: def.slug,
      name: def.name,
      category: def.category,
      shortDescription: def.shortDescription,
      exampleProduct: def.exampleProduct,
      sellingPrice: def.sellingPrice,
      variableCost: def.variableCost,
      currency: def.currency,
      marketingBudget: def.marketingBudget,
      disclaimer: def.disclaimer,
      dashboardJson: {
        disclaimer: def.disclaimer,
        location: def.location,
        campaignDuration: def.campaignDuration,
        repeatAssumptionNote: def.repeatAssumptionNote ?? null,
        summary: simulation.base,
        channels: simulation.channels,
        campaigns: def.campaigns,
        scenarios: simulation.scenarios,
      },
    };
  });
}
