
import { useEffect, useMemo, useState } from "react";

const API_URL = "https://bachelor-house-manager.onrender.com";

const getCurrentMonth = () => {
  const date = new Date();

  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
};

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

const formatMonth = (month) => {
  if (!month) return "";

  const [year, monthNumber] = month.split("-");

  return new Date(
    Number(year),
    Number(monthNumber) - 1,
  ).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
};

const formatMoney = (amount) =>
  `৳${Number(amount || 0).toLocaleString("en-IN")}`;

const formatDate = (date) => {
  if (!date) return "-";

  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Dhaka",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(date));
};

// Outside Member pays for the first 3 months only.
const isMemberEligible = (member, month) => {
  if (member.memberType !== "Outside Member") return true;

  const startDate = member.billingStartDate || member.createdAt;

  if (!startDate) return false;

  const start = new Date(startDate);
  const [year, monthNumber] = month.split("-");

  const startMonth = start.getFullYear() * 12 + start.getMonth();
  const selectedMonth = Number(year) * 12 + Number(monthNumber) - 1;

  const monthDifference = selectedMonth - startMonth;

  return (
    monthDifference >= 0 &&
    monthDifference < (member.outsideMemberMonths || 3)
  );
};

const Payments = () => {
  const [members, setMembers] = useState([]);
  const [payments, setPayments] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonth());

  const [formData, setFormData] = useState({
    memberId: "",
    month: getCurrentMonth(),
    amount: "",
    date: getToday(),
    method: "Cash",
    note: "",
  });

  const getToken = () =>
    localStorage.getItem("token") ||
    sessionStorage.getItem("token");

  // Load real members and payment records
  const fetchData = async () => {
    try {
      setLoading(true);
      setError("");

      const token = getToken();

      if (!token) {
        throw new Error("Login session not found. Please login again.");
      }

      const headers = {
        Authorization: `Bearer ${token}`,
      };

      const [membersResponse, paymentsResponse] = await Promise.all([
        fetch(`${API_URL}/api/admin/members`, { headers }),
        fetch(`${API_URL}/api/admin/payments`, { headers }),
      ]);

      const membersData = await membersResponse.json();
      const paymentsData = await paymentsResponse.json();

      if (!membersResponse.ok) {
        throw new Error(
          membersData.message || "Could not load members",
        );
      }

      if (!paymentsResponse.ok) {
        throw new Error(
          paymentsData.message || "Could not load payments",
        );
      }

      setMembers(
        (membersData.members || []).filter(
          (member) => member.status === "active",
        ),
      );

      setPayments(paymentsData.payments || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Payments for selected billing month
  const monthlyPayments = useMemo(
    () =>
      payments.filter(
        (payment) => payment.paymentMonth === selectedMonth,
      ),
    [payments, selectedMonth],
  );

  // Eligible members for selected month
  const eligibleMembers = useMemo(
    () =>
      members.filter((member) =>
        isMemberEligible(member, selectedMonth),
      ),
    [members, selectedMonth],
  );

  // Collection
  const totalCollection = monthlyPayments.reduce(
    (total, payment) => total + Number(payment.amount || 0),
    0,
  );

  // Expected collection
  const totalExpected = eligibleMembers.reduce(
    (total, member) => total + Number(member.monthlyBill || 0),
    0,
  );

  // Member-wise overview
  const memberOverview = useMemo(() => {
    return eligibleMembers
      .map((member) => {
        const memberPayments = monthlyPayments.filter(
          (payment) =>
            String(payment.memberId) === String(member._id),
        );

        const paid = memberPayments.reduce(
          (total, payment) => total + Number(payment.amount || 0),
          0,
        );

        const due = Math.max(
          Number(member.monthlyBill || 0) - paid,
          0,
        );

        let status = "Pending";

        if (paid >= Number(member.monthlyBill || 0)) {
          status = "Paid";
        } else if (paid > 0) {
          status = "Partial";
        }

        return {
          ...member,
          paid,
          due,
          status,
        };
      })
      .filter((member) =>
        member.name.toLowerCase().includes(search.toLowerCase()),
      );
  }, [eligibleMembers, monthlyPayments, search]);

  const totalDue = memberOverview.reduce(
    (total, member) => total + member.due,
    0,
  );

  // Payment history search
  const filteredPayments = useMemo(() => {
    return monthlyPayments.filter((payment) =>
      payment.memberName?.toLowerCase().includes(search.toLowerCase()),
    );
  }, [monthlyPayments, search]);

  // Selected member's remaining due
  const getMemberDue = (memberId, month) => {
    const member = members.find(
      (item) => String(item._id) === String(memberId),
    );

    if (!member || !isMemberEligible(member, month)) return 0;

    const paid = payments
      .filter(
        (payment) =>
          String(payment.memberId) === String(memberId) &&
          payment.paymentMonth === month,
      )
      .reduce(
        (total, payment) => total + Number(payment.amount || 0),
        0,
      );

    return Math.max(Number(member.monthlyBill || 0) - paid, 0);
  };

  // Add payment to MongoDB
  const handleAddPayment = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    const amount = Number(formData.amount);
    const due = getMemberDue(formData.memberId, formData.month);

    if (!formData.memberId || !Number.isInteger(amount) || amount <= 0) {
      setError("Please enter a valid payment amount.");
      return;
    }

    if (amount > due) {
      setError(`Payment cannot exceed remaining due of ${formatMoney(due)}.`);
      return;
    }

    try {
      setSaving(true);

      const token = getToken();

      const response = await fetch(`${API_URL}/api/admin/payments`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          memberId: formData.memberId,
          amount,
          paymentMonth: formData.month,
          paymentDate: new Date(
            `${formData.date}T12:00:00+06:00`,
          ).toISOString(),
          method: formData.method,
          note: formData.note,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Payment could not be saved.");
      }

      setSuccess("Payment recorded successfully.");

      setSelectedMonth(formData.month);
      setSearch("");

      setFormData({
        memberId: "",
        month: getCurrentMonth(),
        amount: "",
        date: getToday(),
        method: "Cash",
        note: "",
      });

      setIsModalOpen(false);

      await fetchData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const closeModal = () => {
    setIsModalOpen(false);

    setFormData({
      memberId: "",
      month: getCurrentMonth(),
      amount: "",
      date: getToday(),
      method: "Cash",
      note: "",
    });
  };

  const progress = totalExpected
    ? Math.min((totalCollection / totalExpected) * 100, 100)
    : 0;

  return (
    <div className="min-h-screen bg-slate-100 p-5 sm:p-8">
      {/* Page Header */}
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div>
          <p className="text-sm font-medium text-blue-600">
            House Management / Payments
          </p>

          <h1 className="mt-2 text-2xl font-extrabold text-slate-900">
            Payments Management
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Track member payments and monthly contributions.
          </p>
        </div>

        <button
          onClick={() => {
            setError("");
            setSuccess("");
            setIsModalOpen(true);
          }}
          disabled={members.length === 0}
          className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-200 transition hover:bg-blue-700 disabled:opacity-50"
        >
          + Add Payment
        </button>
      </header>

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
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-800">
            Monthly Overview
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Collection and due for the selected month.
          </p>
        </div>

        <input
          type="month"
          value={selectedMonth}
          onChange={(e) => setSelectedMonth(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-blue-500"
        />
      </div>

      {/* Summary Cards */}
      <div className="mb-8 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-sm font-medium text-slate-500">
            Total Collection
          </p>

          <h2 className="mt-4 text-3xl font-extrabold text-green-600">
            {formatMoney(totalCollection)}
          </h2>

          <p className="mt-2 text-xs text-slate-400">
            Money collected in {formatMonth(selectedMonth)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-sm font-medium text-slate-500">Total Due</p>

          <h2 className="mt-4 text-3xl font-extrabold text-red-500">
            {formatMoney(totalDue)}
          </h2>

          <p className="mt-2 text-xs text-slate-400">
            Remaining member payments
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-sm font-medium text-slate-500">
            Total Members
          </p>

          <h2 className="mt-4 text-3xl font-extrabold text-slate-900">
            {eligibleMembers.length}
          </h2>

          <p className="mt-2 text-xs text-slate-400">
            Eligible members for this month
          </p>
        </div>
      </div>

      {/* Collection Progress */}
      <section className="mb-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div>
            <h2 className="font-bold text-slate-800">
              Collection Progress
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              Expected: {formatMoney(totalExpected)}
            </p>
          </div>

          <span className="text-sm font-bold text-blue-600">
            {Math.round(progress)}%
          </span>
        </div>

        <div className="h-3 overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-blue-600 transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>
      </section>

      {/* Member-wise Payment Overview */}
      <section className="mb-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-800">
              Member-wise Payment Overview
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Every member's payment status for {formatMonth(selectedMonth)}.
            </p>
          </div>

          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search member..."
            className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none transition focus:border-blue-500 sm:w-64"
          />
        </div>

        {loading ? (
          <p className="py-10 text-center text-sm text-slate-400">
            Loading members and payments...
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[750px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-slate-500">
                  <th className="px-4 py-4 font-medium">Member</th>
                  <th className="px-4 py-4 font-medium">Monthly Amount</th>
                  <th className="px-4 py-4 font-medium">Paid</th>
                  <th className="px-4 py-4 font-medium">Due</th>
                  <th className="px-4 py-4 font-medium">Status</th>
                </tr>
              </thead>

              <tbody>
                {memberOverview.map((member) => (
                  <tr
                    key={member._id}
                    className="border-b border-slate-100 transition hover:bg-slate-50"
                  >
                    <td className="px-4 py-5">
                      <p className="font-semibold text-slate-800">
                        {member.name}
                      </p>

                      <p className="text-xs text-slate-400">
                        {member.memberType}
                      </p>
                    </td>

                    <td className="px-4 py-5 font-medium text-slate-700">
                      {formatMoney(member.monthlyBill)}
                    </td>

                    <td className="px-4 py-5 font-semibold text-green-600">
                      {formatMoney(member.paid)}
                    </td>

                    <td className="px-4 py-5 font-semibold text-red-500">
                      {formatMoney(member.due)}
                    </td>

                    <td className="px-4 py-5">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          member.status === "Paid"
                            ? "bg-green-50 text-green-600"
                            : member.status === "Partial"
                              ? "bg-amber-50 text-amber-600"
                              : "bg-red-50 text-red-500"
                        }`}
                      >
                        {member.status}
                      </span>
                    </td>
                  </tr>
                ))}

                {memberOverview.length === 0 && (
                  <tr>
                    <td
                      colSpan="5"
                      className="px-4 py-12 text-center text-slate-400"
                    >
                      No eligible members found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Payment History */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-6">
          <h2 className="text-lg font-bold text-slate-800">
            Payment History
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Individual payment records for {formatMonth(selectedMonth)}.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[750px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-slate-500">
                <th className="px-4 py-4 font-medium">Member</th>
                <th className="px-4 py-4 font-medium">Month</th>
                <th className="px-4 py-4 font-medium">Amount</th>
                <th className="px-4 py-4 font-medium">Method</th>
                <th className="px-4 py-4 font-medium">Payment Date</th>
              </tr>
            </thead>

            <tbody>
              {filteredPayments.map((payment) => (
                <tr
                  key={payment._id}
                  className="border-b border-slate-100 hover:bg-slate-50"
                >
                  <td className="px-4 py-5 font-semibold text-slate-800">
                    {payment.memberName}
                  </td>

                  <td className="px-4 py-5 text-slate-600">
                    {formatMonth(payment.paymentMonth)}
                  </td>

                  <td className="px-4 py-5 font-semibold text-green-600">
                    {formatMoney(payment.amount)}
                  </td>

                  <td className="px-4 py-5 text-slate-600">
                    {payment.method || "Cash"}
                  </td>

                  <td className="px-4 py-5 text-slate-600">
                    {formatDate(payment.paymentDate)}
                  </td>
                </tr>
              ))}

              {!loading && filteredPayments.length === 0 && (
                <tr>
                  <td
                    colSpan="5"
                    className="px-4 py-12 text-center text-slate-400"
                  >
                    No payment records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Add Payment Modal */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm"
          onClick={closeModal}
        >
          <div
            className="my-auto w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-6 flex items-start justify-between">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Add New Payment
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Record a member's monthly contribution.
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                className="rounded-lg px-3 py-1 text-2xl text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleAddPayment} className="space-y-5">
              {/* Member */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Select Member *
                </label>

                <select
                  value={formData.memberId}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      memberId: e.target.value,
                      amount: "",
                    }))
                  }
                  required
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500"
                >
                  <option value="">Choose a member</option>

                  {members.map((member) => (
                    <option key={member._id} value={member._id}>
                      {member.name} — {member.memberType}
                    </option>
                  ))}
                </select>
              </div>

              {/* Month */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Payment Month *
                </label>

                <input
                  type="month"
                  value={formData.month}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      month: e.target.value,
                    }))
                  }
                  required
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
                />
              </div>

              {/* Amount */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Payment Amount (৳) *
                </label>

                <input
                  type="number"
                  value={formData.amount}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      amount: e.target.value,
                    }))
                  }
                  placeholder="Enter payment amount"
                  min="1"
                  max={
                    formData.memberId
                      ? getMemberDue(formData.memberId, formData.month)
                      : undefined
                  }
                  required
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
                />

                {formData.memberId && (
                  <p className="mt-2 text-xs font-medium text-blue-600">
                    Remaining due:{" "}
                    {formatMoney(
                      getMemberDue(formData.memberId, formData.month),
                    )}
                  </p>
                )}
              </div>

              {/* Payment Date */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Payment Date *
                </label>

                <input
                  type="date"
                  value={formData.date}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      date: e.target.value,
                    }))
                  }
                  required
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
                />
              </div>

              {/* Method */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Payment Method *
                </label>

                <select
                  value={formData.method}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      method: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500"
                >
                  <option value="Cash">Cash</option>
                  <option value="Bank">Bank</option>
                  <option value="Mobile Banking">Mobile Banking</option>
                </select>
              </div>

              {/* Note */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Note (Optional)
                </label>

                <input
                  type="text"
                  value={formData.note}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      note: e.target.value,
                    }))
                  }
                  placeholder="Add a short note"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
                />
              </div>

              {/* Buttons */}
              <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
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
                  disabled={
                    saving ||
                    !formData.memberId ||
                    !formData.amount ||
                    Number(formData.amount) <= 0 ||
                    Number(formData.amount) >
                      getMemberDue(formData.memberId, formData.month)
                  }
                  className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-200 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save Payment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Payments;
