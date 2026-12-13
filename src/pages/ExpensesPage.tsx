import React, { useMemo, useState } from 'react';
import { Plus, Search, Pencil, Trash2, X, Receipt } from 'lucide-react';
import { useHotel } from '../context/HotelContext';
import { Expense, ExpenseCategory, PaymentMethod } from '../types/hotel';
import { formatCurrency, getTodayStr } from '../services/hotelLogic';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { Pagination } from '../components/ui/Pagination';
import { formatTemplate } from '../i18n/translations';

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Salaries',
  'Electricity',
  'Water',
  'Food and Beverage',
  'Maintenance',
  'Cleaning',
  'Other',
];
const PAYMENT_METHODS: PaymentMethod[] = ['Cash', 'Card', 'Bank Transfer', 'Other'];

export const ExpensesPage: React.FC = () => {
  const { db, t, addExpense, updateExpense, deleteExpense } = useHotel();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Expense | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Expense | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const [date, setDate] = useState(getTodayStr());
  const [category, setCategory] = useState<ExpenseCategory>('Food and Beverage');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash');
  const [notes, setNotes] = useState('');

  const filtered = useMemo(() => {
    if (!db) return [];
    const q = search.trim().toLowerCase();
    return db.expenses
      .filter((e) => {
        if (categoryFilter !== 'ALL' && e.category !== categoryFilter) return false;
        if (dateFrom && e.date < dateFrom) return false;
        if (dateTo && e.date > dateTo) return false;
        if (!q) return true;
        return (
          e.id.toLowerCase().includes(q) ||
          e.description.toLowerCase().includes(q) ||
          e.notes.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  }, [db, search, categoryFilter, dateFrom, dateTo]);

  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  if (!db) return null;
  const currency = db.settings.currency;
  const filteredTotal = filtered.reduce((sum, e) => sum + e.amount, 0);

  const openAdd = () => {
    setEditing(null);
    setFormError(null);
    setDate(getTodayStr());
    setCategory('Food and Beverage');
    setDescription('');
    setAmount(0);
    setPaymentMethod('Cash');
    setNotes('');
    setFormOpen(true);
  };

  const openEdit = (exp: Expense) => {
    setEditing(exp);
    setFormError(null);
    setDate(exp.date);
    setCategory(exp.category);
    setDescription(exp.description);
    setAmount(exp.amount);
    setPaymentMethod(exp.paymentMethod);
    setNotes(exp.notes);
    setFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const payload = {
      date,
      category,
      description: description.trim(),
      amount: Number(amount),
      paymentMethod,
      notes: notes.trim(),
    };

    const res = editing
      ? updateExpense({ ...editing, ...payload })
      : addExpense(payload);
    if (!res.ok) {
      setFormError(res.error || t.toasts.validationError);
      return;
    }
    setFormOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{t.expenses.title}</h1>
          <p className="text-sm text-slate-600 mt-1">{t.expenses.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0F2744] hover:bg-[#193B66] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{t.expenses.addExpense}</span>
        </button>
      </div>

      {/* Filters & Total */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-center">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder={t.expenses.searchPlaceholder}
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => {
            setCategoryFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
        >
          <option value="ALL">{t.expenses.category}: {t.common.all}</option>
          {EXPENSE_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {t.expenseCategories[cat]}
            </option>
          ))}
        </select>

        <input
          type="date"
          value={dateFrom}
          onChange={(e) => {
            setDateFrom(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num"
        />

        <input
          type="date"
          value={dateTo}
          onChange={(e) => {
            setDateTo(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num"
        />

        <div className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-right">
          <span className="text-[11px] text-slate-500 block">{t.expenses.totalExpenses}</span>
          <span className="font-mono-num text-sm font-bold text-[#0F2744]">
            {formatCurrency(filteredTotal, currency)}
          </span>
        </div>
      </div>

      {/* Expense Table */}
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        {paginated.length === 0 ? (
          <div className="py-12 text-center">
            <Receipt className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h3 className="text-base font-semibold text-slate-900">{t.common.noResults}</h3>
            <p className="text-sm text-slate-500 mt-1">{t.common.noResultsDesc}</p>
          </div>
        ) : (
          <>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                    <th className="py-2.5 pr-3">{t.expenses.expenseId}</th>
                    <th className="py-2.5 px-3">{t.expenses.date}</th>
                    <th className="py-2.5 px-3">{t.expenses.category}</th>
                    <th className="py-2.5 px-3">{t.expenses.description}</th>
                    <th className="py-2.5 px-3">{t.expenses.paymentMethod}</th>
                    <th className="py-2.5 px-3 text-right">{t.expenses.amount}</th>
                    <th className="py-2.5 pl-3 text-right">{t.common.actions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {paginated.map((exp) => (
                    <tr key={exp.id} className="hover:bg-slate-50">
                      <td className="py-3 pr-3 font-mono-num text-xs font-semibold text-[#0F2744]">
                        {exp.id}
                      </td>
                      <td className="py-3 px-3 font-mono-num text-xs text-slate-600">{exp.date}</td>
                      <td className="py-3 px-3 text-xs font-medium text-slate-800">
                        {t.expenseCategories[exp.category]}
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-medium text-slate-900">{exp.description}</div>
                        {exp.notes && <div className="text-xs text-slate-500">{exp.notes}</div>}
                      </td>
                      <td className="py-3 px-3 text-xs text-slate-600">
                        {t.paymentMethods[exp.paymentMethod]}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-num text-xs font-bold text-slate-900">
                        {formatCurrency(exp.amount, currency)}
                      </td>
                      <td className="py-3 pl-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(exp)}
                            className="p-1.5 text-slate-500 hover:text-teal-700 hover:bg-teal-50 rounded-md cursor-pointer"
                            title={t.common.edit}
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(exp)}
                            className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-md cursor-pointer"
                            title={t.common.delete}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="md:hidden space-y-3">
              {paginated.map((exp) => (
                <div key={exp.id} className="border border-slate-200 rounded-lg p-4 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono-num font-bold text-[#0F2744]">{exp.id}</span>
                    <span className="font-mono-num text-slate-500">{exp.date}</span>
                  </div>
                  <div className="font-semibold text-slate-900 text-sm">{exp.description}</div>
                  <div className="text-xs text-slate-500">
                    {t.expenseCategories[exp.category]} · {t.paymentMethods[exp.paymentMethod]}
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                    <span className="font-mono-num font-bold text-slate-900 text-sm">
                      {formatCurrency(exp.amount, currency)}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEdit(exp)}
                        className="px-2.5 py-1 text-xs font-medium bg-teal-50 text-teal-800 rounded"
                      >
                        {t.common.edit}
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(exp)}
                        className="px-2.5 py-1 text-xs font-medium bg-red-50 text-red-700 rounded"
                      >
                        {t.common.delete}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <Pagination
              currentPage={page}
              totalItems={filtered.length}
              pageSize={pageSize}
              onPageChange={setPage}
            />
          </>
        )}
      </div>

      {/* Add / Edit Expense Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-xl shadow-xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">
                {editing ? t.expenses.editExpense : t.expenses.addExpense}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700">
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t.expenses.date} *
                  </label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t.expenses.category} *
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    {EXPENSE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {t.expenseCategories[cat]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.expenses.description} *
                </label>
                <input
                  type="text"
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t.expenses.amount} ({currency}) *
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={amount}
                    onChange={(e) => setAmount(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t.expenses.paymentMethod}
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    {PAYMENT_METHODS.map((pm) => (
                      <option key={pm} value={pm}>
                        {t.paymentMethods[pm]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.expenses.notes}
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-semibold text-white bg-[#0F2744] hover:bg-[#193B66] rounded-lg cursor-pointer"
                >
                  {t.common.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={t.expenses.deleteExpenseTitle}
        message={
          deleteTarget
            ? formatTemplate(t.expenses.deleteExpenseConfirm, { id: deleteTarget.id })
            : ''
        }
        confirmLabel={t.common.delete}
        cancelLabel={t.common.cancel}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteExpense(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
};
