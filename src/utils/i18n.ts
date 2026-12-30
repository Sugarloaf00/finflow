import { useCallback, useEffect, useState } from 'react';
import type { AccountKind, ExpenseCategory } from '../types/finance';
import {
  ACCOUNT_KIND_TRANSLATIONS,
  CATEGORY_TRANSLATIONS,
  LOCALE_TAG_BY_LANG,
  MONTH_SHORT_BY_LANG,
  PHRASE_CATALOG,
} from './i18nPhrases';

export type AppLanguageCode = 'en' | 'af' | 'zu' | 'xh' | 'st' | 'tn' | 'pt' | 'fr';

export interface LanguageOption {
  code: AppLanguageCode;
  codeLabel: string;
  regionLabel: string;
  nativeName: string;
  englishName: string;
  flag: 'ZA' | 'PT' | 'FR';
}

export const LANGUAGE_OPTIONS: readonly LanguageOption[] = [
  {
    code: 'en',
    codeLabel: 'EN',
    regionLabel: 'ZA',
    nativeName: 'English',
    englishName: 'English (SA)',
    flag: 'ZA',
  },
  {
    code: 'af',
    codeLabel: 'AF',
    regionLabel: 'ZA',
    nativeName: 'Afrikaans',
    englishName: 'Afrikaans',
    flag: 'ZA',
  },
  {
    code: 'zu',
    codeLabel: 'ZU',
    regionLabel: 'ZA',
    nativeName: 'isiZulu',
    englishName: 'Zulu',
    flag: 'ZA',
  },
  {
    code: 'xh',
    codeLabel: 'XH',
    regionLabel: 'ZA',
    nativeName: 'isiXhosa',
    englishName: 'Xhosa',
    flag: 'ZA',
  },
  {
    code: 'st',
    codeLabel: 'ST',
    regionLabel: 'ZA',
    nativeName: 'Sesotho',
    englishName: 'Southern Sotho',
    flag: 'ZA',
  },
  {
    code: 'tn',
    codeLabel: 'TN',
    regionLabel: 'ZA',
    nativeName: 'Setswana',
    englishName: 'Tswana',
    flag: 'ZA',
  },
  {
    code: 'pt',
    codeLabel: 'PT',
    regionLabel: 'PT',
    nativeName: 'Português',
    englishName: 'Portuguese',
    flag: 'PT',
  },
  {
    code: 'fr',
    codeLabel: 'FR',
    regionLabel: 'FR',
    nativeName: 'Français',
    englishName: 'French',
    flag: 'FR',
  },
] as const;

export interface UiTranslations {
  greeting: string;
  helpAndSupport: string;
  languageMenuLabel: string;
  supportTitle: string;
  supportSubtitle: string;
  whatsappSupport: string;
  callSupport: string;
  emailSupport: string;
  welcomeBack: string;
  signIn: string;
  signingIn: string;
  signUp: string;
  notYou: string;
  fullName: string;
  emailAddress: string;
  password: string;
  passwordRuleHint: string;
  setup2faNow: string;
  setup2faDesc: string;
  createAccount: string;
  creatingAccount: string;
  checkingCredentials: string;
  continueTo2fa: string;
  tryLiveDemo: string;
  termsAndConditions: string;
  navHome: string;
  navHomeSub: string;
  navBanks: string;
  navBanksSub: string;
  navSpending: string;
  navSpendingSub: string;
  navBudgets: string;
  navBudgetsSub: string;
  navSettings: string;
  navSettingsSub: string;
  signOut: string;
  addEntry: string;
  addShort: string;
  exportData: string;
  exportShort: string;
  titleHome: string;
  subHome: string;
  titleBanks: string;
  subBanks: string;
  titleSpending: string;
  subSpending: string;
  titleBudgets: string;
  subBudgets: string;
  titleSettings: string;
  subSettings: string;
  moneySnapshot: string;
  kpiTotalBalance: string;
  kpiTotalBalanceDebtSub: string;
  kpiTotalBalanceSub: string;
  kpiMoneyIn: string;
  kpiMoneyInSub: string;
  kpiMoneyOut: string;
  kpiMoneyOutSub: string;
  kpiLeftOver: string;
  kpiOverBy: string;
  kpiTaxFreeLeft: string;
  recentActivity: string;
  recentActivitySub: string;
  seeAll: string;
  noActivityYet: string;
  tapToRecordFirst: string;
  addFirstEntry: string;
  atAGlance: string;
  dailyAverage: string;
  biggestSpend: string;
  subscriptionsAndFees: string;
  safetyBuffer: string;
  howItWorks: string;
  pricing: string;
  startYourAccount: string;
}

