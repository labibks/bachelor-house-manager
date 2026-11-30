
import { useEffect, useState } from "react";

const MemberDashboard = () => {
  const [profile, setProfile] = useState(null);
  const [paymentSummary, setPaymentSummary] = useState(null);
  const [monthlyBreakdown, setMonthlyBreakdown] = useState([]);
  const [sharedSummary, setSharedSummary] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [monthLoading, setMonthLoading] = useState(false);

  const getCurrentMonth = () => {
    const date = new Date();

    return [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, "0"),
    ].join("-");
  };

  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonth);

  const currentMonthKey = getCurrentMonth();

  const formattedDate = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const formatMoney = (amount) =>
    `৳${Number(amount || 0).toLocaleString("en-BD")}`;

  const formatMonth = (month) => {
    if (!month) return "Unknown Month";

    const [year, monthNumber] = month.split("-");
    const date = new Date(Number(year), Number(monthNumber) - 1);

    return date.toLocaleDateString("en-US", {
      month: "long",
      year: "numeric",
    });
  };

  const changeMonth = (amount) => {
    const [year, month] = selectedMonth.split("-").map(Number);

    const date = new Date(year, month - 1 + amount);

    const newMonth = [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, "0"),
    ].join("-");

    if (newMonth <= currentMonthKey) {
      setSelectedMonth(newMonth);
    }
  };

  useEffect(() => {
    let isMounted = true;

    const fetchDashboardData = async () => {
      try {
        setError("");

        if (!profile) {
          setLoading(true);
        } else {
          setMonthLoading(true);
        }

        const token =
          localStorage.getItem("token") ||
          sessionStorage.getItem("token");

        if (!token) {
          throw new Error("Please login again to continue.");
        }

        const headers = {
          Authorization: `Bearer ${token}`,
        };

        const requests = [
          fetch(
            `https://bachelor-house-manager.onrender.com/api/member/payment-summary?month=${selectedMonth}`,
            { headers }
          ),
          fetch(
            `https://bachelor-house-manager.onrender.com/api/member/shared-summary?month=${selectedMonth}`,
            { headers }
          ),
        ];

        // Profile is only needed when the dashboard first loads.
        if (!profile) {
          requests.push(
            fetch("https://bachelor-house-manager.onrender.com/api/member/profile", {
              headers,
            })
          );
        }

        const responses = await Promise.all(requests);

        const paymentData = await responses[0].json();
        const sharedData = await responses[1].json();

        let profileData = null;

        if (!profile) {
          profileData = await responses[2].json();
        }

        if (!responses[0].ok) {
          throw new Error(
            paymentData.message || "Failed to load payment information"
          );
        }

        if (!responses[1].ok) {
          throw new Error(
            sharedData.message || "Failed to load house financial summary"
          );
        }

        if (!profile && !responses[2].ok) {
          throw new Error(
            profileData.message || "Failed to load profile"
          );
        }

        if (!isMounted) return;

        if (profileData) {
          setProfile(profileData.member);
        }

        setPaymentSummary(paymentData.summary);
        setMonthlyBreakdown(paymentData.monthlyBreakdown || []);
        setSharedSummary(sharedData.summary);
      } catch (err) {
        if (isMounted) {
          setError(err.message);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
          setMonthLoading(false);
        }
      }
    };

    fetchDashboardData();

    return () => {
      isMounted = false;
    };
  }, [selectedMonth]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />
          <p className="mt-4 text-sm font-medium text-slate-500">
            Preparing your dashboard...
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <div className="w-full max-w-md rounded-2xl border border-red-100 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-2xl text-red-500">
            !
          </div>

          <h2 className="mt-4 text-xl font-bold text-slate-800">
            Unable to Load Dashboard
          </h2>

          <p className="mt-2 text-sm text-slate-500">{error}</p>

          <button
            onClick={() => window.location.reload()}
            className="mt-6 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (!profile || !paymentSummary) return null;

  const isActive =
    !profile.status || profile.status.toLowerCase() === "active";

  const selectedMonthBill = Number(
    paymentSummary.selectedMonthBill || 0
  );

  const selectedMonthPaid = Number(
    paymentSummary.selectedMonthPaid || 0
  );

  const selectedMonthDue = Number(
    paymentSummary.selectedMonthDue || 0
  );

  const paymentProgress =
    selectedMonthBill > 0
      ? Math.min((selectedMonthPaid / selectedMonthBill) * 100, 100)
      : 0;

  const selectedMonthHistory = monthlyBreakdown.filter(
    (item) => item.month === selectedMonth
  );

  const financialCards = [
    {
      label: "Monthly Bill",
      amount: formatMoney(selectedMonthBill),
      description: "Your bill for the selected month",
      icon: "৳",
      color: "bg-blue-50 text-blue-600",
    },
    {
      label: "Monthly Paid",
      amount: formatMoney(selectedMonthPaid),
      description: "Your payment for this month",
      icon: "✓",
      color: "bg-emerald-50 text-emerald-600",
    },
    {
      label: "Monthly Due",
      amount: formatMoney(selectedMonthDue),
      description: "Your remaining due for this month",
      icon: "!",
      color: "bg-orange-50 text-orange-600",
    },
    {
      label: "Account Status",
      amount: profile.status || "Active",
      description: "Your membership account status",
      icon: "♙",
      color: "bg-violet-50 text-violet-600",
    },
  ];

  const houseCards = [
    {
      label: "Total Collection",
      amount: sharedSummary?.totalIncome,
      icon: "↓",
      color: "bg-emerald-50 text-emerald-600",
    },
    {
      label: "Total Expenses",
      amount: sharedSummary?.totalExpense,
      icon: "↗",
      color: "bg-orange-50 text-orange-600",
    },
    {
      label: "Remaining Balance",
      amount: sharedSummary?.balance,
      icon: "=",
      color: "bg-blue-50 text-blue-600",
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-7">

        {/* Welcome Header */}
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-950 via-blue-950 to-blue-800 p-6 text-white shadow-xl sm:p-9">
          <div className="absolute -right-12 -top-20 h-64 w-64 rounded-full bg-blue-400/10" />
          <div className="absolute -bottom-28 right-40 h-64 w-64 rounded-full bg-blue-300/10" />

          <div className="relative z-10 flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div>
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium text-blue-100">
                <span className="h-2 w-2 rounded-full bg-green-400" />
                Member Portal
              </div>

              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl lg:text-4xl">
                Welcome back, {profile.name}!
              </h1>

              <p className="mt-3 max-w-lg text-sm leading-6 text-blue-100/80 sm:text-base">
                Manage your membership, stay updated with your monthly
                bills and keep track of your house account.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3 text-xs text-blue-100/80 sm:text-sm">
                <span>📅 {formattedDate}</span>
                <span className="hidden sm:inline">•</span>
                <span>📍 Bachelor House</span>
              </div>
            </div>

            <div className="flex items-center gap-4 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm md:min-w-64">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white text-xl font-bold text-blue-900">
                {profile.name?.charAt(0)?.toUpperCase() || "M"}
              </div>

              <div className="min-w-0">
                <p className="truncate font-semibold">{profile.name}</p>
                <p className="mt-1 text-xs capitalize text-blue-100">
                  {profile.memberType} Member
                </p>

                <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-green-400/15 px-2.5 py-1 text-xs font-medium text-green-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-green-400" />
                  {profile.status || "Active"}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Month Selector */}
        <section className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-bold text-slate-800">
                Select Financial Month
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Choose a month to view your personal and house accounts.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => changeMonth(-1)}
                disabled={monthLoading}
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 text-lg font-bold text-slate-600 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
                title="Previous Month"
              >
                ←
              </button>

              <div className="relative">
                <input
                  type="month"
                  value={selectedMonth}
                  max={currentMonthKey}
                  disabled={monthLoading}
                  onChange={(e) => {
                    if (e.target.value <= currentMonthKey) {
                      setSelectedMonth(e.target.value);
                    }
                  }}
                  className="h-11 min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-semibold text-slate-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:opacity-50"
                />
              </div>

              <button
                onClick={() => changeMonth(1)}
                disabled={
                  monthLoading || selectedMonth >= currentMonthKey
                }
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 text-lg font-bold text-slate-600 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
                title="Next Month"
              >
                →
              </button>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
            <p className="text-sm font-semibold text-blue-700">
              📅 Viewing: {formatMonth(selectedMonth)}
            </p>

            {monthLoading && (
              <span className="flex items-center gap-2 text-xs font-medium text-blue-600">
                <span className="h-3 w-3 animate-spin rounded-full border-2 border-blue-200 border-t-blue-600" />
                Updating accounts...
              </span>
            )}
          </div>
        </section>

        {/* Personal Financial Overview */}
        <section>
          <div className="mb-5">
            <h2 className="text-xl font-bold text-slate-800">
              Financial Overview
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Your personal account for {formatMonth(selectedMonth)}
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {financialCards.map((item) => (
              <div
                key={item.label}
                className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg"
              >
                <div className="flex items-center justify-between">
                  <div className={`flex h-12 w-12 items-center justify-center rounded-xl text-2xl ${item.color}`}>
                    {item.icon}
                  </div>
                  <span className="text-xs font-medium text-slate-400">
                    Personal
                  </span>
                </div>

                <p className="mt-5 text-sm font-medium text-slate-500">
                  {item.label}
                </p>

                <h3 className="mt-1 text-2xl font-bold text-slate-800">
                  {item.amount}
                </h3>

                <p className="mt-2 text-xs text-slate-400">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Monthly Payment Progress */}
        <div className="grid gap-6 xl:grid-cols-3">
          <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm xl:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-800">
                  Monthly Payment
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Your contribution for {formatMonth(selectedMonth)}
                </p>
              </div>

              <span className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700">
                {formatMonth(selectedMonth)}
              </span>
            </div>

            <div className="mt-7 rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-50 p-5 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-slate-500">
                    Assigned Monthly Bill
                  </p>
                  <h3 className="mt-2 text-3xl font-bold text-slate-900">
                    {formatMoney(selectedMonthBill)}
                  </h3>
                </div>

                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-2xl shadow-sm">
                  💳
                </div>
              </div>

              {selectedMonthBill > 0 ? (
                <div className="mt-6 border-t border-blue-100 pt-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold text-slate-700">
                      Payment Progress
                    </p>

                    <span className="text-xs font-semibold text-blue-700">
                      {paymentProgress.toFixed(0)}% Paid
                    </span>
                  </div>

                  <div className="mt-3 h-3 overflow-hidden rounded-full bg-white">
                    <div
                      className="h-full rounded-full bg-blue-600 transition-all duration-500"
                      style={{ width: `${paymentProgress}%` }}
                    />
                  </div>

                  <div className="mt-4 flex flex-wrap justify-between gap-3 text-sm">
                    <span className="font-medium text-emerald-700">
                      Paid: {formatMoney(selectedMonthPaid)}
                    </span>

                    <span className="font-medium text-orange-700">
                      Due: {formatMoney(selectedMonthDue)}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="mt-6 rounded-xl border border-blue-100 bg-white/70 p-4 text-sm text-slate-500">
                  No billing information is available for this month.
                </div>
              )}
            </div>
          </section>

          {/* Membership Details */}
          <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-slate-800">
              Membership Details
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Your account information
            </p>

            <div className="mt-6 space-y-5">
              {[
                { label: "Full Name", value: profile.name, icon: "👤" },
                { label: "Email Address", value: profile.email, icon: "✉" },
                {
                  label: "Phone Number",
                  value: profile.phone || "Not provided",
                  icon: "☎",
                },
                {
                  label: "Member Type",
                  value: profile.memberType,
                  icon: "🏠",
                },
                {
                  label: "Billing Start Date",
                  value: profile.billingStartDate
                    ? new Date(profile.billingStartDate).toLocaleDateString("en-GB")
                    : "Not available",
                  icon: "📅",
                },
              ].map((item) => (
                <div key={item.label} className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-lg">
                    {item.icon}
                  </div>

                  <div className="min-w-0">
                    <p className="text-xs text-slate-400">{item.label}</p>
                    <p className="truncate text-sm font-semibold text-slate-700">
                      {item.value || "Not available"}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Payment History */}
        <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-800">
                Monthly Payment History
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Your payment record for {formatMonth(selectedMonth)}
              </p>
            </div>

            <span className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700">
              Personal Records
            </span>
          </div>

          {selectedMonthHistory.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-5 py-10 text-center">
              <div className="text-3xl">📋</div>

              <h3 className="mt-3 font-semibold text-slate-700">
                No Payment Record
              </h3>

              <p className="mt-2 text-sm text-slate-400">
                No billing or payment record is available for this month.
              </p>
            </div>
          ) : (
            <div className="mt-6 overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-xs uppercase text-slate-400">
                    <th className="px-4 py-3 font-semibold">Month</th>
                    <th className="px-4 py-3 font-semibold">Bill</th>
                    <th className="px-4 py-3 font-semibold">Paid</th>
                    <th className="px-4 py-3 font-semibold">Due</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                  </tr>
                </thead>

                <tbody>
                  {selectedMonthHistory.map((item) => (
                    <tr
                      key={item.month}
                      className="border-b border-slate-50 last:border-0"
                    >
                      <td className="px-4 py-4 font-semibold text-slate-700">
                        {formatMonth(item.month)}
                      </td>

                      <td className="px-4 py-4 text-slate-600">
                        {formatMoney(item.bill)}
                      </td>

                      <td className="px-4 py-4 font-semibold text-emerald-600">
                        {formatMoney(item.paid)}
                      </td>

                      <td className="px-4 py-4 font-semibold text-orange-600">
                        {formatMoney(item.due)}
                      </td>

                      <td className="px-4 py-4">
                        {Number(item.due) <= 0 ? (
                          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                            Paid
                          </span>
                        ) : Number(item.paid) > 0 ? (
                          <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-orange-700">
                            Partial
                          </span>
                        ) : (
                          <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-600">
                            Unpaid
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* House Financial Summary */}
        <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-800">
                House Financial Summary
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Shared monthly financial overview — read only
              </p>
            </div>

            <span className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
              {formatMonth(selectedMonth)}
            </span>
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {houseCards.map((item) => (
              <div
                key={item.label}
                className="flex items-center justify-between rounded-xl border border-slate-100 p-5"
              >
                <div className="flex items-center gap-3">
                  <div className={`flex h-11 w-11 items-center justify-center rounded-xl text-lg font-bold ${item.color}`}>
                    {item.icon}
                  </div>

                  <div>
                    <p className="text-sm font-medium text-slate-500">
                      {item.label}
                    </p>

                    <p className="mt-1 text-xl font-bold text-slate-800">
                      {formatMoney(item.amount)}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 rounded-xl bg-slate-50 p-3 text-xs leading-5 text-slate-500">
            This is the shared financial summary for {formatMonth(selectedMonth)}.
            Members can view total collection, expenses and balance, but cannot
            change them or view other members' personal payment histories.
          </div>
        </section>

        {/* Privacy Note */}
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-blue-100 bg-blue-50/70 p-5 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-xl">
              🔒
            </div>

            <div>
              <h3 className="text-sm font-bold text-slate-800">
                Your Account Is Private
              </h3>

              <p className="mt-1 text-xs leading-5 text-slate-500">
                You can only access your own payment history and personal
                information, along with the shared house financial summary.
              </p>
            </div>
          </div>

          <span className="text-xs font-semibold text-blue-700">
            Bachelor House Manager
          </span>
        </div>
      </div>
    </div>
  );
};

export default MemberDashboard;
