interface TocSection {
  id: string;
  label: string;
  items: { label: string; targetId: string }[];
}

const TOC_GROUPS: TocSection[] = [
  {
    id: 'accounts-overview',
    label: '01. Overview & Accounts',
    items: [
      { label: 'Net Worth & Cashflow', targetId: 'accounts-overview' },
      { label: 'SA Bank Carousel', targetId: 'accounts-overview' },
      { label: '[focusgroup] Toolbar', targetId: 'accounts-overview' },
    ],
  },
  {
    id: 'analytics-charts',
    label: '01B. Mzansi Analytics',
    items: [
      { label: '6-Month ZAR Cashflow', targetId: 'analytics-charts' },
      { label: 'Category Spend Donut', targetId: 'analytics-charts' },
      { label: 'SA Liquidity Mix', targetId: 'analytics-charts' },
    ],
  },
  {
    id: 'encrypted-ledger',
    label: '02. Ledger & Listbox',
    items: [
      { label: 'Customizable Select Listbox', targetId: 'encrypted-ledger' },
      { label: 'Encrypted Transactions', targetId: 'encrypted-ledger' },
      { label: 'Exclusive Debit Accordion', targetId: 'encrypted-ledger' },
    ],
  },
  {
    id: 'budgets-tfsa',
    label: '03. Budgets & SARS TFSA',
    items: [
      { label: 'TFSA R36k Allowance', targetId: 'budgets-tfsa' },
      { label: 'Monthly ZAR Envelopes', targetId: 'budgets-tfsa' },
      { label: 'Stokvel & Solar Goals', targetId: 'budgets-tfsa' },
    ],
  },
  {
    id: 'security-vault',
    label: '04. Bank-Level Vault',
    items: [
      { label: 'AES-256-GCM Specs', targetId: 'security-vault' },
      { label: 'JWT Banking Auth & Audit', targetId: 'security-vault' },
      { label: 'Passphrase Rotation', targetId: 'security-vault' },
      { label: 'Ciphertext Proof', targetId: 'security-vault' },
    ],
  },
];

interface TableOfContentsSidebarProps {
  activeSection: string;
  onJump: (id: string) => void;
}

export function TableOfContentsSidebar({ activeSection, onJump }: TableOfContentsSidebarProps) {
  return (
    <aside className="hidden xl:block w-60 shrink-0">
      <nav
        aria-label="Table of Contents"
        className="sticky top-24 space-y-4 pr-4 border-r-2 border-[var(--rv-hairline)]"
      >
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => onJump('top')}
            className={`block w-full text-left text-xs font-display font-bold py-1 cursor-pointer transition-colors ${
              activeSection === 'top'
                ? 'text-[#007749] dark:text-[#4ADE80]'
                : 'text-[var(--rv-ink-muted)] hover:text-[var(--rv-ink)]'
            }`}
          >
            Home &amp; Deck
          </button>
        </div>

        <div className="space-y-4">
          {TOC_GROUPS.map((group) => {
            const isActive = activeSection === group.id;
            return (
              <div key={group.id} className="space-y-1.5">
                <button
                  type="button"
                  onClick={() => onJump(group.id)}
                  className={`block w-full text-left text-xs font-display font-extrabold tracking-tight cursor-pointer transition-colors ${
                    isActive
                      ? 'text-[var(--rv-ink)]'
                      : 'text-[var(--rv-ink-muted)] hover:text-[var(--rv-ink)]'
                  }`}
                >
                  {group.label}
                </button>
                <ul className="space-y-1 pl-3 border-l border-[var(--rv-hairline)]">
                  {group.items.map((item) => (
                    <li key={item.label}>
                      <button
                        type="button"
                        onClick={() => onJump(item.targetId)}
                        className="text-left text-xs text-[var(--rv-ink-muted)] hover:text-[var(--rv-ink)] py-0.5 cursor-pointer transition-colors"
                      >
                        {item.label}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </nav>
    </aside>
  );
}
