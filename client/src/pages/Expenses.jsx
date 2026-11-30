
import { useEffect, useMemo, useState } from "react";

const API_URL = "https://bachelor-house-manager.onrender.com";
const MONTH_STORAGE_KEY = "expensesSelectedMonth";

const initialCategories = [
  {
    name: "House Rent",
    description: "Monthly house rental",
    icon: "⌂",
    color: "blue",
  },
  {
    name: "Wi-Fi Bill",
    description: "Internet connection",
    icon: "◎",
    color: "violet",
  },
  {
    name: "Electricity",
    description: "Electricity recharge",
    icon: "ϟ",
    color: "amber",
  },
  {
    name: "Gas Bill",
    description: "Gas recharge",
    icon: "♨",
    color: "orange",
  },
  {
    name: "Other Expenses",
    description: "Additional house costs",
    icon: "＋",
    color: "emerald",
  },
];

const formatCurrency = (amount) =>
  `৳${Number(amount || 0).toLocaleString("en-IN")}`;

const getToday = () => {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const get = (type) => parts.find((part) => part.type === type).value;

  return `${get("year")}-${get("month")}-${get("day")}`;
};

const getCurrentMonth = () => getToday().slice(0, 7);

const getSavedMonth = () => {
  const savedMonth = localStorage.getItem(MONTH_STORAGE_KEY);

  if (savedMonth && /^\d{4}-\d{2}$/.test(savedMonth)) {
    return savedMonth;
  }

  return getCurrentMonth();
};

