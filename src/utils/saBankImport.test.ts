import test from 'node:test';
import assert from 'node:assert/strict';
import {
  autoCategorizeSaMerchant,
  cleanBankMerchantName,
  estimateSarsRaTaxBack,
  parseSaBankCsv,
  parseZarNumber,
  simulateDebtPayoff,
} from './saBankImport';
import type { TransactionRecord } from '../types/finance';

test('autoCategorizeSaMerchant recognizes South African retailers, new categories, and custom rules', () => {
  assert.equal(autoCategorizeSaMerchant('CHECKERS SIXTY60 CAPE TOWN', 'expense'), 'Groceries');
  assert.equal(autoCategorizeSaMerchant('ENGEN QUICKSHOP SANDTON', 'expense'), 'Fuel & Transport');
  assert.equal(autoCategorizeSaMerchant('ESKOM PREPAID TOKEN', 'expense'), 'Utilities & Eskom');
  assert.equal(autoCategorizeSaMerchant('VODACOM FIBRE MONTHLY', 'expense'), 'Connectivity');
  assert.equal(autoCategorizeSaMerchant('TAKEALOT ORDER 9921', 'expense'), 'Shopping & Retail');
  assert.equal(autoCategorizeSaMerchant('MR PRICE APPAREL CANAL WALK', 'expense'), 'Shopping & Retail');
  assert.equal(autoCategorizeSaMerchant('NETFLIX.COM SUBSCRIPTION', 'expense'), 'Subscriptions & Entertainment');
  assert.equal(autoCategorizeSaMerchant('SPOTIFY P123456', 'expense'), 'Subscriptions & Entertainment');
  assert.equal(autoCategorizeSaMerchant('VIRGIN ACTIVE MONTHLY', 'expense'), 'Subscriptions & Entertainment');
  assert.equal(autoCategorizeSaMerchant('MONTHLY ACCOUNT FEE', 'expense'), 'Bank Fees & Transfers');
  assert.equal(autoCategorizeSaMerchant('ATM CASH WITHDRAWAL', 'expense'), 'Bank Fees & Transfers');
  assert.equal(autoCategorizeSaMerchant('XYZ UNKNOWN WIDGET SHOP', 'expense'), 'Shopping & Retail');
  assert.equal(autoCategorizeSaMerchant('ACME PTY LTD 99812', 'expense'), 'Other Expenses');
  assert.equal(autoCategorizeSaMerchant('SALARY ACME PTY LTD', 'income'), 'Income & Salary');

  // Custom rule overrides default
  assert.equal(
    autoCategorizeSaMerchant('TAKEALOT ORDER 9921', 'expense', [
      { id: 'r1', keyword: 'TAKEALOT', category: 'Dining & Braai' },
    ]),
    'Dining & Braai'
  );
});

test('cleanBankMerchantName strips POS noise, card numbers, and formats clean Title Case', () => {
  assert.equal(
    cleanBankMerchantName('POS PURCHASE WOOLWORTHS FOOD CLAREMONT 4829*1234'),
    'Woolworths Food Claremont'
  );
  assert.equal(
    cleanBankMerchantName('CARD PURCHASE CHECKERS SIXTY60 02DEC'),
    'Checkers Sixty60'
  );
  assert.equal(cleanBankMerchantName('DEBIT ORDER DISCOVERY HEALTH'), 'Discovery Health');
});

test('parseZarNumber parses SA comma decimals, spaces, parentheses, DR/CR, and trailing minus', () => {
  assert.equal(parseZarNumber('-1 420,50'), -1420.5);
  assert.equal(parseZarNumber('420,50'), 420.5);
  assert.equal(parseZarNumber('R 1,420.50'), 1420.5);
  assert.equal(parseZarNumber('(1,420.50)'), -1420.5);
  assert.equal(parseZarNumber('1420.50-'), -1420.5);
  assert.equal(parseZarNumber('1420.50 DR'), -1420.5);
  assert.equal(parseZarNumber('38500.00 CR'), 38500);
});

test('parseSaBankCsv handles UTF-8 BOM, semicolon delimiters, and SA comma decimals', () => {
  const csv = [
    '\uFEFFDate;Description;Amount;Balance',
    '15/01/2026;"POS PURCHASE WOOLWORTHS FOOD CLAREMONT 4829*1234";-1 420,50;25 000,00',
    '16/01/2026;"ENGEN QUICKSHOP";-950,00;24 050,00',
    '25/01/2026;"SALARY ACME";38 500,00;62 550,00',
  ].join('\n');

  const preview = parseSaBankCsv(csv);
  assert.equal(preview.rows.length, 3);
  assert.equal(preview.latestMonth, '2026-01');
  assert.equal(preview.closingBalance, 62550);
  // Sorted newest-first
  assert.equal(preview.rows[0].date, '2026-01-25');
  assert.equal(preview.rows[0].type, 'income');
  assert.equal(preview.rows[2].amount, 1420.5);
  assert.equal(preview.rows[2].merchant, 'Woolworths Food Claremont');
  assert.equal(preview.rows[2].category, 'Groceries');
});