export const TRANSLATIONS: Record<AppLanguageCode, UiTranslations> = {
  en: {
    greeting: 'Sawubona',
    helpAndSupport: 'Help & Support',
    languageMenuLabel: 'Select language',
    supportTitle: 'Help & Support',
    supportSubtitle: 'Direct help from Heinrich for statement imports, billing, or account access.',
    whatsappSupport: 'WhatsApp 081 534 9663',
    callSupport: 'Call 081 534 9663',
    emailSupport: 'Email support',
    welcomeBack: 'Welcome back',
    signIn: 'Sign In',
    signingIn: 'Signing In…',
    signUp: 'Sign Up',
    notYou: 'Not you?',
    fullName: 'Full name',
    emailAddress: 'Email address',
    password: 'Password',
    passwordRuleHint: 'At least 10 characters with 1 uppercase letter and 1 number.',
    setup2faNow: 'Set up 2-Factor Auth (2FA) now',
    setup2faDesc: 'Scan a QR code with Google Authenticator, Authy, or Apple Passwords.',
    createAccount: 'Create Account',
    creatingAccount: 'Creating Account…',
    checkingCredentials: 'Checking Credentials…',
    continueTo2fa: 'Continue to 2FA Setup',
    tryLiveDemo: 'Try Live Demo',
    termsAndConditions: 'Terms & Conditions',
    navHome: 'Home',
    navHomeSub: 'Money overview',
    navBanks: 'My Banks',
    navBanksSub: 'Accounts & cards',
    navSpending: 'Spending',
    navSpendingSub: 'Money in & out',
    navBudgets: 'Budgets & Goals',
    navBudgetsSub: 'Limits & savings',
    navSettings: 'Settings',
    navSettingsSub: 'Export & reset',
    signOut: 'Sign Out',
    addEntry: 'Add Entry',
    addShort: 'Add',
    exportData: 'Export Data',
    exportShort: 'Export',
    titleHome: 'Home',
    subHome: 'Your money at a glance',
    titleBanks: 'My Banks',
    subBanks: 'Keep all your bank accounts in one place',
    titleSpending: 'Money In & Out',
    subSpending: 'Every payment in and out',
    titleBudgets: 'Budgets & Savings Goals',
    subBudgets: 'Set monthly limits and grow your savings',
    titleSettings: 'Settings & Backup',
    subSettings: 'Export your data, currency, or start fresh',
    moneySnapshot: 'Your Money Snapshot',
    kpiTotalBalance: 'Total Balance',
    kpiTotalBalanceDebtSub: 'What you have minus debt',
    kpiTotalBalanceSub: 'All your accounts combined',
    kpiMoneyIn: 'Money In (Month)',
    kpiMoneyInSub: 'Salary & cash that came in',
    kpiMoneyOut: 'Money Out (Month)',
    kpiMoneyOutSub: 'Everything you spent so far',
    kpiLeftOver: 'Left over',
    kpiOverBy: 'Over by',
    kpiTaxFreeLeft: 'Tax-Free Left',
    recentActivity: 'Recent Activity',
    recentActivitySub: 'Your latest money coming in and going out.',
    seeAll: 'See All',
    noActivityYet: 'No spending or income added yet',
    tapToRecordFirst: 'Tap the button below to record your first entry.',
    addFirstEntry: 'Add First Entry',
    atAGlance: 'At a glance',
    dailyAverage: 'Daily average',
    biggestSpend: 'Biggest spend',
    subscriptionsAndFees: 'Subscriptions & fees',
    safetyBuffer: 'Safety buffer',
    howItWorks: 'How it works',
    pricing: 'Pricing',
    startYourAccount: 'Start your account',
  },
  af: {
    greeting: 'Goeiedag',
    helpAndSupport: 'Hulp & Ondersteuning',
    languageMenuLabel: 'Kies taal',
    supportTitle: 'Hulp & Ondersteuning',
    supportSubtitle: 'Direkte hulp van Heinrich vir bankstate, betaling of toegang.',
    whatsappSupport: 'WhatsApp 081 534 9663',
    callSupport: 'Skakel 081 534 9663',
    emailSupport: 'E-pos ondersteuning',
    welcomeBack: 'Welkom terug',
    signIn: 'Teken In',
    signingIn: 'Teken tans in…',
    signUp: 'Registreer',
    notYou: 'Nie jy nie?',
    fullName: 'Volle naam',
    emailAddress: 'E-posadres',
    password: 'Wagwoord',
    passwordRuleHint: 'Ten minste 10 karakters met 1 hoofletter en 1 syfer.',
    setup2faNow: 'Stel 2-Faktor-verifikasie (2FA) nou op',
    setup2faDesc: 'Skandeer ’n QR-kode met Google Authenticator, Authy of Apple Passwords.',
    createAccount: 'Skep Rekening',
    creatingAccount: 'Skep tans rekening…',
    checkingCredentials: 'Kontroleer besonderhede…',
    continueTo2fa: 'Gaan voort na 2FA',
    tryLiveDemo: 'Probeer Demo',
    termsAndConditions: 'Terme & Voorwaardes',
    navHome: 'Tuis',
    navHomeSub: 'Geldoorsig',
    navBanks: 'My Banke',
    navBanksSub: 'Rekeninge & kaarte',
    navSpending: 'Besteding',
    navSpendingSub: 'Geld in & uit',
    navBudgets: 'Begrotings & Doelwitte',
    navBudgetsSub: 'Limiete & spaar',
    navSettings: 'Instellings',
    navSettingsSub: 'Uitvoer & terugstel',
    signOut: 'Teken Uit',
    addEntry: 'Voeg Inskrywing By',
    addShort: 'Voeg By',
    exportData: 'Voer Data Uit',
    exportShort: 'Uitvoer',
    titleHome: 'Tuis',
    subHome: 'Jou geld in ’n oogopslag',
    titleBanks: 'My Banke',
    subBanks: 'Al jou bankrekeninge op een plek',
    titleSpending: 'Geld In & Uit',
    subSpending: 'Elke betaling in en uit',
    titleBudgets: 'Begrotings & Spaardoelwitte',
    subBudgets: 'Stel maandelikse limiete en groei jou spaargeld',
    titleSettings: 'Instellings & Rugsteun',
    subSettings: 'Voer jou data uit, kies geldeenheid of begin oor',
    moneySnapshot: 'Jou Geldoorsig',
    kpiTotalBalance: 'Totale Balans',
    kpiTotalBalanceDebtSub: 'Wat jy het minus skuld',
    kpiTotalBalanceSub: 'Al jou rekeninge saam',
    kpiMoneyIn: 'Geld In (Maand)',
    kpiMoneyInSub: 'Salaris & inkomste ontvang',
    kpiMoneyOut: 'Geld Uit (Maand)',
    kpiMoneyOutSub: 'Alles wat jy tot dusver bestee het',
    kpiLeftOver: 'Oor',
    kpiOverBy: 'Oorskry met',
    kpiTaxFreeLeft: 'Belastingvry Oor',
    recentActivity: 'Onlangse Aktiwiteit',
    recentActivitySub: 'Jou jongste geld in en uit.',
    seeAll: 'Sien Alles',
    noActivityYet: 'Nog geen inkomste of uitgawes bygevoeg nie',
    tapToRecordFirst: 'Tik op die knoppie hieronder vir jou eerste inskrywing.',
    addFirstEntry: 'Eerste Inskrywing',
    atAGlance: 'In ’n oogopslag',
    dailyAverage: 'Daaglikse gemiddeld',
    biggestSpend: 'Grootste uitgawe',
    subscriptionsAndFees: 'Subskripsies & fooie',
    safetyBuffer: 'Veiligheidsbuffer',
    howItWorks: 'Hoe dit werk',
    pricing: 'Pryse',
    startYourAccount: 'Begin jou rekening',
  },
  zu: {
    greeting: 'Sawubona',
    helpAndSupport: 'Usizo & Ukusekelwa',
    languageMenuLabel: 'Khetha ulimi',
    supportTitle: 'Usizo & Ukusekelwa',
    supportSubtitle: 'Thola usizo ku-Heinrich ngezitatimende, izinkokhelo noma i-akhawunti.',
    whatsappSupport: 'WhatsApp 081 534 9663',
    callSupport: 'Shayela 081 534 9663',
    emailSupport: 'Thumela i-imeyili',
    welcomeBack: 'Siyakwamukela futhi',
    signIn: 'Ngena',
    signingIn: 'Iyangena…',
    signUp: 'Bhalisa',
    notYou: 'Akusiwena?',
    fullName: 'Igama eligcwele',
    emailAddress: 'Ikheli le-imeyili',
    password: 'Iphasiwedi',
    passwordRuleHint: 'Okungenani izinhlamvu eziyi-10, usonhlamvukazi oyi-1 nenombolo eyi-1.',
    setup2faNow: 'Setha ukuqinisekiswa kwe-2FA manje',
    setup2faDesc: 'Skena ikhodi ye-QR nge-Google Authenticator noma i-Authy.',
    createAccount: 'Vula I-akhawunti',
    creatingAccount: 'Ivula i-akhawunti…',
    checkingCredentials: 'Iqinisekisa imininingwane…',
    continueTo2fa: 'Qhubekela ku-2FA',
    tryLiveDemo: 'Zama I-Demo',
    termsAndConditions: 'Imigomo Nemibandela',
    navHome: 'Ikhaya',
    navHomeSub: 'Isifinyezo semali',
    navBanks: 'Amabhange Ami',
    navBanksSub: 'Ama-akhawunti namakhadi',
    navSpending: 'Ukusetshenziswa',
    navSpendingSub: 'Imali engenayo nephumayo',
    navBudgets: 'Izabelomali Nemigomo',
    navBudgetsSub: 'Imikhawulo nokonga',
    navSettings: 'Izilungiselelo',
    navSettingsSub: 'Khipha idatha',
    signOut: 'Phuma',
    addEntry: 'Faka Okusha',
    addShort: 'Faka',
    exportData: 'Khipha Idatha',
    exportShort: 'Khipha',
    titleHome: 'Ikhaya',
    subHome: 'Imali yakho shazi',
    titleBanks: 'Amabhange Ami',
    subBanks: 'Gcina wonke ama-akhawunti akho endaweni eyodwa',
    titleSpending: 'Imali Engenayo Nephumayo',
    subSpending: 'Konke ukukhokha okungenayo nokuphumayo',
    titleBudgets: 'Izabelomali Nokonga',
    subBudgets: 'Beka imikhawulo yenyanga ukhulise ukonga kwakho',
    titleSettings: 'Izilungiselelo',
    subSettings: 'Khipha idatha yakho noma ushintshe imali',
    moneySnapshot: 'Isifinyezo Semali Yakho',
    kpiTotalBalance: 'Ibhalansi Ephelele',
    kpiTotalBalanceDebtSub: 'Onakho kukhishwe izikweletu',
    kpiTotalBalanceSub: 'Wonke ama-akhawunti akho ehlangene',
    kpiMoneyIn: 'Imali Engenayo',
    kpiMoneyInSub: 'Umholo nemali engenile',
    kpiMoneyOut: 'Imali Ephumayo',
    kpiMoneyOutSub: 'Konke osukusebenzisile',
    kpiLeftOver: 'Okusele',
    kpiOverBy: 'Weqe ngo',
    kpiTaxFreeLeft: 'Okungenantela Okusele',
    recentActivity: 'Okwakamuva',
    recentActivitySub: 'Imali yakamuva engenayo nephumayo.',
    seeAll: 'Buka Konke',
    noActivityYet: 'Ayikho imali efakiwe okwamanje',
    tapToRecordFirst: 'Cindezela inkinobho ngezansi ukufaka okokuqala.',
    addFirstEntry: 'Faka Okokuqala',
    atAGlance: 'Ngokuphazima kweso',
    dailyAverage: 'Isilinganiso sosuku',
    biggestSpend: 'Okudle imali eningi',
    subscriptionsAndFees: 'Izikhokhelo nezindleko',
    safetyBuffer: 'Isivikelo semali',
    howItWorks: 'Indlela okusebenza ngayo',
    pricing: 'Amanani',
    startYourAccount: 'Vula i-akhawunti yakho',
  },
  xh: {
    greeting: 'Molo',
    helpAndSupport: 'Uncedo & Inkxaso',
    languageMenuLabel: 'Khetha ulwimi',
    supportTitle: 'Uncedo & Inkxaso',
    supportSubtitle: 'Uncedo oluthe ngqo ku-Heinrich ngeziteyitimenti okanye i-akhawunti.',
    whatsappSupport: 'WhatsApp 081 534 9663',
    callSupport: 'Fowunela 081 534 9663',
    emailSupport: 'Thumela i-imeyile',
    welcomeBack: 'Wamkelekile kwakhona',
    signIn: 'Ngena',
    signingIn: 'Iyangena…',
    signUp: 'Bhalisa',
    notYou: 'Asinguwe?',
    fullName: 'Igama elipheleleyo',
    emailAddress: 'Idilesi ye-imeyile',
    password: 'Ipasiwedi',
    passwordRuleHint: 'Ubuncinane oonobumba abali-10, unobumba omkhulu abe-1 nenani libe-1.',
    setup2faNow: 'Cwangcisa ukhuseleko lwe-2FA ngoku',
    setup2faDesc: 'Skena ikhowudi ye-QR nge-Google Authenticator okanye i-Authy.',
    createAccount: 'Vula I-akhawunti',
    creatingAccount: 'Ivula i-akhawunti…',
    checkingCredentials: 'Iqinisekisa iinkcukacha…',
    continueTo2fa: 'Qhuba uye ku-2FA',
    tryLiveDemo: 'Zama I-Demo',
    termsAndConditions: 'Imigaqo Nemimiselo',
    navHome: 'Ekhaya',
    navHomeSub: 'Isishwankathelo semali',
    navBanks: 'Iibhanki Zam',
    navBanksSub: 'Ii-akhawunti namakhadi',
    navSpending: 'Inkcitho',
    navSpendingSub: 'Imali engenayo nephumayo',
    navBudgets: 'Uhlahlo-lwabiwo & Iinjongo',
    navBudgetsSub: 'Imida nolondolozo',
    navSettings: 'Iisetingi',
    navSettingsSub: 'Khupha idatha',
    signOut: 'Phuma',
    addEntry: 'Faka Intshukumo',
    addShort: 'Faka',
    exportData: 'Khupha Idatha',
    exportShort: 'Khupha',
    titleHome: 'Ekhaya',
    subHome: 'Imali yakho ngokukhawuleza',
    titleBanks: 'Iibhanki Zam',
    subBanks: 'Gcina zonke ii-akhawunti zakho ndawonye',
    titleSpending: 'Imali Engenayo Nephumayo',
    subSpending: 'Yonke intlawulo engenayo nephumayo',
    titleBudgets: 'Uhlahlo-lwabiwo Nolondolozo',
    subBudgets: 'Beka imida yenyanga ukhulise ulondolozo',
    titleSettings: 'Iisetingi & Ugcino',
    subSettings: 'Khupha idatha yakho okanye utshintshe imali',
    moneySnapshot: 'Isishwankathelo Semali Yakho',
    kpiTotalBalance: 'Ibhalansi Iyonke',
    kpiTotalBalanceDebtSub: 'Onako kukhutshwe amatyala',
    kpiTotalBalanceSub: 'Zonke ii-akhawunti zakho zidityanisiwe',
    kpiMoneyIn: 'Imali Engenayo',
    kpiMoneyInSub: 'Umvuzo nemali engenileyo',
    kpiMoneyOut: 'Imali Ephumayo',
    kpiMoneyOutSub: 'Konke okusebenzisileyo ukuza kuthi ga ngoku',
    kpiLeftOver: 'Eseleyo',
    kpiOverBy: 'Ugqithe nge',
    kpiTaxFreeLeft: 'Engenantela Eseleyo',
    recentActivity: 'Intshukumo Yakutsha',
    recentActivitySub: 'Imali yakutsha engenayo nephumayo.',
    seeAll: 'Jonga Konke',
    noActivityYet: 'Akukho nkcitho okanye mvuzo ufakiweyo okwangoku',
    tapToRecordFirst: 'Cofa iqhosha elingezantsi ukufaka intshukumo yokuqala.',
    addFirstEntry: 'Faka Eyokuqala',
    atAGlance: 'Ngokufutshane',
    dailyAverage: 'Umndilili wemihla',
    biggestSpend: 'Inkcitho enkulu',
    subscriptionsAndFees: 'Imirhumo neendleko',
    safetyBuffer: 'Isikhuseli semali',
    howItWorks: 'Isebenza njani',
    pricing: 'Amaxabiso',
    startYourAccount: 'Vula i-akhawunti yakho',
  },
  st: {
    greeting: 'Dumela',
    helpAndSupport: 'Thuso & Tshehetso',
    languageMenuLabel: 'Kgetha puo',
    supportTitle: 'Thuso & Tshehetso',
    supportSubtitle: 'Thuso e otlolohileng ho tswa ho Heinrich bakeng sa ditatemente le akhaonto.',
    whatsappSupport: 'WhatsApp 081 534 9663',
    callSupport: 'Letsa 081 534 9663',
    emailSupport: 'Romela imeile',
    welcomeBack: 'Re a o amohela hape',
    signIn: 'Kena',
    signingIn: 'E a kena…',
    signUp: 'Ingodise',
    notYou: 'Ha se wena?',
    fullName: 'Lebitso kaofela',
    emailAddress: 'Aterese ya imeile',
    password: 'Phasewete',
    passwordRuleHint: 'Bonyane ditlhaku tse 10, tlhaku e kgolo e 1 le nomoro e 1.',
    setup2faNow: 'Seta tshireletso ya 2FA hona jwale',
    setup2faDesc: 'Sekena khoutu ya QR ka Google Authenticator kapa Authy.',
    createAccount: 'Bula Akhaonto',
    creatingAccount: 'E bula akhaonto…',
    checkingCredentials: 'E hlahloba dintlha…',
    continueTo2fa: 'Tswela pele ho 2FA',
    tryLiveDemo: 'Leka Demo',
    termsAndConditions: 'Melawana le Maemo',
    navHome: 'Lapeng',
    navHomeSub: 'Kakaretso ya tjhelete',
    navBanks: 'Dibanka Tsa Ka',
    navBanksSub: 'Diakhaonto le dikarete',
    navSpending: 'Tshebediso',
    navSpendingSub: 'Tjhelete e kenang le e tswang',
    navBudgets: 'Ditekanyetso & Dipakane',
    navBudgetsSub: 'Meedi le poloko',
    navSettings: 'Diseting',
    navSettingsSub: 'Ntsha data',
    signOut: 'Tswa',
    addEntry: 'Kenya',
    addShort: 'Kenya',
    exportData: 'Ntsha Data',
    exportShort: 'Ntsha',
    titleHome: 'Lapeng',
    subHome: 'Tjhelete ya hao hang-hang',
    titleBanks: 'Dibanka Tsa Ka',
    subBanks: 'Boloka diakhaonto tsohle sebakeng se le seng',
    titleSpending: 'Tjhelete e Kenang le e Tswang',
    subSpending: 'Tefo e nngwe le e nngwe',
    titleBudgets: 'Ditekanyetso le Poloko',
    subBudgets: 'Beha meedi ya kgwedi mme o hodise poloko',
    titleSettings: 'Diseting & Poloko',
    subSettings: 'Ntsha data ya hao kapa fetola tjhelete',
    moneySnapshot: 'Kakaretso ya Tjhelete ya Hao',
    kpiTotalBalance: 'Paloyohle ya Balanse',
    kpiTotalBalanceDebtSub: 'Seo o nang le sona ho tloswa melato',
    kpiTotalBalanceSub: 'Diakhaonto tsohle tsa hao hammoho',
    kpiMoneyIn: 'Tjhelete e Kenang',
    kpiMoneyInSub: 'Moputso le tjhelete e keneng',
    kpiMoneyOut: 'Tjhelete e Tswang',
    kpiMoneyOutSub: 'Tsohle tseo o di sebedisitseng',
    kpiLeftOver: 'E setseng',
    kpiOverBy: 'E fetile ka',
    kpiTaxFreeLeft: 'E sa Lefellweng Lekgetho',
    recentActivity: 'Tsa Morao-rao',
    recentActivitySub: 'Tjhelete ya morao-rao e kenang le e tswang.',
    seeAll: 'Bona Tsohle',
    noActivityYet: 'Ha ho tjhelete e kentsweng ho fihlela jwale',
    tapToRecordFirst: 'Tobetsa konopo e ka tlase ho kenya ya pele.',
    addFirstEntry: 'Kenya ya Pele',
    atAGlance: 'Ka bokgutshwane',
    dailyAverage: 'Karolelano ya letsatsi',
    biggestSpend: 'Tshebediso e kgolo',
    subscriptionsAndFees: 'Dipeeletso le ditefiso',
    safetyBuffer: 'Tshireletso ya tjhelete',
    howItWorks: 'Kamoo e sebetsang',
    pricing: 'Ditheko',
    startYourAccount: 'Bula akhaonto ya hao',
  },
  tn: {
    greeting: 'Dumela',
    helpAndSupport: 'Thuso & Tshegetso',
    languageMenuLabel: 'Tlhopha puo',
    supportTitle: 'Thuso & Tshegetso',
    supportSubtitle: 'Thuso go tswa go Heinrich ka ditatamente le akhaonto.',
    whatsappSupport: 'WhatsApp 081 534 9663',
    callSupport: 'Leletsa 081 534 9663',
    emailSupport: 'Romela imeile',
    welcomeBack: 'O amogetswe gape',
    signIn: 'Tsena',
    signingIn: 'E a tsena…',
    signUp: 'Ikwadise',
    notYou: 'Ga se wena?',
    fullName: 'Leina lotlhe',
    emailAddress: 'Aterese ya imeile',
    password: 'Khunololamoraba',
    passwordRuleHint: 'Bonnye ditlhaka di le 10, tlhaka e kgolo e le 1 le palo e le 1.',
    setup2faNow: 'Tlhoma tshireletso ya 2FA jaanong',
    setup2faDesc: 'Sekena khoutu ya QR ka Google Authenticator kgotsa Authy.',
    createAccount: 'Bula Akhaonto',
    creatingAccount: 'E bula akhaonto…',
    checkingCredentials: 'E tlhola dintlha…',
    continueTo2fa: 'Tswelela go 2FA',
    tryLiveDemo: 'Leka Demo',
    termsAndConditions: 'Melawana le Maemo',
    navHome: 'Gae',
    navHomeSub: 'Tshoboko ya madi',
    navBanks: 'Dibanka Tsa Me',
    navBanksSub: 'Diakhaonto le dikarata',
    navSpending: 'Tiriso ya Madi',
    navSpendingSub: 'Madi a a tsenang le a a tswang',
    navBudgets: 'Ditekanyetso & Maikaelelo',
    navBudgetsSub: 'Melelwane le poloko',
    navSettings: 'Dithulaganyo',
    navSettingsSub: 'Ntsha data',
    signOut: 'Tswa',
    addEntry: 'Tsenya',
    addShort: 'Tsenya',
    exportData: 'Ntsha Data',
    exportShort: 'Ntsha',
    titleHome: 'Gae',
    subHome: 'Madi a gago ka bonako',
    titleBanks: 'Dibanka Tsa Me',
    subBanks: 'Boloka diakhaonto tsotlhe mo lefelong le le lengwe',
    titleSpending: 'Madi a a Tsenang le a a Tswang',
    subSpending: 'Tuelo nngwe le nngwe',
    titleBudgets: 'Ditekanyetso le Poloko',
    subBudgets: 'Baya melelwane ya kgwedi o godise poloko',
    titleSettings: 'Dithulaganyo',
    subSettings: 'Ntsha data ya gago kgotsa fetola madi',
    moneySnapshot: 'Tshoboko ya Madi a Gago',
    kpiTotalBalance: 'Palogotlhe ya Balanse',
    kpiTotalBalanceDebtSub: 'Se o nang le sone go ntshiwa dikoloto',
    kpiTotalBalanceSub: 'Diakhaonto tsotlhe di kopantswe',
    kpiMoneyIn: 'Madi a a Tsenang',
    kpiMoneyInSub: 'Mogolo le madi a a tseneng',
    kpiMoneyOut: 'Madi a a Tswang',
    kpiMoneyOutSub: 'Tsotlhe tse o di dirisitseng',
    kpiLeftOver: 'A a setseng',
    kpiOverBy: 'A fetile ka',
    kpiTaxFreeLeft: 'Kwa Ntle ga Lekgetho',
    recentActivity: 'Tsa Bosheng',
    recentActivitySub: 'Madi a bosheng a a tsenang le a a tswang.',
    seeAll: 'Bona Tsotlhe',
    noActivityYet: 'Ga go madi a a tsenngwang go fitlha jaanong',
    tapToRecordFirst: 'Tobetsa konopo e e fa tlase go kwala ya ntlha.',
    addFirstEntry: 'Tsenya ya Ntlha',
    atAGlance: 'Ka bokhutshwane',
    dailyAverage: 'Palogare ya letsatsi',
    biggestSpend: 'Tiriso e kgolo',
    subscriptionsAndFees: 'Dipeeletso le dituelo',
    safetyBuffer: 'Tshireletso ya madi',
    howItWorks: 'Ka fa e dirang ka teng',
    pricing: 'Ditlhwatlhwa',
    startYourAccount: 'Bula akhaonto ya gago',
  },
  pt: {
    greeting: 'Olá',
    helpAndSupport: 'Ajuda e Suporte',
    languageMenuLabel: 'Selecionar idioma',
    supportTitle: 'Ajuda e Suporte',
    supportSubtitle: 'Apoio direto do Heinrich para extratos CSV, faturação ou acesso.',
    whatsappSupport: 'WhatsApp 081 534 9663',
    callSupport: 'Ligar 081 534 9663',
    emailSupport: 'Suporte por e-mail',
    welcomeBack: 'Bem-vindo de volta',
    signIn: 'Entrar',
    signingIn: 'A entrar…',
    signUp: 'Criar conta',
    notYou: 'Não é você?',
    fullName: 'Nome completo',
    emailAddress: 'Endereço de e-mail',
    password: 'Palavra-passe',
    passwordRuleHint: 'Pelo menos 10 caracteres com 1 letra maiúscula e 1 número.',
    setup2faNow: 'Configurar autenticação 2FA agora',
    setup2faDesc: 'Leia o código QR com Google Authenticator, Authy ou Apple Passwords.',
    createAccount: 'Criar Conta',
    creatingAccount: 'A criar conta…',
    checkingCredentials: 'A verificar credenciais…',
    continueTo2fa: 'Continuar para 2FA',
    tryLiveDemo: 'Experimentar Demo',
    termsAndConditions: 'Termos e Condições',
    navHome: 'Início',
    navHomeSub: 'Resumo financeiro',
    navBanks: 'Meus Bancos',
    navBanksSub: 'Contas e cartões',
    navSpending: 'Movimentos',
    navSpendingSub: 'Entradas e saídas',
    navBudgets: 'Orçamentos e Metas',
    navBudgetsSub: 'Limites e poupança',
    navSettings: 'Definições',
    navSettingsSub: 'Exportar e repor',
    signOut: 'Sair',
    addEntry: 'Novo Registo',
    addShort: 'Adicionar',
    exportData: 'Exportar Dados',
    exportShort: 'Exportar',
    titleHome: 'Início',
    subHome: 'O seu dinheiro num relance',
    titleBanks: 'Meus Bancos',
    subBanks: 'Todas as suas contas bancárias num só lugar',
    titleSpending: 'Entradas e Saídas',
    subSpending: 'Todos os pagamentos recebidos e efetuados',
    titleBudgets: 'Orçamentos e Poupanças',
    subBudgets: 'Defina limites mensais e faça crescer a poupança',
    titleSettings: 'Definições e Cópia',
    subSettings: 'Exporte os seus dados ou altere a moeda',
    moneySnapshot: 'Resumo do Seu Dinheiro',
    kpiTotalBalance: 'Saldo Total',
    kpiTotalBalanceDebtSub: 'O que tem menos dívidas',
    kpiTotalBalanceSub: 'Todas as suas contas combinadas',
    kpiMoneyIn: 'Entradas (Mês)',
    kpiMoneyInSub: 'Salário e valores recebidos',
    kpiMoneyOut: 'Saídas (Mês)',
    kpiMoneyOutSub: 'Tudo o que gastou até agora',
    kpiLeftOver: 'Sobrou',
    kpiOverBy: 'Acima em',
    kpiTaxFreeLeft: 'Isento Restante',
    recentActivity: 'Atividade Recente',
    recentActivitySub: 'As suas últimas entradas e saídas.',
    seeAll: 'Ver Tudo',
    noActivityYet: 'Ainda sem despesas ou receitas registadas',
    tapToRecordFirst: 'Toque no botão abaixo para adicionar o primeiro registo.',
    addFirstEntry: 'Primeiro Registo',
    atAGlance: 'Num relance',
    dailyAverage: 'Média diária',
    biggestSpend: 'Maior gasto',
    subscriptionsAndFees: 'Subscrições e taxas',
    safetyBuffer: 'Reserva de segurança',
    howItWorks: 'Como funciona',
    pricing: 'Preços',
    startYourAccount: 'Criar a sua conta',
  },
  fr: {
    greeting: 'Bonjour',
    helpAndSupport: 'Aide & Support',
    languageMenuLabel: 'Choisir la langue',
    supportTitle: 'Aide & Support',
    supportSubtitle: 'Assistance directe de Heinrich pour vos relevés CSV, facturation ou accès.',
    whatsappSupport: 'WhatsApp 081 534 9663',
    callSupport: 'Appeler 081 534 9663',
    emailSupport: 'Support par e-mail',
    welcomeBack: 'Bon retour',
    signIn: 'Connexion',
    signingIn: 'Connexion…',
    signUp: 'S’inscrire',
    notYou: 'Ce n’est pas vous ?',
    fullName: 'Nom complet',
    emailAddress: 'Adresse e-mail',
    password: 'Mot de passe',
    passwordRuleHint: 'Au moins 10 caractères dont 1 majuscule et 1 chiffre.',
    setup2faNow: 'Activer la double authentification (2FA)',
    setup2faDesc: 'Scannez un QR code avec Google Authenticator, Authy ou Mots de passe Apple.',
    createAccount: 'Créer un compte',
    creatingAccount: 'Création du compte…',
    checkingCredentials: 'Vérification…',
    continueTo2fa: 'Continuer vers la 2FA',
    tryLiveDemo: 'Essayer la démo',
    termsAndConditions: 'Conditions générales',
    navHome: 'Accueil',
    navHomeSub: 'Vue d’ensemble',
    navBanks: 'Mes Banques',
    navBanksSub: 'Comptes & cartes',
    navSpending: 'Dépenses',
    navSpendingSub: 'Entrées & sorties',
    navBudgets: 'Budgets & Objectifs',
    navBudgetsSub: 'Plafonds & épargne',
    navSettings: 'Paramètres',
    navSettingsSub: 'Exporter & réinitialiser',
    signOut: 'Déconnexion',
    addEntry: 'Ajouter',
    addShort: 'Ajouter',
    exportData: 'Exporter',
    exportShort: 'Exporter',
    titleHome: 'Accueil',
    subHome: 'Votre argent en un coup d’œil',
    titleBanks: 'Mes Banques',
    subBanks: 'Tous vos comptes bancaires au même endroit',
    titleSpending: 'Entrées & Sorties',
    subSpending: 'Chaque paiement entrant et sortant',
    titleBudgets: 'Budgets & Épargne',
    subBudgets: 'Fixez vos plafonds mensuels et épargnez',
    titleSettings: 'Paramètres & Sauvegarde',
    subSettings: 'Exportez vos données ou changez de devise',
    moneySnapshot: 'Aperçu de Votre Argent',
    kpiTotalBalance: 'Solde Total',
    kpiTotalBalanceDebtSub: 'Vos avoirs moins vos dettes',
    kpiTotalBalanceSub: 'Tous vos comptes réunis',
    kpiMoneyIn: 'Entrées (Mois)',
    kpiMoneyInSub: 'Salaires et revenus reçus',
    kpiMoneyOut: 'Sorties (Mois)',
    kpiMoneyOutSub: 'Total dépensé ce mois-ci',
    kpiLeftOver: 'Reste',
    kpiOverBy: 'Dépassement de',
    kpiTaxFreeLeft: 'Plafond Libre d’Impôt',
    recentActivity: 'Activité Récente',
    recentActivitySub: 'Vos dernières entrées et sorties.',
    seeAll: 'Tout voir',
    noActivityYet: 'Aucune dépense ou entrée enregistrée',
    tapToRecordFirst: 'Appuyez ci-dessous pour ajouter votre première opération.',
    addFirstEntry: 'Première opération',
    atAGlance: 'En un coup d’œil',
    dailyAverage: 'Moyenne par jour',
    biggestSpend: 'Plus gros poste',
    subscriptionsAndFees: 'Abonnements & frais',
    safetyBuffer: 'Matelas de sécurité',
    howItWorks: 'Fonctionnement',
    pricing: 'Tarifs',
    startYourAccount: 'Créer votre compte',
  },
};

