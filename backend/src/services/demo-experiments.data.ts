import { Prisma } from '@prisma/client';
import {
  compareControlAndTreatment,
  type ExperimentPrimaryMetric,
  summarizeVariantMetrics,
} from './experiment-statistics';

const D = (v: string) => new Prisma.Decimal(v);

export const DEMO_EXPERIMENT_DISCLAIMER =
  'DEMO DATA — FICTIONAL EXPERIMENT — NOT REAL CUSTOMER RESULTS';

interface DemoExpSeed {
  slug: string;
  demoBusinessSlug: string;
  businessName: string;
  name: string;
  objective: string;
  hypothesis: string;
  primaryMetric: ExperimentPrimaryMetric;
  channel: string;
  experimentType: string;
  control: {
    name: string;
    impressions: number;
    clicks: number;
    visitors: number;
    leads: number;
    qualifiedLeads: number;
    customers: number;
    conversions: number;
    revenue: string;
    spend: string;
  };
  treatment: {
    name: string;
    impressions: number;
    clicks: number;
    visitors: number;
    leads: number;
    qualifiedLeads: number;
    customers: number;
    conversions: number;
    revenue: string;
    spend: string;
  };
}

const RAW_DEMO_EXPERIMENTS: DemoExpSeed[] = [
  {
    slug: 'rangriti-saree-creative-ab',
    demoBusinessSlug: 'rangriti-fashion-house',
    businessName: 'Rangriti Fashion House',
    name: 'Saree Ad Creative A versus B',
    objective: 'Increase Click-Through Rate',
    hypothesis:
      'Close-up handloom drape video reel (Variant B) will achieve higher CTR than static studio catalog image (Variant A).',
    primaryMetric: 'CTR',
    channel: 'Instagram Ads',
    experimentType: 'Ad Creative Test',
    control: {
      name: 'Control — Variant A (Static Catalog)',
      impressions: 20000,
      clicks: 440,
      visitors: 400,
      leads: 24,
      qualifiedLeads: 14,
      customers: 6,
      conversions: 6,
      revenue: '14994.00',
      spend: '5000.00',
    },
    treatment: {
      name: 'Treatment — Variant B (Drape Reel)',
      impressions: 20000,
      clicks: 640,
      visitors: 580,
      leads: 38,
      qualifiedLeads: 22,
      customers: 9,
      conversions: 9,
      revenue: '22491.00',
      spend: '5000.00',
    },
  },
  {
    slug: 'brightpath-landing-page-ab',
    demoBusinessSlug: 'brightpath-academy',
    businessName: 'BrightPath Academy',
    name: 'Coaching Landing Page A versus B',
    objective: 'Increase Lead Conversion',
    hypothesis:
      'Adding a free diagnostic mock-test preview above the fold (Variant B) will increase visitor-to-lead conversion.',
    primaryMetric: 'CONVERSION_RATE',
    channel: 'Google Search Ads',
    experimentType: 'Landing Page A/B Test',
    control: {
      name: 'Control — Variant A (Standard Brochure Page)',
      impressions: 12000,
      clicks: 1200,
      visitors: 1100,
      leads: 66,
      qualifiedLeads: 35,
      customers: 11,
      conversions: 66,
      revenue: '98989.00',
      spend: '18000.00',
    },
    treatment: {
      name: 'Treatment — Variant B (Diagnostic Test Preview)',
      impressions: 12000,
      clicks: 1200,
      visitors: 1120,
      leads: 101,
      qualifiedLeads: 54,
      customers: 17,
      conversions: 101,
      revenue: '152983.00',
      spend: '18000.00',
    },
  },
  {
    slug: 'futurebridge-admission-cta-ab',
    demoBusinessSlug: 'futurebridge-education-campus',
    businessName: 'FutureBridge Education Campus',
    name: 'Admission CTA A versus B',
    objective: 'Increase Lead Conversion',
    hypothesis:
      'Replacing "Apply Now" with "Book 1-on-1 Campus Counseling" (Variant B) will increase enquiry submissions.',
    primaryMetric: 'CONVERSION_RATE',
    channel: 'Instagram Ads',
    experimentType: 'Call-to-Action Test',
    control: {
      name: 'Control — Variant A ("Apply Now")',
      impressions: 15000,
      clicks: 750,
      visitors: 700,
      leads: 28,
      qualifiedLeads: 14,
      customers: 2,
      conversions: 28,
      revenue: '90000.00',
      spend: '12000.00',
    },
    treatment: {
      name: 'Treatment — Variant B ("Book Campus Counseling")',
      impressions: 15000,
      clicks: 780,
      visitors: 720,
      leads: 47,
      qualifiedLeads: 24,
      customers: 3,
      conversions: 47,
      revenue: '135000.00',
      spend: '12000.00',
    },
  },
  {
    slug: 'celebrationcraft-wedding-offer-ab',
    demoBusinessSlug: 'celebrationcraft-events',
    businessName: 'CelebrationCraft Events',
    name: 'Wedding Offer A versus B',
    objective: 'Increase Lead Conversion',
    hypothesis:
      'Offering a complimentary venue moodboard consultation (Variant B) will increase consultation requests over a general brochure.',
    primaryMetric: 'CONVERSION_RATE',
    channel: 'Google Search Ads',
    experimentType: 'Offer Test',
    control: {
      name: 'Control — Variant A (Package Brochure)',
      impressions: 8000,
      clicks: 400,
      visitors: 380,
      leads: 19,
      qualifiedLeads: 10,
      customers: 1,
      conversions: 19,
      revenue: '250000.00',
      spend: '10000.00',
    },
    treatment: {
      name: 'Treatment — Variant B (Free Moodboard Consultation)',
      impressions: 8000,
      clicks: 410,
      visitors: 390,
      leads: 27,
      qualifiedLeads: 14,
      customers: 2,
      conversions: 27,
      revenue: '500000.00',
      spend: '10000.00',
    },
  },
  {
    slug: 'dailyneeds-whatsapp-offer-ab',
    demoBusinessSlug: 'dailyneeds-mart',
    businessName: 'DailyNeeds Mart',
    name: 'Retail WhatsApp Offer A versus B',
    objective: 'Increase Customer Conversion',
    hypothesis:
      'Bundled monthly essentials savings message (Variant B) will convert more recipients than flat 5% discount (Variant A).',
    primaryMetric: 'CUSTOMER_CONVERSION_RATE',
    channel: 'WhatsApp Marketing',
    experimentType: 'Offer Test',
    control: {
      name: 'Control — Variant A (Flat 5% Off)',
      impressions: 1000,
      clicks: 300,
      visitors: 300,
      leads: 60,
      qualifiedLeads: 45,
      customers: 24,
      conversions: 24,
      revenue: '35976.00',
      spend: '3000.00',
    },
    treatment: {
      name: 'Treatment — Variant B (Monthly Bundle Offer)',
      impressions: 1000,
      clicks: 340,
      visitors: 340,
      leads: 85,
      qualifiedLeads: 64,
      customers: 41,
      conversions: 41,
      revenue: '61459.00',
      spend: '3000.00',
    },
  },
];