test('parseSaBankCsv parses text-month dates, DD/MM/YY, YYYYMMDD, and FNB preamble with DR/CR', () => {
  const fnbCsv = [
    'First National Bank Statement',
    'Account Number,62001234567',
    'Account Name,Premier Cheque',
    '',
    'Date,Amount,Balance,Description',
    '15 Jan 2026,642.50 DR,48000.00 CR,"POS PURCHASE CHECKERS SIXTY60"',
    '02-Dec-2026,980.00 DR,47020.00 CR,"ENGEN FUEL"',
    '15Jan2026,120.00 DR,46900.00 CR,"SPOTIFY SUBSCRIPTION"',
    '03/12/26,38500.00 CR,85400.00 CR,"SALARY PAYMENT"',
  ].join('\n');

  const preview = parseSaBankCsv(fnbCsv);
  assert.equal(preview.detectedBank, 'FNB');
  assert.equal(preview.rows.length, 4);
  assert.equal(preview.latestMonth, '2026-12');
  assert.equal(preview.closingBalance, 85400);
  assert.equal(preview.rows[0].date, '2026-12-03');
  assert.equal(preview.rows[0].type, 'income');
  assert.equal(preview.rows[1].date, '2026-12-02');
  assert.equal(preview.rows[1].category, 'Fuel & Transport');
  assert.equal(preview.rows[2].category, 'Subscriptions & Entertainment');
  assert.equal(preview.rows[3].date, '2026-01-15');
  assert.equal(preview.rows[3].amount, 642.5);
});

test('parseSaBankCsv parses Capitec 12-column CSV with Money In/Out, Fee, and Parent Category', () => {
  const capitecCsv = [
    'Nr,Account,Posting Date,Transaction Date,Description,Original Description,Parent Category,Category,Money In,Money Out,Fee,Balance',
    '1,140012345,2026-11-25,2026-11-25,Salary Deposit,PAYROLL ACME,Income,Salary,42500.00,,0.00,45000.00',
    '2,140012345,2026-11-26,2026-11-26,Local Mystery Shop,MYSTERY POS 123,Shopping,Clothing,,-450.00,-5.00,44545.00',
    '3,140012345,2026-11-27,2026-11-27,Takealot,TAKEALOT.COM,Shopping,Online,,-1299.00,0.00,43246.00',
  ].join('\n');

  const preview = parseSaBankCsv(capitecCsv);
  assert.equal(preview.detectedBank, 'Capitec');
  // 3 transactions + 1 non-zero bank fee row
  assert.equal(preview.rows.length, 4);
  assert.equal(preview.closingBalance, 43246);
  assert.equal(preview.latestMonth, '2026-11');
  const mysteryRow = preview.rows.find((r) => r.merchant === 'Local Mystery Shop');
  assert.ok(mysteryRow);
  assert.equal(mysteryRow.category, 'Shopping & Retail');
  assert.equal(mysteryRow.categorizedBy, 'bank-hint');
  const feeRow = preview.rows.find((r) => r.category === 'Bank Fees & Transfers');
  assert.ok(feeRow);
  assert.equal(feeRow.amount, 5);
});

test('parseSaBankCsv parses Standard Bank headerless HIST CSV accurately', () => {
  const stdCsv = [
    'HIST,20261201,0,50000.00,-899.00,AFRIHOST FIBRE,DEBIT ORDER',
    'HIST,20261205,0,49101.00,-1250.00,WOOLWORTHS FOOD,CLAREMONT',
    'HIST,20261225,0,89101.00,40000.00,SALARY,PAYROLL',
  ].join('\n');

  const preview = parseSaBankCsv(stdCsv);
  assert.equal(preview.detectedBank, 'Standard Bank');
  assert.equal(preview.rows.length, 3);
  assert.equal(preview.latestMonth, '2026-12');
  assert.equal(preview.closingBalance, 89101);
  assert.equal(preview.rows[0].date, '2026-12-25');
  assert.equal(preview.rows[0].type, 'income');
  assert.equal(preview.rows[1].category, 'Groceries');
  assert.equal(preview.rows[2].category, 'Connectivity');
});

