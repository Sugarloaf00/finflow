import finflowLoginLogoWebp from '../assets/images/finflow_login_logo.webp';
import mountainHorizonWebp from '../assets/images/finflow_sa_mountain_horizon.webp';
import finflowBrandLogoPng from '../assets/images/finflow_brand_logo.png';
import headerGarlandPng from '../assets/images/header_botanical_garland.png';
import donutWreathPng from '../assets/images/donut_penguin_wreath.png';
import proteaSprigPng from '../assets/images/protea_corner_sprig.png';
import penguinProteaPng from '../assets/images/penguin_protea_vignette.png';
import sunbirdBranchPng from '../assets/images/sunbird_branch_vignette.png';
import bouldersPenguinsPng from '../assets/images/boulders_beach_penguins.png';
import categorySugarbirdBasketWebp from '../assets/images/category_sugarbird_basket.webp';
import goalsPenguinsSignpostWebp from '../assets/images/goals_penguins_signpost.webp';
import proteaEtchingLightWebp from '../assets/images/etched/protea_etching_light.webp';
import proteaEtchingDarkWebp from '../assets/images/etched/protea_etching_dark.webp';
import tabOverviewWebp from '../assets/images/etched/tab_overview.webp';
import tabAccountsWebp from '../assets/images/etched/tab_accounts.webp';
import tabTransactionsWebp from '../assets/images/etched/tab_transactions.webp';
import tabBudgetsWebp from '../assets/images/etched/tab_budgets.webp';
import tabAdviceWebp from '../assets/images/etched/tab_advice.webp';
import tabSecurityWebp from '../assets/images/etched/tab_security.webp';

const CRITICAL_IMAGES = [finflowLoginLogoWebp, mountainHorizonWebp];

const DASHBOARD_IMAGES = [
  finflowBrandLogoPng,
  headerGarlandPng,
  donutWreathPng,
  proteaSprigPng,
  penguinProteaPng,
  sunbirdBranchPng,
  bouldersPenguinsPng,
  categorySugarbirdBasketWebp,
  goalsPenguinsSignpostWebp,
  proteaEtchingLightWebp,
  proteaEtchingDarkWebp,
  tabOverviewWebp,
  tabAccountsWebp,
  tabTransactionsWebp,
  tabBudgetsWebp,
  tabAdviceWebp,
  tabSecurityWebp,
];

let preloaded = false;

function decodeImage(src: string): void {
  const img = new Image();
  img.decoding = 'async';
  img.src = src;
  if (typeof img.decode === 'function') {
    void img.decode().catch(() => {});
  }
}

/**
 * Warms browser memory & GPU image decode cache for every illustration so switching tabs
 * or opening the dashboard renders all artwork instantaneously with zero pop-in.
 */
export function preloadAllAppImages(): void {
  if (preloaded || typeof window === 'undefined') return;
  preloaded = true;

  for (const src of CRITICAL_IMAGES) {
    decodeImage(src);
  }

  const warmRest = () => {
    for (const src of DASHBOARD_IMAGES) {
      decodeImage(src);
    }
  };

  const idleWin = window as Window & { requestIdleCallback?: (cb: () => void) => void };
  if (typeof idleWin.requestIdleCallback === 'function') {
    idleWin.requestIdleCallback(warmRest);
  } else {
    globalThis.setTimeout(warmRest, 80);
  }
}
