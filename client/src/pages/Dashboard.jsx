
import { useCallback, useEffect, useState } from "react";
import ActivityCalendar from "../components/ActivityCalendar";

const getCurrentMonth = () => {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(new Date());

  const year = parts.find((part) => part.type === "year").value;
  const month = parts.find((part) => part.type === "month").value;

  return `${year}-${month}`;
};

const getSavedMonth = () => {
  const savedMonth = localStorage.getItem("activityCalendarMonth");

  if (savedMonth && /^\d{4}-(0[1-9]|1[0-2])$/.test(savedMonth)) {
    return savedMonth;
  }

  return getCurrentMonth();
};

const formatActivityDate = (date) => {
  if (!date) return "-";

  if (typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
    const [year, month, day] = date.split("-").map(Number);

    return new Date(year, month - 1, day).toLocaleDateString("en-GB");
  }

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "-";

  return parsedDate.toLocaleDateString("en-GB", {
    timeZone: "Asia/Dhaka",
  });
};

const getTransactionTimestamp = (transaction) => {
  const date = transaction.paymentDate || transaction.date;
  const timestamp = new Date(date).getTime();

  return Number.isNaN(timestamp) ? 0 : timestamp;
};

const Dashboard = () => {
  const [selectedMonth, setSelectedMonth] = useState(getSavedMonth);
  const [dashboard, setDashboard] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch dashboard and expenses
  useEffect(() => {
    const controller = new AbortController();

    const fetchDashboard = async () => {
      try {
        setLoading(true);
        setError("");

        const token =
          localStorage.getItem("token") ||
          sessionStorage.getItem("token");

        if (!token) {
          throw new Error("Please login again.");
        }

        const headers = {
          Authorization: `Bearer ${token}`,
        };

        const [dashboardResponse, expenseResponse] = await Promise.all([
          fetch(
            `https://bachelor-house-manager.onrender.com/api/admin/dashboard?month=${selectedMonth}`,
            {
              headers,
              signal: controller.signal,
            }
          ),

          fetch(
            `https://bachelor-house-manager.onrender.com/api/admin/expenses?month=${selectedMonth}`,
            {
              headers,
              signal: controller.signal,
            }
          ),
        ]);

        const dashboardData = await dashboardResponse.json();
        const expenseData = await expenseResponse.json();

        if (!dashboardResponse.ok) {
          throw new Error(
            dashboardData.message || "Dashboard data load failed"
          );
        }

        if (!expenseResponse.ok) {
          throw new Error(
            expenseData.message || "Expense data load failed"
          );
        }

        setDashboard(dashboardData);
        setExpenses(expenseData.expenses || []);
      } catch (err) {
        if (err.name === "AbortError") return;

        setError(err.message);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchDashboard();

    return () => controller.abort();
  }, [selectedMonth]);

  // Month change
  const handleMonthChange = useCallback((month) => {
    setSelectedMonth((previousMonth) => {
      if (previousMonth === month) return previousMonth;

      localStorage.setItem("activityCalendarMonth", month);
      return month;
    });
  }, []);

  const formatMoney = (amount = 0) =>
    `৳${Number(amount).toLocaleString("en-BD")}`;

  const formatMonth = (month) => {
    const [year, monthNumber] = month.split("-").map(Number);

    return new Date(year, monthNumber - 1, 1).toLocaleDateString(
      "en-US",
      {
        month: "long",
        year: "numeric",
      }
    );
  };

  if (loading && !dashboard) {
    return (
      <div className="flex min-h-[70vh] w-full items-center justify-center px-4">
        <div className="text-center">
          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />

          <p className="mt-4 text-sm font-medium text-slate-500">
            Loading dashboard...
          </p>
        </div>
      </div>
    );
  }

  if (error && !dashboard) {
    return (
      <div className="m-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-600 sm:m-5 sm:p-6">
        <h3 className="font-bold">Dashboard Error</h3>

        <p className="mt-2 break-words text-sm">{error}</p>

        <button
          onClick={() => window.location.reload()}
          className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white"
        >
          Please refresh the page
        </button>
      </div>
    );
  }

  const summary = dashboard?.summary || {};
  const recentPayments = dashboard?.recentPayments || [];

  // Combine payments and expenses
  const recentTransactions = [
    ...recentPayments.map((payment) => ({
      ...payment,
      transactionType: "Payment",
      transactionName: payment.memberName || "Member Payment",
      transactionDetails: payment.method || "Cash",
      transactionDate: payment.paymentDate,
      transactionMonth: payment.paymentMonth || selectedMonth,
    })),

    ...expenses.map((expense) => ({
      ...expense,
      transactionType: "Expense",
      transactionName: expense.category || "House Expense",
      transactionDetails: expense.description || "House Expense",
      transactionDate: expense.date,
      transactionMonth: expense.date?.slice(0, 7) || selectedMonth,
    })),
  ].sort(
    (a, b) =>
      getTransactionTimestamp(b) - getTransactionTimestamp(a)
  );

  const cards = [
    {
      title: "Expected Collection",
      amount: summary.expectedCollection,
      description: "Monthly member contributions",
      color: "from-blue-600 to-blue-800",
      textColor: "text-white",
      icon: "💰",
    },
    {
      title: "Monthly Expenses",
      amount: summary.monthlyExpenses,
      description: "Recorded house expenses",
      color: "bg-white",
      textColor: "text-slate-800",
      icon: "📊",
    },
    {
      title: "Total Due",
      amount: summary.monthlyDue,
      description: "Pending member payments",
      color: "bg-white",
      textColor: "text-red-500",
      icon: "⏳",
    },
    {
      title: "House Members",
      amount: summary.totalMembers || 0,
      description: `${summary.residentCount || 0} residents · ${summary.outsideMemberCount || 0} outside members`,
      color: "bg-white",
      textColor: "text-slate-800",
      icon: "👥",
    },
  ];

  return (
    <div className="min-h-screen w-full min-w-0 max-w-full overflow-x-hidden bg-slate-100 p-3 sm:p-6 lg:p-8">

      {/* Header */}
      <header className="mb-6 flex w-full min-w-0 flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:mb-8 sm:p-5">
        <div className="min-w-0 flex-1">
          <p className="text-sm text-slate-500">
            Welcome back, Admin 👋
          </p>

          <h2 className="mt-1 break-words text-xl font-bold text-slate-800 sm:text-2xl">
            Dashboard Overview
          </h2>

          <p className="mt-1 break-words text-xs text-slate-400 sm:text-sm">
            Manage your house finances and activities.
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          <div className="hidden text-right sm:block">
            <p className="font-semibold text-slate-800">Admin</p>
            <p className="text-xs text-slate-500">Administrator</p>
          </div>

          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-blue-100 text-lg font-bold text-blue-700 ring-4 ring-blue-50 sm:h-12 sm:w-12">
            A
          </div>
        </div>
      </header>

      {/* Summary Cards */}
      <section className="mb-6 grid w-full min-w-0 max-w-full grid-cols-1 gap-4 sm:mb-8 sm:grid-cols-2 sm:gap-5 xl:grid-cols-4">
        {cards.map((card) => (
          <div
            key={card.title}
            className={`w-full min-w-0 rounded-2xl border border-slate-200 p-4 shadow-sm sm:p-6 ${
              card.color.startsWith("from-")
                ? `bg-gradient-to-br ${card.color} shadow-blue-200`
                : card.color
            }`}
          >
            <div className="flex min-w-0 items-center justify-between gap-2">
              <p
                className={`min-w-0 break-words text-sm font-medium ${
                  card.textColor === "text-white"
                    ? "text-blue-100"
                    : "text-slate-500"
                }`}
              >
                {card.title}
              </p>

              <span className="shrink-0 text-xl sm:text-2xl">
                {card.icon}
              </span>
            </div>

            <h3
              className={`mt-4 break-words text-2xl font-extrabold sm:mt-5 sm:text-3xl ${card.textColor}`}
            >
              {card.title === "House Members"
                ? card.amount
                : formatMoney(card.amount)}
            </h3>

            <p
              className={`mt-3 break-words text-xs ${
                card.textColor === "text-white"
                  ? "text-blue-100"
                  : "text-slate-400"
              }`}
            >
              {card.description}
            </p>
          </div>
        ))}
      </section>

      {/* Finance Overview */}
      <section className="mb-6 grid w-full min-w-0 max-w-full grid-cols-1 gap-5 sm:mb-8 sm:gap-6 xl:grid-cols-3">

        {/* Monthly Finance */}
        <div className="w-full min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6 xl:col-span-2">
          <div className="mb-6 flex min-w-0 flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <h3 className="break-words text-lg font-bold text-slate-800">
                Monthly Finance Overview
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                Selected month's financial summary
              </p>
            </div>

            <span className="shrink-0 rounded-lg bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-600">
              {formatMonth(selectedMonth)}
            </span>
          </div>

          <div className="min-w-0 space-y-6">

            {/* Expected Collection */}
            <div className="min-w-0">
              <div className="mb-2 flex min-w-0 items-center justify-between gap-2 text-xs sm:text-sm">
                <span className="min-w-0 break-words font-medium text-slate-600">
                  Expected Collection
                </span>

                <span className="shrink-0 font-bold text-slate-800">
                  {formatMoney(summary.expectedCollection)}
                </span>
              </div>

              <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-3 rounded-full bg-blue-600 transition-all"
                  style={{
                    width: `${
                      summary.expectedCollection
                        ? Math.min(
                            100,
                            (summary.monthlyPaid /
                              summary.expectedCollection) *
                              100
                          )
                        : 0
                    }%`,
                  }}
                />
              </div>
            </div>

            {/* Total Collection */}
            <div className="min-w-0">
              <div className="mb-2 flex min-w-0 items-center justify-between gap-2 text-xs sm:text-sm">
                <span className="min-w-0 break-words font-medium text-slate-600">
                  Total Collection
                </span>

                <span className="shrink-0 font-bold text-green-600">
                  {formatMoney(summary.monthlyPaid)}
                </span>
              </div>

              <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-3 rounded-full bg-green-500 transition-all"
                  style={{
                    width: `${
                      summary.expectedCollection
                        ? Math.min(
                            100,
                            (summary.monthlyPaid /
                              summary.expectedCollection) *
                              100
                          )
                        : 0
                    }%`,
                  }}
                />
              </div>
            </div>

            {/* Remaining Due */}
            <div className="min-w-0">
              <div className="mb-2 flex min-w-0 items-center justify-between gap-2 text-xs sm:text-sm">
                <span className="min-w-0 break-words font-medium text-slate-600">
                  Remaining Due
                </span>

                <span className="shrink-0 font-bold text-red-500">
                  {formatMoney(summary.monthlyDue)}
                </span>
              </div>

              <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-3 rounded-full bg-red-500 transition-all"
                  style={{
                    width: `${
                      summary.expectedCollection
                        ? Math.min(
                            100,
                            (summary.monthlyDue /
                              summary.expectedCollection) *
                              100
                          )
                        : 0
                    }%`,
                  }}
                />
              </div>
            </div>
          </div>

          {/* Received and Due */}
          <div className="mt-8 grid min-w-0 grid-cols-1 gap-4 border-t border-slate-100 pt-6 sm:grid-cols-2">
            <div className="min-w-0 rounded-xl bg-green-50 p-4">
              <p className="text-sm text-green-700">Total Received</p>

              <p className="mt-2 break-words text-xl font-bold text-green-700 sm:text-2xl">
                {formatMoney(summary.monthlyPaid)}
              </p>
            </div>

            <div className="min-w-0 rounded-xl bg-red-50 p-4">
              <p className="text-sm text-red-700">Outstanding Due</p>

              <p className="mt-2 break-words text-xl font-bold text-red-600 sm:text-2xl">
                {formatMoney(summary.monthlyDue)}
              </p>
            </div>
          </div>
        </div>

        {/* House Statistics */}
        <div className="w-full min-w-0 rounded-2xl bg-slate-950 p-4 text-white shadow-lg sm:p-6">
          <h3 className="text-lg font-bold">House Statistics</h3>

          <p className="mt-1 text-sm text-slate-400">
            Current member overview
          </p>

          <div className="mt-7 min-w-0 space-y-4">

            {/* Residents */}
            <div className="min-w-0 rounded-xl border border-slate-800 bg-slate-900 p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm text-slate-300">Residents</span>
                <span className="shrink-0 text-xl">🏠</span>
              </div>

              <p className="mt-3 text-3xl font-bold">
                {summary.residentCount || 0}
              </p>

              <p className="mt-1 text-xs text-slate-500">
                Including house admin
              </p>
            </div>

            {/* Outside Members */}
            <div className="min-w-0 rounded-xl border border-slate-800 bg-slate-900 p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm text-slate-300">
                  Outside Members
                </span>

                <span className="shrink-0 text-xl">👤</span>
              </div>

              <p className="mt-3 text-3xl font-bold">
                {summary.outsideMemberCount || 0}
              </p>

              <p className="mt-1 text-xs text-slate-500">
                External house members
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Activity Calendar */}
      <section className="w-full min-w-0 max-w-full overflow-x-auto">
        <ActivityCalendar
          selectedMonth={selectedMonth}
          onMonthChange={handleMonthChange}
        />
      </section>

      {/* Loading Message */}
      {loading && (
        <p className="mt-3 text-center text-xs text-slate-400">
          Updating monthly summary...
        </p>
      )}

      {/* Error Message */}
      {error && (
        <p className="mt-3 break-words rounded-lg bg-red-50 p-3 text-sm text-red-600">
          {error}
        </p>
      )}

      {/* Recent Transactions */}
      <section className="mt-6 w-full min-w-0 max-w-full rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:mt-8 sm:p-6">
        <div className="mb-6 min-w-0">
          <h3 className="text-lg font-bold text-slate-800">
            Recent Transactions
          </h3>

          <p className="mt-1 break-words text-sm text-slate-500">
            All payments and expenses for {formatMonth(selectedMonth)}
          </p>
        </div>

        <div className="w-full min-w-0 max-w-full overflow-x-auto">
          <table className="w-full min-w-[650px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-slate-500">
                <th className="px-4 py-4 font-medium">Transaction</th>
                <th className="px-4 py-4 font-medium">Amount</th>
                <th className="px-4 py-4 font-medium">Type</th>
                <th className="px-4 py-4 font-medium">Details</th>
                <th className="px-4 py-4 font-medium">Month</th>
                <th className="px-4 py-4 font-medium">Date</th>
              </tr>
            </thead>

            <tbody>
              {recentTransactions.length > 0 ? (
                recentTransactions.map((transaction) => (
                  <tr
                    key={`${transaction.transactionType}-${transaction._id}`}
                    className="border-b border-slate-50 transition hover:bg-slate-50"
                  >
                    <td className="max-w-[180px] break-words px-4 py-4 font-semibold text-slate-700">
                      {transaction.transactionName}
                    </td>

                    <td
                      className={`whitespace-nowrap px-4 py-4 font-bold ${
                        transaction.transactionType === "Payment"
                          ? "text-green-600"
                          : "text-red-600"
                      }`}
                    >
                      {formatMoney(transaction.amount)}
                    </td>

                    <td className="px-4 py-4">
                      <span
                        className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${
                          transaction.transactionType === "Payment"
                            ? "bg-green-50 text-green-700"
                            : "bg-red-50 text-red-700"
                        }`}
                      >
                        {transaction.transactionType}
                      </span>
                    </td>

                    <td className="max-w-[180px] break-words px-4 py-4 text-slate-600">
                      {transaction.transactionDetails}
                    </td>

                    <td className="whitespace-nowrap px-4 py-4 text-slate-600">
                      {transaction.transactionMonth || "-"}
                    </td>

                    <td className="whitespace-nowrap px-4 py-4 text-slate-600">
                      {formatActivityDate(transaction.transactionDate)}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan="6"
                    className="px-4 py-10 text-center text-slate-400"
                  >
                    No transactions available for this month.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-8 break-words pb-4 text-center text-xs text-slate-400">
        Bachelor House Manager © 2026. All rights reserved.
      </footer>
    </div>
  );
};

export default Dashboard;
