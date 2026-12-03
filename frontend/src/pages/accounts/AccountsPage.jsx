import { useState, useRef, useEffect } from 'react';
import { Plus, Wallet, Building2, PiggyBank, Smartphone, TrendingUp, CreditCard, MoreVertical, Edit2, Trash2, RefreshCw } from 'lucide-react';
import { useAccounts } from '../../hooks/useAccounts';
import { accountsAPI } from '../../services/api';
import { formatCurrency, splitCurrencyValue } from '../../utils/formatters';
import Card, { CardBody } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import Alert from '../../components/ui/Alert';
import StatCard from '../../components/ui/StatCard';
import AccountForm from './AccountForm';
import ReconcileForm from './ReconcileForm';

const TYPE_ICONS = {
  BANK: Building2,
  SAVINGS: PiggyBank,
  CASH: Wallet,
  MOBILE_MONEY: Smartphone,
  INVESTMENT: TrendingUp,
  CREDIT_CARD: CreditCard,
  OTHER: Wallet,
};

const getSummaryCards = (summary, currency) => [
  {
    key: 'total',
    title: 'Total Balance',
    value: formatCurrency(summary.total_assets, currency),
    icon: Wallet,
    iconBg: 'bg-blue-100 dark:bg-blue-500/15',
    iconColor: 'text-blue-600 dark:text-blue-400',
  },
  {
    key: 'bank',
    title: 'Bank',
    value: formatCurrency(summary.bank_balance, currency),
    icon: Building2,
    iconBg: 'bg-indigo-100 dark:bg-indigo-500/15',
    iconColor: 'text-indigo-600 dark:text-indigo-400',
  },
  {
    key: 'cash',
    title: 'Cash',
    value: formatCurrency(summary.cash_balance, currency),
    icon: Wallet,
    iconBg: 'bg-amber-100 dark:bg-amber-500/15',
    iconColor: 'text-amber-600 dark:text-amber-400',
  },
  {
    key: 'savings',
    title: 'Savings',
    value: formatCurrency(summary.savings_balance, currency),
    icon: PiggyBank,
    iconBg: 'bg-emerald-100 dark:bg-emerald-500/15',
    iconColor: 'text-emerald-600 dark:text-emerald-400',
  },
  {
    key: 'mobile',
    title: 'Mobile Money',
    value: formatCurrency(summary.mobile_balance, currency),
    icon: Smartphone,
    iconBg: 'bg-cyan-100 dark:bg-cyan-500/15',
    iconColor: 'text-cyan-600 dark:text-cyan-400',
  },
  {
    key: 'net_worth',
    title: 'Net Worth',
    value: formatCurrency(summary.net_worth, currency),
    icon: TrendingUp,
    iconBg: 'bg-purple-100 dark:bg-purple-500/15',
    iconColor: 'text-purple-600 dark:text-purple-400',
    valueClassName: summary.net_worth < 0 ? 'text-red-600 dark:text-red-400' : 'text-gray-900 dark:text-white',
  },
];

