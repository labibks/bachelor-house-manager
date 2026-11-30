
import { useEffect, useState, useCallback } from "react";

const Reports = () => {
  const getCurrentMonth = () => {
    const now = new Date();

    return `${now.getFullYear()}-${String(
      now.getMonth() + 1
    ).padStart(2, "0")}`;
  };

  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonth());
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  const fetchReport = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      setReport(null);

      const token =
        localStorage.getItem("token") ||
        sessionStorage.getItem("token");

      if (!token) {
        throw new Error("Please login again.");
      }

      const response = await fetch(
        `https://bachelor-house-manager.onrender.com/api/member/shared-summary?month=${selectedMonth}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to load monthly report.");
      }

      if (!data.summary) {
        throw new Error("Monthly report data not found.");
      }

      setReport(data.summary);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, [selectedMonth]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport, refreshKey]);

  const formatCurrency = (amount) =>
    `৳${Number(amount || 0).toLocaleString("en-BD")}`;

  const monthName = new Date(
    `${selectedMonth}-01T12:00:00`
  ).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  const summaryCards = [
    {
      title: "Total Income",
      amount: report?.totalIncome,
      description: "Total money collected",
      icon: "↗",
      color: "bg-emerald-50 text-emerald-600",
    },
    {
      title: "Total Expenses",
      amount: report?.totalExpense,
      description: "Monthly house expenses",
      icon: "↘",
      color: "bg-rose-50 text-rose-600",
    },
    {
      title: "Total Due",
      amount: report?.totalDue,
      description: "Pending member payments",
      icon: "৳",
      color: "bg-amber-50 text-amber-600",
    },
    {
      title: "Closing Balance",
      amount: report?.balance,
      description: "Income minus expenses",
      icon: "◈",
      color: "bg-blue-50 text-blue-600",
    },
  ];

  const expenseBreakdown = [
    {
      name: "House Rent",
      amount: Number(report?.houseRent || 0),
      color: "bg-blue-500",
    },
    {
      name: "Wi-Fi Bill",
      amount: Number(report?.wifi || 0),
      color: "bg-violet-500",
    },
    {
      name: "Electricity",
      amount: Number(report?.electricity || 0),
      color: "bg-amber-500",
    },
    {
      name: "Gas Bill",
      amount: Number(report?.gas || 0),
      color: "bg-emerald-500",
    },
    {
      name: "Other Expenses",
      amount: Number(report?.otherExpenses || 0),
      color: "bg-rose-500",
    },
  ];

  const totalExpenses = Number(report?.totalExpense || 0);
  const balance = Number(report?.balance || 0);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />
          <p className="mt-4 text-sm text-slate-500">
            Loading monthly report...
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="m-6 rounded-2xl border border-red-200 bg-white p-8 text-center">
        <div className="mb-3 text-4xl">⚠️</div>

        <h2 className="text-xl font-bold text-red-600">
          Unable to Load Report
        </h2>

        <p className="mt-2 text-sm text-slate-500">{error}</p>

        <button
          onClick={() => setRefreshKey((prev) => prev + 1)}
          className="mt-5 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-4 sm:p-6 lg:p-8">
      {/* Header */}
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-medium text-blue-600">
            FINANCIAL MANAGEMENT
          </p>

          <h1 className="mt-1 text-3xl font-bold text-slate-900">
            Financial Reports
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Complete overview of your house finances.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700 outline-none focus:border-blue-500"
          />

          <button
            onClick={() => setRefreshKey((prev) => prev + 1)}
            className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            ↻ Refresh
          </button>

          <button
            onClick={() => window.print()}
            className="rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-700"
          >
            ↓ Export Report
          </button>
        </div>
      </div>

      {/* Selected Month */}
      <div className="mb-6 rounded-2xl border border-blue-100 bg-blue-50 p-5">
        <p className="text-sm font-medium text-blue-600">
          REPORTING PERIOD
        </p>

        <h2 className="mt-1 text-xl font-bold text-slate-900">
          {monthName}
        </h2>
      </div>

      {/* Summary Cards */}
      <div className="mb-8 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {summaryCards.map((card) => (
          <div
            key={card.title}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-slate-500">
                {card.title}
              </p>

              <span
                className={`flex h-11 w-11 items-center justify-center rounded-xl text-xl font-bold ${card.color}`}
              >
                {card.icon}
              </span>
            </div>

            <h3 className="mt-5 text-2xl font-bold text-slate-900">
              {formatCurrency(card.amount)}
            </h3>

            <p className="mt-2 text-xs text-slate-400">
              {card.description}
            </p>
          </div>
        ))}
      </div>

      {/* Balance and Recharge */}
      <div className="mb-8 grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div className="rounded-2xl bg-slate-950 p-6 text-white xl:col-span-2">
          <p className="text-sm font-medium text-slate-400">
            MONTHLY FINANCIAL SUMMARY
          </p>

          <h2 className="mt-3 text-3xl font-bold">
            {formatCurrency(balance)}
          </h2>

          <p className="mt-2 text-sm text-slate-400">
            {balance >= 0
              ? "Your house has a positive balance this month."
              : "Your house has a financial deficit this month."}
          </p>

          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-3">
            <div>
              <p className="text-xs text-slate-400">
                Previous Balance
              </p>

              <p className="mt-2 text-lg font-bold">
                {formatCurrency(report?.previousBalance)}
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-400">
                Total Collection
              </p>

              <p className="mt-2 text-lg font-bold text-emerald-400">
                +{formatCurrency(report?.totalIncome)}
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-400">
                Total Expenses
              </p>

              <p className="mt-2 text-lg font-bold text-rose-400">
                -{formatCurrency(report?.totalExpense)}
              </p>
            </div>
          </div>
        </div>

        {/* Utility Recharge */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-lg font-bold text-slate-900">
            Utility Recharge
          </h3>

          <p className="mt-1 text-sm text-slate-500">
            Monthly utility expenses
          </p>

          <div className="mt-6 space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-lg text-amber-600">
                  ⚡
                </span>

                <div>
                  <p className="text-sm font-semibold text-slate-700">
                    Electricity
                  </p>

                  <p className="text-xs text-slate-400">
                    Total recharge
                  </p>
                </div>
              </div>

              <p className="font-bold text-slate-900">
                {formatCurrency(report?.electricityRecharge)}
              </p>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-lg text-orange-600">
                  🔥
                </span>

                <div>
                  <p className="text-sm font-semibold text-slate-700">
                    Gas
                  </p>

                  <p className="text-xs text-slate-400">
                    Total recharge
                  </p>
                </div>
              </div>

              <p className="font-bold text-slate-900">
                {formatCurrency(report?.gasRecharge)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Expense Breakdown */}
      <div className="mb-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-6">
          <h3 className="text-lg font-bold text-slate-900">
            Expense Breakdown
          </h3>

          <p className="mt-1 text-sm text-slate-500">
            Category-wise monthly expense distribution
          </p>
        </div>

        <div className="space-y-5">
          {expenseBreakdown.map((expense) => {
            const percentage =
              totalExpenses > 0
                ? (expense.amount / totalExpenses) * 100
                : 0;

            return (
              <div key={expense.name}>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <p className="text-sm font-medium text-slate-700">
                    {expense.name}
                  </p>

                  <div className="text-right">
                    <span className="text-sm font-bold text-slate-900">
                      {formatCurrency(expense.amount)}
                    </span>

                    <span className="ml-2 text-xs text-slate-400">
                      {percentage.toFixed(1)}%
                    </span>
                  </div>
                </div>

                <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full ${expense.color}`}
                    style={{
                      width: `${Math.min(percentage, 100)}%`,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Footer Note */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex items-start gap-3">
          <span className="text-xl">ⓘ</span>

          <div>
            <h3 className="text-sm font-bold text-slate-800">
              Report Information
            </h3>

            <p className="mt-1 text-sm leading-6 text-slate-500">
              This report displays actual monthly payment and
              expense records. It is read-only for members.
              Other members' individual payment histories are
              never displayed here.
            </p>

            <p className="mt-2 text-xs text-slate-400">
              Previous balance is currently not carried forward automatically.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Reports;