const LANG_STORAGE_KEY = 'finflow_lang_v1';
const LANG_CHANGE_EVENT = 'finflow-lang-change';

export function isSupportedLanguage(code: string | null | undefined): code is AppLanguageCode {
  return Boolean(code && LANGUAGE_OPTIONS.some((opt) => opt.code === code));
}

export function getActiveLanguageCode(): AppLanguageCode {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(LANG_STORAGE_KEY) : null;
    if (isSupportedLanguage(raw)) {
      return raw;
    }
  } catch {
    // ignore storage access issues
  }
  return 'en';
}

export function setActiveLanguageCode(next: AppLanguageCode): void {
  if (!isSupportedLanguage(next)) return;
  try {
    localStorage.setItem(LANG_STORAGE_KEY, next);
  } catch {
    // ignore storage errors
  }
  if (typeof document !== 'undefined') {
    document.documentElement.lang = next;
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(LANG_CHANGE_EVENT));
  }
}

export function getLanguageOption(code: AppLanguageCode): LanguageOption {
  return LANGUAGE_OPTIONS.find((opt) => opt.code === code) ?? LANGUAGE_OPTIONS[0];
}

function interpolateVars(template: string, vars?: Record<string, string | number>): string {
  if (!vars) return template;
  return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (full, key: string) =>
    Object.prototype.hasOwnProperty.call(vars, key) ? String(vars[key]) : full
  );
}

