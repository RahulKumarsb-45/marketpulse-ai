export const INDUSTRY_OPTIONS = [
  'E-commerce',
  'Clothing and Fashion',
  'Education',
  'Coaching',
  'School / University',
  'Wedding and Events',
  'Local Retail',
  'SaaS',
  'Professional Services',
  'Other',
] as const;

export const CURRENCY_OPTIONS = [
  { code: 'USD', label: 'USD — US Dollar' },
  { code: 'INR', label: 'INR — Indian Rupee' },
  { code: 'EUR', label: 'EUR — Euro' },
  { code: 'GBP', label: 'GBP — British Pound' },
  { code: 'CAD', label: 'CAD — Canadian Dollar' },
  { code: 'AUD', label: 'AUD — Australian Dollar' },
  { code: 'SGD', label: 'SGD — Singapore Dollar' },
  { code: 'AED', label: 'AED — UAE Dirham' },
  { code: 'JPY', label: 'JPY — Japanese Yen' },
  { code: 'CHF', label: 'CHF — Swiss Franc' },
  { code: 'NZD', label: 'NZD — New Zealand Dollar' },
  { code: 'ZAR', label: 'ZAR — South African Rand' },
  { code: 'BRL', label: 'BRL — Brazilian Real' },
  { code: 'MXN', label: 'MXN — Mexican Peso' },
] as const;

export const TIMEZONE_OPTIONS = [
  'UTC',
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'America/Toronto',
  'Europe/London',
  'Europe/Berlin',
  'Europe/Paris',
  'Asia/Kolkata',
  'Asia/Dubai',
  'Asia/Singapore',
  'Asia/Tokyo',
  'Australia/Sydney',
] as const;

export const CAMPAIGN_OBJECTIVES = [
  'Brand Awareness',
  'Website Traffic',
  'Lead Generation',
  'Sales and Conversions',
  'Customer Acquisition',
  'App Downloads',
  'Engagement',
  'Retargeting',
] as const;

export const CAMPAIGN_CHANNELS = [
  'Instagram Ads',
  'Facebook Ads',
  'Google Search Ads',
  'Google Display Ads',
  'YouTube Ads',
  'Influencer Marketing',
  'SEO',
  'WhatsApp Marketing',
] as const;

export const CAMPAIGN_TYPES = [
  'Paid Advertising',
  'Organic Marketing',
  'Influencer Campaign',
  'Content Marketing',
  'Retargeting',
  'Local Marketing',
] as const;

export const EXPERIMENT_OBJECTIVES = [
  'Increase Click-Through Rate',
  'Increase Lead Conversion',
  'Increase Customer Conversion',
  'Reduce Cost Per Lead',
  'Reduce Customer Acquisition Cost',
  'Increase Revenue',
  'Improve ROAS',
  'Improve Marketing Contribution',
] as const;

export const EXPERIMENT_TYPES = [
  'Landing Page A/B Test',
  'Ad Creative Test',
  'Headline Test',
  'Call-to-Action Test',
  'Audience Test',
  'Pricing Test',
  'Offer Test',
  'Content Test',
  'Channel Strategy Test',
  'Custom Experiment',
] as const;

export const EXPERIMENT_PRIMARY_METRICS = [
  { value: 'CTR', label: 'CTR (Clicks / Impressions)' },
  { value: 'CLICK_TO_LEAD_RATE', label: 'Click-to-Lead Conversion Rate' },
  { value: 'LEAD_TO_CUSTOMER_RATE', label: 'Lead-to-Customer Conversion Rate' },
  { value: 'CUSTOMER_CONVERSION_RATE', label: 'Customer Conversion Rate (Customers / Visitors)' },
  { value: 'CONVERSION_RATE', label: 'Conversion Rate (Conversions / Visitors)' },
  { value: 'CPL', label: 'Cost Per Lead (CPL)' },
  { value: 'CAC', label: 'Customer Acquisition Cost (CAC)' },
  { value: 'REVENUE_PER_VISITOR', label: 'Revenue Per Visitor' },
  { value: 'ROAS', label: 'Return on Ad Spend (ROAS)' },
] as const;