test('parseSaBankCsv parses SA bank CSVs and detects duplicates accurately', () => {
  const fnbCsv = [
    'FNB Cheque Account Statement',
    'Date,Description,Amount,Balance',
    '2026/12/05,"WOOLWORTHS FOOD CLAREMONT",-642.50,48000.00',
    '2026/12/06,"ENGEN FUEL",-980.00,47020.00',
    '2026/12/01,"SALARY PAYMENT",38500.00,48642.50',
  ].join('\n');

  const existing: TransactionRecord[] = [
    {
      id: 'tx_existing',
      accountId: 'acc_fnb',
      merchant: 'Woolworths Food Claremont',
      category: 'Groceries',
      type: 'expense',
      amount: 642.5,
      date: '2026-12-05',
      note: '',
      cleared: true,
    },
  ];

  const preview = parseSaBankCsv(fnbCsv, existing);
  assert.equal(preview.detectedBank, 'FNB');
  assert.equal(preview.rows.length, 3);
  assert.equal(preview.duplicateCount, 1);
  assert.equal(preview.newCount, 2);
  // Sorted newest-first: Dec 06 (Engen), Dec 05 (Woolworths dup), Dec 01 (Salary)
  assert.equal(preview.rows[0].category, 'Fuel & Transport');
  assert.equal(preview.rows[1].isDuplicate, true);
  assert.equal(preview.rows[2].type, 'income');
});

test('parseSaBankCsv keeps legitimate same-day repeat entries and uses occurrence-counted duplicate matching', () => {
  const repeatCsv = [
    'Date,Description,Amount,Fee',
    '2026-12-05,Vida e Caffe,-55.00,-5.00',
    '2026-12-05,Vida e Caffe,-55.00,-5.00',
  ].join('\n');

  // Empty FinFlow -> both coffees AND both R 5.00 fees must be kept as new (0 duplicates!)
  const freshPreview = parseSaBankCsv(repeatCsv, []);
  assert.equal(freshPreview.rows.length, 4);
  assert.equal(freshPreview.duplicateCount, 0);
  assert.equal(freshPreview.newCount, 4);

  // One coffee already saved in FinFlow -> only 1 coffee flagged duplicate, the 2nd stays new
  const existingOneCoffee: TransactionRecord[] = [
    {
      id: 'tx_c1',
      accountId: 'acc_fnb',
      merchant: 'Vida e Caffe',
      category: 'Dining & Braai',
      type: 'expense',
      amount: 55,
      date: '2026-12-05',
      note: '',
      cleared: true,
    },
  ];
  const partialPreview = parseSaBankCsv(repeatCsv, existingOneCoffee);
  assert.equal(partialPreview.rows.length, 4);
  assert.equal(partialPreview.duplicateCount, 1);
  assert.equal(partialPreview.newCount, 3);
});

