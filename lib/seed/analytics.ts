import type { SeedAnalytics } from './types';

// ANA
export const ANALYTICS: SeedAnalytics = {
  series: [38, 52, 44, 61, 58, 72, 66, 84, 78, 95, 88, 104],
  plats: [
    { pl: 'ig', v: 42 },
    { pl: 'tt', v: 26 },
    { pl: 'li', v: 18 },
    { pl: 'yt', v: 8 },
    { pl: 'fb', v: 4 },
    { pl: 'x', v: 2 },
  ],
  heat: [
    [1, 2, 3, 1],
    [2, 3, 2, 0],
    [1, 2, 3, 2],
    [2, 3, 3, 1],
    [3, 2, 2, 1],
    [2, 1, 1, 2],
    [1, 1, 2, 3],
  ],
  kpis: {
    all: { fol: '47.8k', folD: '+3.2%', er: '4.7%', erD: '+0.6pt', reach: '412k', reachD: '+12%', clicks: '9,340', clicksD: '+8%' },
    vento: { fol: '24.7k', folD: '+4.1%', er: '6.2%', erD: '+0.8pt', reach: '118k', reachD: '+16%', clicks: '2,140', clicksD: '+11%' },
    limited: { fol: '8.0k', folD: '+2.4%', er: '4.1%', erD: '+0.3pt', reach: '64k', reachD: '+9%', clicks: '1,890', clicksD: '+14%' },
    amvisa: { fol: '56.5k', folD: '+2.8%', er: '3.6%', erD: '+0.2pt', reach: '196k', reachD: '+10%', clicks: '4,720', clicksD: '+6%' },
    personal: { fol: '14.7k', folD: '+5.6%', er: '5.8%', erD: '+1.1pt', reach: '96k', reachD: '+21%', clicks: '590', clicksD: '+18%' },
  },
};