export function translatePhrase(
  lang: AppLanguageCode,
  enPhrase: string,
  vars?: Record<string, string | number>
): string {
  if (lang === 'en') {
    return interpolateVars(enPhrase, vars);
  }
  const entry = PHRASE_CATALOG[enPhrase];
  const raw = entry?.[lang] ?? enPhrase;
  return interpolateVars(raw, vars);
}

export function translateCategory(lang: AppLanguageCode, category: ExpenseCategory | string): string {
  const row = (CATEGORY_TRANSLATIONS as Record<string, Record<AppLanguageCode, string> | undefined>)[
    category
  ];
  return row?.[lang] ?? category;
}

export function translateAccountKind(
  lang: AppLanguageCode,
  kind: AccountKind | 'emergency' | 'travel' | string
): string {
  const normalized = kind.trim().toLowerCase();
  const mapKey =
    normalized === 'credit card'
      ? 'credit'
      : normalized === 'sars tfsa'
        ? 'tfsa'
        : normalized === 'daily spending' || normalized === 'cheque & daily'
          ? 'cheque'
          : normalized;
  const row = (
    ACCOUNT_KIND_TRANSLATIONS as Record<string, Record<AppLanguageCode, string> | undefined>
  )[mapKey];
  return row?.[lang] ?? kind;
}