const AccountCard = ({ account, onEdit, onReconcile, onDelete }) => {
  const [menu, setMenu] = useState(false);
  const menuRef = useRef(null);
  const Icon = TYPE_ICONS[account.account_type_code] || Wallet;
  const bal = parseFloat(account.current_balance) || 0;
  const accentColor = account.color || '#3B82F6';
  const formattedBalance = formatCurrency(bal, account.currency);
  const { amount, currency } = splitCurrencyValue(formattedBalance);

  useEffect(() => {
    if (!menu) return undefined;
    const handleOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenu(false);
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') setMenu(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [menu]);

  return (
    <article
      className={`relative flex flex-col h-full bg-white dark:bg-gray-800/95 rounded-xl border border-gray-200/80 dark:border-gray-700/80 hover:border-gray-300 dark:hover:border-gray-600 shadow-sm dark:shadow-none transition-colors ${menu ? 'z-30' : ''}`}
    >
      <div className="h-1.5 rounded-t-xl flex-shrink-0" style={{ backgroundColor: accentColor }} />

      <div className="flex flex-col flex-1 p-4 sm:p-5">
        {/* Card header: icon, account identity, and action menu */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div
              className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center flex-shrink-0 border"
              style={{
                backgroundColor: `${accentColor}1F`,
                borderColor: `${accentColor}33`,
              }}
            >
              <Icon className="w-5 h-5" style={{ color: accentColor }} />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-semibold text-gray-900 dark:text-white text-sm sm:text-[15px] leading-snug break-words">
                  {account.account_name}
                </h3>
                {account.is_default && (
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wide bg-primary-50 dark:bg-primary-500/15 text-primary-600 dark:text-primary-400">
                    Default
                  </span>
                )}
                {account.status === 'inactive' && (
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wide bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300">
                    Inactive
                  </span>
                )}
              </div>
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mt-0.5 leading-snug">
                {account.type_name || account.account_type_code}
              </p>
            </div>
          </div>

          <div ref={menuRef} className="relative flex-shrink-0 -mr-2 -mt-1.5">
            <button
              type="button"
              onClick={() => setMenu((prev) => !prev)}
              aria-label={`Account actions for ${account.account_name}`}
              aria-expanded={menu}
              aria-haspopup="menu"
              className="w-11 h-11 rounded-xl flex items-center justify-center text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700/70 active:bg-gray-200 dark:active:bg-gray-700 transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              <MoreVertical className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>

            {menu && (
              <div
                role="menu"
                className="absolute right-0 top-12 z-40 w-44 bg-white dark:bg-gray-800 rounded-xl shadow-xl border border-gray-200 dark:border-gray-700 py-1.5"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => { onEdit(account); setMenu(false); }}
                  className="flex items-center gap-2.5 px-3.5 min-h-[44px] py-2 text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700/70 active:bg-gray-100 dark:active:bg-gray-700 w-full text-left transition-colors"
                >
                  <Edit2 className="w-4 h-4 text-gray-400 flex-shrink-0" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => { onReconcile(account); setMenu(false); }}
                  className="flex items-center gap-2.5 px-3.5 min-h-[44px] py-2 text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700/70 active:bg-gray-100 dark:active:bg-gray-700 w-full text-left transition-colors"
                >
                  <RefreshCw className="w-4 h-4 text-gray-400 flex-shrink-0" />
                  <span>Reconcile</span>
                </button>
                <div className="my-1 border-t border-gray-100 dark:border-gray-700/80" />
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => { onDelete(account.id); setMenu(false); }}
                  className="flex items-center gap-2.5 px-3.5 min-h-[44px] py-2 text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 active:bg-red-100 dark:active:bg-red-500/20 w-full text-left transition-colors"
                >
                  <Trash2 className="w-4 h-4 flex-shrink-0" />
                  <span>Close Account</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Optional bank and last-4 metadata */}
        {(account.bank_name || account.account_number_last4) && (
          <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-gray-500 dark:text-gray-400">
            {account.bank_name && (
              <span className="font-medium text-gray-600 dark:text-gray-300 break-words">
                {account.bank_name}
              </span>
            )}
            {account.bank_name && account.account_number_last4 && (
              <span aria-hidden="true" className="text-gray-300 dark:text-gray-600">•</span>
            )}
            {account.account_number_last4 && (
              <span className="font-mono tracking-wider text-gray-500 dark:text-gray-400">
                •••• {account.account_number_last4}
              </span>
            )}
          </div>
        )}

        {/* Balance footer locked to bottom for uniform row alignment */}
        <div className="mt-auto pt-3">
          <div className="border-t border-gray-100 dark:border-gray-700/80 pt-3 flex items-baseline justify-between gap-2 flex-wrap sm:block">
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
              Current Balance
            </p>
            <div className="sm:mt-1.5 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
              <span
                className={`text-lg sm:text-xl font-bold tracking-tight tabular-nums leading-tight ${
                  bal < 0 ? 'text-red-600 dark:text-red-400' : 'text-gray-900 dark:text-white'
                }`}
              >
                {amount}
              </span>
              {currency && (
                <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                  {currency}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </article>
  );
};

const AccountsPage = () => {
  const { accounts, summary, loading, error, refetch } = useAccounts();
  const [modal, setModal] = useState(null); // 'create' | 'edit' | 'reconcile'
  const [selected, setSelected] = useState(null);
  const [actionError, setActionError] = useState('');

  const openCreate = () => { setSelected(null); setModal('create'); };
  const openEdit = (a) => { setSelected(a); setModal('edit'); };
  const openReconcile = (a) => { setSelected(a); setModal('reconcile'); };

  const handleDelete = async (id) => {
    if (!window.confirm('Close this account? It will be marked as closed.')) return;
    try {
      await accountsAPI.delete(id);
      refetch();
    } catch (err) {
      setActionError(err.response?.data?.message || 'Failed to close account');
    }
  };

  const closeModal = () => { setModal(null); setSelected(null); refetch(); };

  if (loading) return <LoadingSpinner />;

  const currency = 'ETB';
  const summaryCards = summary ? getSummaryCards(summary, currency) : [];

  return (
    <div className="max-w-7xl mx-auto space-y-5 md:space-y-6">
      {/* Page Heading & Primary Action */}
      <div className="flex flex-col min-[375px]:flex-row min-[375px]:items-center min-[375px]:justify-between gap-3 sm:gap-4">
        <div className="min-w-0">
          <h1 className="page-title">Accounts</h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-2 leading-snug">
            Manage all your financial accounts
          </p>
        </div>
        <Button
          icon={Plus}
          onClick={openCreate}
          className="w-full min-[375px]:w-auto flex-shrink-0 whitespace-nowrap"
        >
          Add Account
        </Button>
      </div>

      {actionError && <Alert type="error" message={actionError} dismissible onDismiss={() => setActionError('')} />}
      {error && <Alert type="error" message={error} />}

      {/* Account Summary Cards */}
      {summary && (
        <section aria-label="Account summary">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-2 min-[900px]:grid-cols-3 lg:grid-cols-3 gap-2 min-[375px]:gap-3 sm:gap-4">
            {summaryCards.map(({ key, ...cardProps }) => (
              <StatCard key={key} {...cardProps} />
            ))}
          </div>
        </section>
      )}

      {/* Account List Section */}
      <section aria-label="Your accounts" className="space-y-3 sm:space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <h2 className="section-title">Your Accounts</h2>
            <span className="inline-flex items-center justify-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700/80 tabular-nums">
              {accounts.length}
            </span>
          </div>
        </div>

        {accounts.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
            {accounts.map((a) => (
              <AccountCard
                key={a.id}
                account={a}
                onEdit={openEdit}
                onReconcile={openReconcile}
                onDelete={handleDelete}
              />
            ))}
          </div>
        ) : (
          <Card>
            <CardBody>
              <div className="text-center py-10 sm:py-12 px-2">
                <div className="w-12 h-12 rounded-2xl bg-gray-100 dark:bg-gray-700/50 flex items-center justify-center mx-auto mb-3">
                  <Wallet className="w-6 h-6 text-gray-400" />
                </div>
                <p className="text-gray-700 dark:text-gray-200 font-medium">No accounts yet</p>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 mb-4">
                  Add your first financial account to get started
                </p>
                <Button icon={Plus} onClick={openCreate}>Add Account</Button>
              </div>
            </CardBody>
          </Card>
        )}
      </section>

      <Modal isOpen={modal === 'create'} onClose={closeModal} title="Add New Account">
        <AccountForm onSuccess={closeModal} onCancel={closeModal} />
      </Modal>
      <Modal isOpen={modal === 'edit'} onClose={closeModal} title="Edit Account">
        <AccountForm account={selected} onSuccess={closeModal} onCancel={closeModal} />
      </Modal>
      <Modal isOpen={modal === 'reconcile'} onClose={closeModal} title="Reconcile Account">
        <ReconcileForm account={selected} onSuccess={closeModal} onCancel={closeModal} />
      </Modal>
    </div>
  );
};

export default AccountsPage;