export function buildDemoExperimentsData() {
  return RAW_DEMO_EXPERIMENTS.map((def) => {
    const ctrlTotals = {
      variantId: `${def.slug}-a`,
      variantName: def.control.name,
      isControl: true,
      channel: def.channel,
      impressions: def.control.impressions,
      reach: def.control.impressions,
      clicks: def.control.clicks,
      visitors: def.control.visitors,
      leads: def.control.leads,
      qualifiedLeads: def.control.qualifiedLeads,
      customers: def.control.customers,
      conversions: def.control.conversions,
      revenue: D(def.control.revenue),
      spend: D(def.control.spend),
    };
    const trtTotals = {
      variantId: `${def.slug}-b`,
      variantName: def.treatment.name,
      isControl: false,
      channel: def.channel,
      impressions: def.treatment.impressions,
      reach: def.treatment.impressions,
      clicks: def.treatment.clicks,
      visitors: def.treatment.visitors,
      leads: def.treatment.leads,
      qualifiedLeads: def.treatment.qualifiedLeads,
      customers: def.treatment.customers,
      conversions: def.treatment.conversions,
      revenue: D(def.treatment.revenue),
      spend: D(def.treatment.spend),
    };

    const comparison = compareControlAndTreatment({
      control: ctrlTotals,
      treatment: trtTotals,
      primaryMetric: def.primaryMetric,
      confidenceLevel: 95,
    });

    return {
      slug: def.slug,
      demoBusinessSlug: def.demoBusinessSlug,
      name: def.name,
      objective: def.objective,
      hypothesis: def.hypothesis,
      primaryMetric: def.primaryMetric,
      channel: def.channel,
      experimentType: def.experimentType,
      disclaimer: DEMO_EXPERIMENT_DISCLAIMER,
      dashboardJson: {
        disclaimer: DEMO_EXPERIMENT_DISCLAIMER,
        businessName: def.businessName,
        variants: [
          summarizeVariantMetrics(ctrlTotals, def.primaryMetric),
          summarizeVariantMetrics(trtTotals, def.primaryMetric),
        ],
        comparison,
      },
    };
  });
}