export function formatLocalizedMonth(
  lang: AppLanguageCode,
  monthKey: string,
  includeYear = true
): string {
  const match = /^(\d{4})-(\d{2})/.exec(monthKey.trim());
  if (!match) return monthKey;
  const year = match[1];
  const monthIdx = Math.max(0, Math.min(11, Number.parseInt(match[2], 10) - 1));
  const label = MONTH_SHORT_BY_LANG[lang]?.[monthIdx] ?? MONTH_SHORT_BY_LANG.en[monthIdx];
  return includeYear ? `${label} ${year}` : label;
}

export function useI18n(): {
  lang: AppLanguageCode;
  locale: string;
  option: LanguageOption;
  t: UiTranslations;
  tx: (enPhrase: string, vars?: Record<string, string | number>) => string;
  tCategory: (category: ExpenseCategory | string) => string;
  tAccountKind: (kind: AccountKind | 'emergency' | 'travel' | string) => string;
  tMonth: (monthKey: string, includeYear?: boolean) => string;
  setLanguage: (code: AppLanguageCode) => void;
} {
  const [lang, setLang] = useState<AppLanguageCode>(() => getActiveLanguageCode());

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = LOCALE_TAG_BY_LANG[lang] ?? lang;
    }
    const sync = () => setLang(getActiveLanguageCode());
    window.addEventListener(LANG_CHANGE_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(LANG_CHANGE_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, [lang]);

  const setLanguage = useCallback((code: AppLanguageCode) => {
    setActiveLanguageCode(code);
    setLang(code);
  }, []);

  const tx = useCallback(
    (enPhrase: string, vars?: Record<string, string | number>) =>
      translatePhrase(lang, enPhrase, vars),
    [lang]
  );

  const tCategory = useCallback(
    (category: ExpenseCategory | string) => translateCategory(lang, category),
    [lang]
  );

  const tAccountKind = useCallback(
    (kind: AccountKind | 'emergency' | 'travel' | string) => translateAccountKind(lang, kind),
    [lang]
  );

  const tMonth = useCallback(
    (monthKey: string, includeYear = true) => formatLocalizedMonth(lang, monthKey, includeYear),
    [lang]
  );

  return {
    lang,
    locale: LOCALE_TAG_BY_LANG[lang] ?? 'en-ZA',
    option: getLanguageOption(lang),
    t: TRANSLATIONS[lang] ?? TRANSLATIONS.en,
    tx,
    tCategory,
    tAccountKind,
    tMonth,
    setLanguage,
  };
}
