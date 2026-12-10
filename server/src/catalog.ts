/** SYNTHETIC plan catalogue: fictional carriers and made-up base rates, shaped like real US individual-market plans. */
export type Line = 'medical' | 'medicare' | 'dental' | 'vision' | 'life';
export interface Plan {
  id: string; line: Line; carrier: string; name: string; metal?: 'Bronze' | 'Silver' | 'Gold' | 'Platinum'; network?: 'HMO' | 'EPO' | 'PPO';
  base: number; // medical: monthly premium at age 21; medicare: at 65; dental/vision: per adult (child = 60%); life: monthly per $1,000 at age 35
  deductible?: number; oopMax?: number; highlights: string[]; color: string;
}

const C = { juniper: 'Juniper Health', north: 'Northstar Mutual', bluebird: 'Bluebird Care', harbor: 'Harbor Life', smile: 'Smile Co-op Dental', clear: 'ClearView Vision' };

export const PLANS: Plan[] = [
  { id: 'jh-bronze', line: 'medical', carrier: C.juniper, name: 'Juniper Bronze 7500', metal: 'Bronze', network: 'HMO', base: 318, deductible: 7500, oopMax: 10150, highlights: ['3 free primary care visits', '$25 generic drugs after deductible'], color: '#E8C39E' },
  { id: 'jh-silver', line: 'medical', carrier: C.juniper, name: 'Juniper Silver 4000', metal: 'Silver', network: 'HMO', base: 402, deductible: 4000, oopMax: 9200, highlights: ['$35 primary care', '$15 generic drugs'], color: '#D6DAE3' },
  { id: 'jh-gold', line: 'medical', carrier: C.juniper, name: 'Juniper Gold 1500', metal: 'Gold', network: 'HMO', base: 478, deductible: 1500, oopMax: 7000, highlights: ['$20 primary care', '$50 specialists'], color: '#F9D65C' },
  { id: 'ns-bronze', line: 'medical', carrier: C.north, name: 'Northstar Bronze Saver', metal: 'Bronze', network: 'EPO', base: 335, deductible: 6800, oopMax: 10000, highlights: ['HSA-eligible', 'Telehealth $0'], color: '#E8C39E' },
  { id: 'ns-silver-epo', line: 'medical', carrier: C.north, name: 'Northstar Silver Core', metal: 'Silver', network: 'EPO', base: 389, deductible: 4500, oopMax: 9400, highlights: ['$40 primary care', 'Telehealth $0'], color: '#D6DAE3' },
  { id: 'ns-silver-ppo', line: 'medical', carrier: C.north, name: 'Northstar Silver Choice PPO', metal: 'Silver', network: 'PPO', base: 451, deductible: 3500, oopMax: 9000, highlights: ['See specialists without referral', 'Out-of-network coverage'], color: '#D6DAE3' },
  { id: 'ns-gold', line: 'medical', carrier: C.north, name: 'Northstar Gold PPO 1000', metal: 'Gold', network: 'PPO', base: 538, deductible: 1000, oopMax: 6500, highlights: ['$25 primary care', 'Out-of-network coverage'], color: '#F9D65C' },
  { id: 'bb-bronze', line: 'medical', carrier: C.bluebird, name: 'Bluebird Bronze Basic', metal: 'Bronze', network: 'HMO', base: 301, deductible: 8000, oopMax: 10150, highlights: ['Lowest premium', 'Preventive care $0'], color: '#E8C39E' },
  { id: 'bb-silver', line: 'medical', carrier: C.bluebird, name: 'Bluebird Silver Value', metal: 'Silver', network: 'HMO', base: 395, deductible: 5000, oopMax: 9600, highlights: ['$30 primary care', 'Kids dental included'], color: '#D6DAE3' },
  { id: 'bb-plat', line: 'medical', carrier: C.bluebird, name: 'Bluebird Platinum 0', metal: 'Platinum', network: 'HMO', base: 612, deductible: 0, oopMax: 4000, highlights: ['$0 deductible', '$10 primary care'], color: '#C9C0F7' },
  { id: 'jh-medsupp-g', line: 'medicare', carrier: C.juniper, name: 'Juniper Medicare Supplement G', base: 162, deductible: 283, highlights: ['Any doctor that takes Medicare', 'Covers Part A deductible'], color: '#BDEFD5' },
  { id: 'ns-medsupp-n', line: 'medicare', carrier: C.north, name: 'Northstar Medicare Supplement N', base: 121, deductible: 283, highlights: ['Up to $20 office copay', 'Lower premium than G'], color: '#BDEFD5' },
  { id: 'bb-ma', line: 'medicare', carrier: C.bluebird, name: 'Bluebird Advantage HMO', base: 0, deductible: 0, oopMax: 5900, highlights: ['$0 premium', 'Dental, vision and gym included'], color: '#BDEFD5' },
  { id: 'sm-dental', line: 'dental', carrier: C.smile, name: 'Smile Essentials', base: 32, deductible: 50, highlights: ['2 cleanings a year at 100%', '$1,500 annual max'], color: '#F7A8D8' },
  { id: 'sm-dental-plus', line: 'dental', carrier: C.smile, name: 'Smile Plus Ortho', base: 54, deductible: 50, highlights: ['Orthodontics for kids', '$2,500 annual max'], color: '#F7A8D8' },
  { id: 'cv-vision', line: 'vision', carrier: C.clear, name: 'ClearView Everyday', base: 11, highlights: ['$10 eye exam', '$150 frame allowance'], color: '#9CC3F7' },
  { id: 'hl-term20', line: 'life', carrier: C.harbor, name: 'Harbor 20-Year Term', base: 0.072, highlights: ['Level premium for 20 years', 'Convertible to permanent'], color: '#C9F25B' },
  { id: 'hl-term30', line: 'life', carrier: C.harbor, name: 'Harbor 30-Year Term', base: 0.105, highlights: ['Level premium for 30 years', 'Living-benefits rider'], color: '#C9F25B' },
];
export const planById = (id: string) => PLANS.find((p) => p.id === id);