const Expenses = () => {
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);

  // Remember selected month after refresh
  const [selectedMonth, setSelectedMonth] = useState(getSavedMonth);

  const [formData, setFormData] = useState({
    category: "Electricity",
    amount: "",
    date: getToday(),
    description: "",
  });

  const getToken = () =>
    localStorage.getItem("token") ||
    sessionStorage.getItem("token");

  // Save selected month in localStorage
  useEffect(() => {
    localStorage.setItem(MONTH_STORAGE_KEY, selectedMonth);
  }, [selectedMonth]);

  // Load expenses from MongoDB
  const fetchExpenses = async () => {
    try {
      setLoading(true);
      setError("");

      const token = getToken();

      if (!token) {
        throw new Error("Login session not found. Please login again.");
      }

      const response = await fetch(
        `${API_URL}/api/admin/expenses?month=${selectedMonth}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not load expenses.");
      }

      setExpenses(data.expenses || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Fetch expenses whenever selected month changes
  useEffect(() => {
    fetchExpenses();
  }, [selectedMonth]);

  // Selected month's expenses
  const monthlyExpenses = useMemo(
    () =>
      expenses.filter(
        (expense) => expense.date?.slice(0, 7) === selectedMonth,
      ),
    [expenses, selectedMonth],
  );

  // Category totals
  const expenseCategories = useMemo(
    () =>
      initialCategories.map((category) => {
        const amount = monthlyExpenses
          .filter((expense) => expense.category === category.name)
          .reduce(
            (total, expense) => total + Number(expense.amount || 0),
            0,
          );

        return {
          ...category,
          amount,
        };
      }),
    [monthlyExpenses],
  );

  const totalExpenses = monthlyExpenses.reduce(
    (total, expense) => total + Number(expense.amount || 0),
    0,
  );

  const utilityExpenses = monthlyExpenses.filter(
    (expense) =>
      expense.category === "Electricity" ||
      expense.category === "Gas Bill",
  );

  const totalUtilityRecharge = utilityExpenses.reduce(
    (total, expense) => total + Number(expense.amount || 0),
    0,
  );

  const getColorClasses = (color) => {
    const colors = {
      blue: "bg-blue-50 text-blue-600",
      violet: "bg-violet-50 text-violet-600",
      amber: "bg-amber-50 text-amber-600",
      orange: "bg-orange-50 text-orange-600",
      emerald: "bg-emerald-50 text-emerald-600",
    };

    return colors[color];
  };

  const handleInputChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const openAddModal = () => {
    setError("");
    setSuccess("");
    setEditingExpense(null);

    setFormData({
      category: "Electricity",
      amount: "",
      date: getToday(),
      description: "",
    });

    setIsModalOpen(true);
  };

  const openEditModal = (expense) => {
    setError("");
    setSuccess("");
    setEditingExpense(expense);

    setFormData({
      category: expense.category,
      amount: String(expense.amount),
      date: expense.date,
      description: expense.description || "",
    });

    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingExpense(null);
  };

  // Add or update expense in MongoDB
  const handleSaveExpense = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    const amount = Number(formData.amount);

    if (!Number.isInteger(amount) || amount <= 0) {
      setError("Please enter a valid amount.");
      return;
    }

    if (!formData.date) {
      setError("Please select an expense date.");
      return;
    }

    try {
      setSaving(true);

      const token = getToken();

      if (!token) {
        throw new Error("Login session not found. Please login again.");
      }

      const expenseData = {
        category: formData.category,
        amount,
        date: formData.date,
        description:
          formData.description.trim() ||
          (formData.category === "Electricity"
            ? "Electricity recharge"
            : formData.category === "Gas Bill"
              ? "Gas recharge"
              : "Additional house expense"),
      };

      const isEditing = Boolean(editingExpense);

      const url = isEditing
        ? `${API_URL}/api/admin/expenses/${editingExpense._id}`
        : `${API_URL}/api/admin/expenses`;

      const response = await fetch(url, {
        method: isEditing ? "PATCH" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(expenseData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Expense could not be saved.");
      }

      const expenseMonth = formData.date.slice(0, 7);

      setSelectedMonth(expenseMonth);

      // Save the selected month immediately
      localStorage.setItem(MONTH_STORAGE_KEY, expenseMonth);

      setSuccess(
        isEditing
          ? "Expense updated successfully."
          : "Expense recorded successfully.",
      );

      closeModal();

      // Reload saved records if the selected month is unchanged
      if (expenseMonth === selectedMonth) {
        await fetchExpenses();
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  // Delete expense from MongoDB
  const handleDeleteExpense = async (id) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this expense?",
    );

    if (!confirmDelete) return;

    try {
      setError("");
      setSuccess("");

      const token = getToken();

      if (!token) {
        throw new Error("Login session not found. Please login again.");
      }

      const response = await fetch(
        `${API_URL}/api/admin/expenses/${id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Expense could not be deleted.");
      }

      setSuccess("Expense deleted successfully.");

      await fetchExpenses();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="min-h-screen bg-[#f5f7fb] p-5 sm:p-8">
      {/* Header */}
      <header className="mb-8 flex flex-wrap items-center justify-between gap-5">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm text-slate-400">
            <span>House Management</span>
            <span>/</span>
            <span className="font-semibold text-blue-600">Expenses</span>
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
            Expenses
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Monitor your house spending and manage monthly costs.
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-blue-200 transition hover:-translate-y-0.5 hover:bg-blue-700"
        >
          <span className="text-lg">＋</span>
          Add New Expense
        </button>
      </header>

      {/* Error and Success */}
      {error && (
        <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600">
          {error}
        </div>
      )}

      {success && (
        <div className="mb-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
          {success}
        </div>
      )}

      {/* Month Filter */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
        <div>
          <h3 className="font-bold text-slate-800">
            Monthly Expense Report
          </h3>
          <p className="mt-1 text-xs text-slate-400">
            Select a month to view its expenses.
          </p>
        </div>

        <input
          type="month"
          value={selectedMonth}
          onChange={(event) => setSelectedMonth(event.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-700 outline-none focus:border-blue-500"
        />
      </div>

      {/* Overview Cards */}
      <section className="mb-8 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
        <div className="relative overflow-hidden rounded-2xl bg-slate-950 p-6 text-white shadow-xl shadow-slate-200">
          <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-blue-500/20 blur-2xl" />

          <div className="relative flex items-start justify-between">
            <div>
              <p className="text-sm font-medium text-slate-400">
                Total Expenses
              </p>

              <h2 className="mt-4 text-3xl font-extrabold">
                {formatCurrency(totalExpenses)}
              </h2>

              <p className="mt-3 text-xs text-slate-400">
                Current monthly recorded costs
              </p>
            </div>

            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/10 text-2xl text-blue-300">
              ৳
            </div>
          </div>

          <div className="relative mt-6 flex items-center gap-2 border-t border-white/10 pt-4">
            <span className="h-2 w-2 rounded-full bg-blue-400" />
            <span className="text-xs text-slate-400">
              Monthly expense overview
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:shadow-md">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">
                Expense Categories
              </p>

              <h2 className="mt-4 text-3xl font-extrabold text-slate-900">
                {expenseCategories.length}
              </h2>

              <p className="mt-3 text-xs text-slate-400">
                Available spending categories
              </p>
            </div>

            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-violet-50 text-xl text-violet-600">
              ▦
            </div>
          </div>

          <div className="mt-6 flex items-center gap-2 border-t border-slate-100 pt-4">
            <span className="text-xs font-semibold text-violet-600">
              5 Categories
            </span>
            <span className="text-xs text-slate-400">
              configured for this house
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:shadow-md">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">
                Utility Recharges
              </p>

              <h2 className="mt-4 text-3xl font-extrabold text-slate-900">
                {formatCurrency(totalUtilityRecharge)}
              </h2>

              <p className="mt-3 text-xs text-slate-400">
                Electricity + Gas recharge total
              </p>
            </div>

            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-xl text-amber-600">
              ϟ
            </div>
          </div>

          <div className="mt-6 flex items-center gap-2 border-t border-slate-100 pt-4">
            <span className="text-xs font-semibold text-amber-600">
              {utilityExpenses.length} Recharges
            </span>
            <span className="text-xs text-slate-400">
              this month
            </span>
          </div>
        </div>
      </section>

      {/* Expense Breakdown */}
      <section className="mb-8">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900">
              Expense Breakdown
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Overview of your house spending categories.
            </p>
          </div>

          <span className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-500">
            Monthly Overview
          </span>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {expenseCategories.map((expense) => {
            const percentage =
              totalExpenses > 0
                ? Math.round((expense.amount / totalExpenses) * 100)
                : 0;

            return (
              <div
                key={expense.name}
                className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg hover:shadow-slate-200/60"
              >
                <div className="flex items-center justify-between">
                  <div
                    className={`flex h-12 w-12 items-center justify-center rounded-xl text-2xl font-bold ${getColorClasses(expense.color)}`}
                  >
                    {expense.icon}
                  </div>

                  <span className="rounded-lg bg-slate-50 px-3 py-1.5 text-[11px] font-semibold text-slate-400">
                    MONTHLY
                  </span>
                </div>

                <div className="mt-6">
                  <p className="text-sm font-semibold text-slate-500">
                    {expense.name}
                  </p>

                  <h3 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900">
                    {formatCurrency(expense.amount)}
                  </h3>

                  <p className="mt-1 text-xs text-slate-400">
                    {expense.description}
                  </p>
                </div>

                <div className="mt-6 border-t border-slate-100 pt-4">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs text-slate-400">
                      Expense share
                    </span>

                    <span className="text-xs font-bold text-slate-600">
                      {percentage}%
                    </span>
                  </div>

                  <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-blue-500 transition-all"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Utility Recharge History */}
      <section className="mb-8 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 p-6">
          <h2 className="text-xl font-bold text-slate-900">
            Utility Recharge History
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Electricity and gas recharge records for the selected month.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
          {["Electricity", "Gas Bill"].map((category) => {
            const records = monthlyExpenses.filter(
              (expense) => expense.category === category,
            );

            const amount = records.reduce(
              (total, expense) => total + Number(expense.amount || 0),
              0,
            );

            return (
              <div
                key={category}
                className="rounded-xl border border-slate-100 bg-slate-50 p-5"
              >
                <p className="text-sm font-semibold text-slate-500">
                  {category === "Gas Bill"
                    ? "Gas Recharge"
                    : "Electricity Recharge"}
                </p>
                <h3 className="mt-2 text-2xl font-extrabold text-slate-900">
                  {formatCurrency(amount)}
                </h3>
                <p className="mt-1 text-xs text-slate-400">
                  {records.length} recharge transactions
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Expense History */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 p-6">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900">
              Recent Expenses
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Track, edit and review all recorded transactions.
            </p>
          </div>

          <span className="rounded-xl bg-blue-50 px-4 py-2.5 text-sm font-semibold text-blue-600">
            {monthlyExpenses.length} Transactions
          </span>
        </div>

        {loading ? (
          <div className="py-16 text-center text-sm text-slate-400">
            Loading expenses...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-slate-50">
                <tr className="text-xs uppercase tracking-wider text-slate-400">
                  <th className="px-6 py-4 font-semibold">Category</th>
                  <th className="px-6 py-4 font-semibold">Description</th>
                  <th className="px-6 py-4 font-semibold">Amount</th>
                  <th className="px-6 py-4 font-semibold">Date</th>
                  <th className="px-6 py-4 font-semibold">Status</th>
                  <th className="px-6 py-4 text-right font-semibold">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody>
                {monthlyExpenses.length > 0 ? (
                  monthlyExpenses.map((expense) => (
                    <tr
                      key={expense._id}
                      className="border-t border-slate-100 transition hover:bg-slate-50"
                    >
                      <td className="px-6 py-4 font-semibold text-slate-700">
                        {expense.category}
                      </td>

                      <td className="px-6 py-4 text-slate-500">
                        {expense.description}
                      </td>

                      <td className="px-6 py-4 font-bold text-slate-800">
                        {formatCurrency(expense.amount)}
                      </td>

                      <td className="px-6 py-4 text-slate-500">
                        {expense.date}
                      </td>

                      <td className="px-6 py-4">
                        <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-600">
                          Recorded
                        </span>
                      </td>

                      <td className="px-6 py-4">
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => openEditModal(expense)}
                            className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-600 transition hover:bg-blue-100"
                          >
                            Edit
                          </button>

                          <button
                            onClick={() => handleDeleteExpense(expense._id)}
                            className="rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-100"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="6" className="px-6 py-16 text-center">
                      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-50 text-3xl text-slate-300">
                        ▤
                      </div>

                      <h3 className="mt-4 font-bold text-slate-700">
                        No expenses recorded yet
                      </h3>

                      <p className="mt-2 text-sm text-slate-400">
                        Your expense transactions will appear here.
                      </p>

                      <p className="mt-1 text-xs text-slate-400">
                        Start by adding your first expense.
                      </p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Add / Edit Expense Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="my-auto w-full max-w-lg rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 p-6">
              <div>
                <h2 className="text-xl font-extrabold text-slate-900">
                  {editingExpense ? "Edit Expense" : "Add New Expense"}
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Record a house expense or utility recharge.
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-xl text-slate-500 transition hover:bg-red-50 hover:text-red-500"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSaveExpense} className="space-y-5 p-6">
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Expense Category
                </label>

                <select
                  name="category"
                  value={formData.category}
                  onChange={handleInputChange}
                  required
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                >
                  <option value="House Rent">House Rent</option>
                  <option value="Wi-Fi Bill">Wi-Fi Bill</option>
                  <option value="Electricity">Electricity Recharge</option>
                  <option value="Gas Bill">Gas Recharge</option>
                  <option value="Other Expenses">Other Expenses</option>
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Amount (BDT)
                </label>

                <input
                  type="number"
                  name="amount"
                  value={formData.amount}
                  onChange={handleInputChange}
                  placeholder="Enter amount"
                  min="1"
                  step="1"
                  required
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Expense Date
                </label>

                <input
                  type="date"
                  name="date"
                  value={formData.date}
                  onChange={handleInputChange}
                  required
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Description
                  <span className="ml-1 font-normal text-slate-400">
                    (Optional)
                  </span>
                </label>

                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  rows="3"
                  placeholder="Write a short description..."
                  className="w-full resize-none rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                />
              </div>

              <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-blue-200 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving
                    ? "Saving..."
                    : editingExpense
                      ? "Update Expense"
                      : "Save Expense"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Expenses;