test('parseSaBankCsv reconciles Capitec pending holds, R 30.00 reserve, fee refunds, transfers, and new categories', () => {
  const capitecRealShape = [
    'Nr,Account,Posting Date,Transaction Date,Description,Original Description,Parent Category,Category,Money In,Money Out,Fee,Balance',
    '6,1750000000,2025-12-01,2025-12-01 19:19,Eft Debit Order Insufficient Funds (R185.00): Cartrack (12345),01/12/2025 EFT INSUF FUNDS,,,,,,',
    '212,1750000000,2026-01-25,2026-01-25 09:00,Akademie Refor Tuition,AKADEMIE REFOR,Education,Education,,-4960.00,,12000.00',
    '218,1750000000,2026-01-26,2026-01-26 11:15,Woolworths Springs (Card 8000),WOOLWORTHS SPRINGS,Personal & Family,Clothing & Shoes,,-899.00,,11101.00',
    '950,1750000000,2026-06-28,2026-06-28 13:40,Correction: Prepaid Mobile Purchase Fee,Correction: Prepaid Mobile Purchase Fee,Fees,Fees,,,0.50,197.55',
    '1533,1750000000,2026-12-02,2026-12-02 07:00,DebiCheck Debit Order (MFC): Nedabf/mfc 123,NEDABF/MFC,Loans & Accounts,Vehicle Payments,,-2631.87,,5000.00',
    '1601,1750000000,2026-12-18,2026-12-18 09:00,Payment Received: Absa Bank Employer Transfer 998877,ABSA BANK EMPLOYER TRANSFER,Income,Salary,8289.00,,,10000.00',
    '1647,1750000000,2026-12-26,2026-12-24 10:58,Coffee Shop (Card 8000),COFFEE SHOP ZA,Food,Takeaways,,-124.00,,30.00',
    '1648,1750000000,2026-12-27,2026-12-27 19:26,Banking App Transfer Received from Savings: Transfer,Transfer,Transfer,Transfer,2027.00,,,2057.00',
    '1649,1750000000,2026-12-27,2026-12-27 19:38,(Pending) Google Google*one 01m London (Card 8000),Google GOOGLE*ONE 01M London GB,Entertainment,Digital Subscriptions,,-429.99,,',
    '1650,1750000000,2026-12-28,2026-12-28 08:57,Payment Received: Client Transfer 12345,CLIENT TRANSFER,Payment Received,Payment Received,1200.00,,,3257.00',
    '1651,1750000000,2026-12-28,2026-12-28 16:01,Payment Received: Partner Support,PARTNER SUPPORT,Payment Received,Payment Received,2200.00,,,5457.00',
    '1652,1750000000,2026-12-29,2026-12-27 19:31,Online Purchase: Takealot Cape Town (Card 8000),Takealot CAPE TOWN ZA,Personal & Family,Online Store,,-790.00,,4667.00',
  ].join('\n');

  const preview = parseSaBankCsv(capitecRealShape, []);
  assert.equal(preview.detectedBank, 'Capitec');
  // Exact balance reconciliation: 4667.00 posted - 429.99 pending - 30.00 reserve = 4207.01
  assert.equal(preview.postedBalance, 4667);
  assert.equal(preview.pendingAdjustment, -429.99);
  assert.equal(preview.effectiveClosingBalance, 4237.01);
  assert.equal(preview.detectedReserve, 30);
  assert.equal(preview.availableBalance, 4207.01);
  assert.equal(preview.closingBalance, 4207.01);

  // Fee correction (+0.50) must be income, not expense, and must not double-prefix "Bank Fee:"
  const feeRefund = preview.rows.find((r) => r.amount === 0.5);
  assert.ok(feeRefund);
  assert.equal(feeRefund.type, 'income');
  assert.equal(feeRefund.category, 'Bank Fees & Transfers');
  assert.ok(!feeRefund.merchant.startsWith('Bank Fee:'));

  // Education & Loans & Debt categories mapped cleanly
  const tuition = preview.rows.find((r) => r.amount === 4960);
  assert.ok(tuition);
  assert.equal(tuition.category, 'Education');

  const mfc = preview.rows.find((r) => r.amount === 2631.87);
  assert.ok(mfc);
  assert.equal(mfc.category, 'Loans & Debt');

  // Woolworths with Clothing & Shoes sub-category must NOT be tagged Groceries
  const wooliesClothing = preview.rows.find((r) => r.amount === 899);
  assert.ok(wooliesClothing);
  assert.equal(wooliesClothing.category, 'Shopping & Retail');

  // Salary containing the word "TRANSFER" must stay income!
  const salary = preview.rows.find((r) => r.amount === 8289);
  assert.ok(salary);
  assert.equal(salary.type, 'income');
  assert.equal(salary.category, 'Income & Salary');

  // Savings transfer stays transfer
  const savingsTrf = preview.rows.find((r) => r.amount === 2027);
  assert.ok(savingsTrf);
  assert.equal(savingsTrf.type, 'transfer');

  // Pending row flagged isPending=true and cleaned name strips (Pending) and (Card 8000)
  const pendingRow = preview.rows.find((r) => r.amount === 429.99);
  assert.ok(pendingRow);
  assert.equal(pendingRow.isPending, true);
  assert.ok(!pendingRow.merchant.includes('(Pending)'));
  assert.ok(!pendingRow.merchant.includes('(Card 8000)'));

  // Newest month summary includes salary + Payment Received (8289 + 1200 + 2200 + 0 = 11689) and excludes transfer (2027)
  assert.ok(preview.latestMonthSummary);
  assert.equal(preview.latestMonthSummary.month, '2026-12');
  assert.equal(preview.latestMonthSummary.income, 11689);
  assert.equal(preview.latestMonthSummary.transfersNet, 2027);
});

test('estimateSarsRaTaxBack calculates marginal SARS refund and 27.5% cap cleanly', () => {
  const res = estimateSarsRaTaxBack(40_000, 3_000);
  // Annual salary R480,000 -> 31% bracket; annual RA R36,000 -> refund R11,160
  assert.equal(res.marginalRatePercent, 31);
  assert.equal(res.estimatedAnnualTaxBack, 11_160);
  assert.ok(res.netMonthlyCost < 3_000);
});

test('simulateDebtPayoff shows real months & interest saved when adding extra payment', () => {
  const sim = simulateDebtPayoff(25_000, 21, 1_000, 500);
  assert.equal(sim.paymentTooLow, false);
  assert.ok(sim.monthsSaved >= 10);
  assert.ok(sim.interestSaved > 3_000);
});
