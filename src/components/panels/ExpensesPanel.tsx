import { useState } from 'react';
import { IndianRupee, Plus, Trash2 } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { getTodayDateKey } from '../../lib/careStore';
import type { ExpenseCategory, MedicalExpense } from '../../types/care';

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Doctor Consultation',
  'Medicines',
  'Diagnostic Tests',
  'Hospitalization',
  'Surgery',
  'Physiotherapy',
  'Spectacles',
  'Hearing Aids',
  'Medical Equipment',
  'Health Insurance',
  'Other',
];

interface ExpensesPanelProps {
  expenses: MedicalExpense[];
  canEdit: boolean;
  canDelete: boolean;
  currentUid: string;
  onAddExpense: (
    entry: Omit<MedicalExpense, 'id' | 'seniorId' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  onUpdateReimbursement: (
    expenseId: string,
    status: MedicalExpense['reimbursementStatus']
  ) => Promise<void>;
  onRemoveExpense?: (id: string) => Promise<void>;
}

function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export function ExpensesPanel({
  expenses,
  canEdit,
  canDelete,
  currentUid,
  onAddExpense,
  onUpdateReimbursement,
  onRemoveExpense,
}: ExpensesPanelProps) {
  const today = getTodayDateKey();
  const [showAdd, setShowAdd] = useState(false);

  const [expenseDate, setExpenseDate] = useState(today);
  const [category, setCategory] = useState<ExpenseCategory>('Medicines');
  const [amountInr, setAmountInr] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<MedicalExpense['paymentMethod']>('UPI');
  const [paidBy, setPaidBy] = useState<MedicalExpense['paidBy']>('Self');
  const [reimbursementStatus, setReimbursementStatus] =
    useState<MedicalExpense['reimbursementStatus']>('Not Claimed');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const currentMonthPrefix = today.slice(0, 7);
  const currentYearPrefix = today.slice(0, 4);

  const monthlyTotal = expenses
    .filter((e) => e.expenseDate.startsWith(currentMonthPrefix))
    .reduce((sum, e) => sum + e.amountInr, 0);
  const annualTotal = expenses
    .filter((e) => e.expenseDate.startsWith(currentYearPrefix))
    .reduce((sum, e) => sum + e.amountInr, 0);
  const reimbursedTotal = expenses
    .filter((e) => e.reimbursementStatus === 'Reimbursed')
    .reduce((sum, e) => sum + e.amountInr, 0);
  const pendingClaimTotal = expenses
    .filter((e) => e.reimbursementStatus === 'Pending')
    .reduce((sum, e) => sum + e.amountInr, 0);

  const categoryMap = new Map<string, number>();
  for (const exp of expenses) {
    categoryMap.set(exp.category, (categoryMap.get(exp.category) || 0) + exp.amountInr);
  }
  const chartData = Array.from(categoryMap.entries())
    .map(([name, total]) => ({ name: name.split(' ')[0], fullName: name, total }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 6);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(amountInr);
    if (!Number.isFinite(numeric) || numeric <= 0) return;
    setSaving(true);
    try {
      await onAddExpense({
        expenseDate,
        category,
        amountInr: Math.round(numeric),
        paymentMethod,
        paidBy,
        reimbursementStatus,
        notes: notes.trim() || undefined,
        recordedByUid: currentUid,
      });
      setAmountInr('');
      setNotes('');
      setShowAdd(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1F1B24]">
            Medical Expenses (₹)
          </h1>
          <p className="text-[#5B5366] text-base">
            Track bills, medicines, insurance claims, and reimbursements clearly.
          </p>
        </div>
        {canEdit && (
          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="inline-flex items-center gap-2 min-h-[48px] px-5 rounded-xl bg-[#6A1B9A] text-white font-semibold hover:bg-[#53147A]"
          >
            <Plus className="w-5 h-5" />
            {showAdd ? 'Close Form' : 'Add Expense'}
          </button>
        )}
      </div>

      {/* 4 Summary Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E5DFEC] rounded-2xl p-4">
          <p className="text-xs text-[#5B5366]">This Month</p>
          <p className="font-mono-num text-2xl font-bold text-[#6A1B9A] mt-1">
            {formatInr(monthlyTotal)}
          </p>
        </div>
        <div className="bg-white border border-[#E5DFEC] rounded-2xl p-4">
          <p className="text-xs text-[#5B5366]">This Year ({currentYearPrefix})</p>
          <p className="font-mono-num text-2xl font-bold text-[#1F1B24] mt-1">
            {formatInr(annualTotal)}
          </p>
        </div>
        <div className="bg-white border border-[#E5DFEC] rounded-2xl p-4">
          <p className="text-xs text-[#5B5366]">Reimbursed</p>
          <p className="font-mono-num text-2xl font-bold text-[#00897B] mt-1">
            {formatInr(reimbursedTotal)}
          </p>
        </div>
        <div className="bg-white border border-[#E5DFEC] rounded-2xl p-4">
          <p className="text-xs text-[#5B5366]">Pending Claim</p>
          <p className="font-mono-num text-2xl font-bold text-[#9E7C14] mt-1">
            {formatInr(pendingClaimTotal)}
          </p>
        </div>
      </div>

      {showAdd && canEdit && (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-[#E5DFEC] rounded-2xl p-6 space-y-4"
        >
          <h2 className="font-display text-lg font-bold text-[#1F1B24]">Record Medical Expense</h2>
          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Date</label>
              <input
                type="date"
                value={expenseDate}
                onChange={(e) => setExpenseDate(e.target.value)}
                className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5DFEC]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5DFEC] bg-white"
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Amount (₹) *</label>
              <input
                type="number"
                required
                min={1}
                value={amountInr}
                onChange={(e) => setAmountInr(e.target.value)}
                placeholder="e.g. 1250"
                className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5DFEC] font-mono-num"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Payment Method</label>
              <select
                value={paymentMethod}
                onChange={(e) =>
                  setPaymentMethod(e.target.value as MedicalExpense['paymentMethod'])
                }
                className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5DFEC] bg-white"
              >
                {['UPI', 'Cash', 'Card', 'Bank Transfer', 'Insurance'].map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Paid By</label>
              <select
                value={paidBy}
                onChange={(e) => setPaidBy(e.target.value as MedicalExpense['paidBy'])}
                className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5DFEC] bg-white"
              >
                <option value="Self">Self</option>
                <option value="Family Member">Family Member</option>
                <option value="Insurance">Insurance</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Reimbursement Status</label>
              <select
                value={reimbursementStatus}
                onChange={(e) =>
                  setReimbursementStatus(
                    e.target.value as MedicalExpense['reimbursementStatus']
                  )
                }
                className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5DFEC] bg-white"
              >
                <option value="Not Claimed">Not Claimed</option>
                <option value="Pending">Pending</option>
                <option value="Reimbursed">Reimbursed</option>
              </select>
            </div>
            <div className="sm:col-span-3">
              <label className="block text-sm font-medium mb-1">Notes (Optional)</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Monthly eye drops + BP tablets"
                className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5DFEC]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="min-h-[46px] px-6 rounded-xl bg-[#6A1B9A] text-white font-semibold"
          >
            {saving ? 'Saving...' : 'Save Expense'}
          </button>
        </form>
      )}

      {/* Category Chart */}
      {chartData.length > 0 && (
        <div className="bg-white border border-[#E5DFEC] rounded-2xl p-6 space-y-3">
          <h2 className="font-display text-lg font-bold text-[#1F1B24]">
            Spending by Category (₹)
          </h2>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5DFEC" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip formatter={(val: unknown) => formatInr(Number(val) || 0)} />
                <Bar dataKey="total" name="Amount (₹)" fill="#00897B" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Expense List */}
      <div className="bg-white border border-[#E5DFEC] rounded-2xl p-6 space-y-3">
        <h2 className="font-display text-lg font-bold text-[#1F1B24]">Recorded Bills</h2>
        {expenses.length === 0 ? (
          <div className="text-center py-6 text-[#5B5366]">
            <IndianRupee className="w-7 h-7 mx-auto mb-1 text-[#6A1B9A]/50" />
            <p>No medical expenses recorded yet.</p>
          </div>
        ) : (
          <div className="divide-y divide-[#E5DFEC]">
            {expenses.map((exp) => (
              <div
                key={exp.id}
                className="py-3.5 flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <p className="font-semibold text-[#1F1B24]">
                    {exp.category} ·{' '}
                    <span className="font-mono-num text-[#6A1B9A]">{formatInr(exp.amountInr)}</span>
                  </p>
                  <p className="text-xs text-[#5B5366]">
                    {exp.expenseDate} · {exp.paymentMethod} · Paid by {exp.paidBy}
                    {exp.notes ? ` · ${exp.notes}` : ''}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {canEdit ? (
                    <select
                      value={exp.reimbursementStatus}
                      onChange={(e) =>
                        onUpdateReimbursement(
                          exp.id,
                          e.target.value as MedicalExpense['reimbursementStatus']
                        )
                      }
                      aria-label="Update reimbursement status"
                      className="min-h-[38px] px-3 rounded-lg border border-[#E5DFEC] bg-[#FAF9F6] text-xs font-semibold"
                    >
                      <option value="Not Claimed">Not Claimed</option>
                      <option value="Pending">Pending</option>
                      <option value="Reimbursed">Reimbursed</option>
                    </select>
                  ) : (
                    <span className="px-2.5 py-1 rounded-lg bg-[#FAF9F6] border border-[#E5DFEC] text-xs font-semibold">
                      {exp.reimbursementStatus}
                    </span>
                  )}

                  {canDelete && onRemoveExpense && (
                    <button
                      type="button"
                      onClick={() => onRemoveExpense(exp.id)}
                      aria-label="Delete expense"
                      className="min-w-[38px] min-h-[38px] rounded-lg border border-[#E5DFEC] flex items-center justify-center text-[#D32F2F]"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
