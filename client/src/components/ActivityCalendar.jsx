
import { useEffect, useState } from "react";

const getDateKey = (date) => {
  if (!date) return "";

  // Expense date is already YYYY-MM-DD
  if (
    typeof date === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(date)
  ) {
    return date;
  }

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "";

  const parts = new Intl.DateTimeFormat("en", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(parsedDate);

  const get = (type) =>
    parts.find((part) => part.type === type).value;

  return `${get("year")}-${get("month")}-${get("day")}`;
};

const getExpenseColor = (category) => {
  switch (category) {
    case "Electricity":
      return "bg-blue-600";

    case "Gas Bill":
      return "bg-amber-500";

    case "Other Expenses":
      return "bg-red-600";

    case "House Rent":
      return "bg-purple-600";

    case "Wi-Fi Bill":
      return "bg-cyan-600";

    default:
      return "hidden";
  }
};

const getExpenseLabel = (category) => {
  switch (category) {
    case "Electricity":
      return "Electricity";

    case "Gas Bill":
      return "Gas Bill";

    case "Wi-Fi Bill":
      return "Wi-Fi Bill";

    case "House Rent":
      return "House Rent";

    default:
      return "Other Expense";
  }
};

const ActivityCalendar = ({ selectedMonth, onMonthChange }) => {
  const [selectedDate, setSelectedDate] = useState(null);
  const [payments, setPayments] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [year, monthNumber] = selectedMonth.split("-").map(Number);
  const month = monthNumber - 1;

  const currentDate = new Date(year, month, 1);

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const monthName = currentDate.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  // Reset selected date when month changes
  useEffect(() => {
    setSelectedDate(null);
  }, [selectedMonth]);

  // Fetch payments and expenses
  useEffect(() => {
    const controller = new AbortController();

    const fetchActivities = async () => {
      try {
        setLoading(true);
        setError("");

        const token =
          localStorage.getItem("token") ||
          sessionStorage.getItem("token");

        if (!token) {
          throw new Error(
            "Please login again. Authentication token not found."
          );
        }

        const headers = {
          Authorization: `Bearer ${token}`,
        };

        const [paymentResponse, expenseResponse] =
          await Promise.all([
            fetch(
              `https://bachelor-house-manager.onrender.com/api/admin/payments?month=${selectedMonth}`,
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

        const paymentData = await paymentResponse.json();
        const expenseData = await expenseResponse.json();

        if (!paymentResponse.ok) {
          throw new Error(
            paymentData.message || "Could not load payments"
          );
        }

        if (!expenseResponse.ok) {
          throw new Error(
            expenseData.message || "Could not load expenses"
          );
        }

        setPayments(paymentData.payments || []);
        setExpenses(expenseData.expenses || []);
      } catch (err) {
        if (err.name === "AbortError") return;

        setError(err.message);
        setPayments([]);
        setExpenses([]);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchActivities();

    return () => {
      controller.abort();
    };
  }, [selectedMonth]);

  // Change month
  const goToMonth = (direction) => {
    const nextDate = new Date(year, month + direction, 1);

    const nextMonth = `${nextDate.getFullYear()}-${String(
      nextDate.getMonth() + 1
    ).padStart(2, "0")}`;

    if (nextMonth !== selectedMonth) {
      onMonthChange(nextMonth);
    }
  };

  // Filter monthly activities
  const monthlyPayments = payments.filter(
    (payment) =>
      payment.paymentDate &&
      getDateKey(payment.paymentDate).slice(0, 7) ===
        selectedMonth
  );

  const monthlyExpenses = expenses.filter(
    (expense) =>
      expense.date &&
      getDateKey(expense.date).slice(0, 7) ===
        selectedMonth
  );

  // Selected date activities
  const selectedPayments = monthlyPayments.filter(
    (payment) =>
      getDateKey(payment.paymentDate) === selectedDate
  );

  const selectedExpenses = monthlyExpenses.filter(
    (expense) =>
      getDateKey(expense.date) === selectedDate
  );

  const todayKey = getDateKey(new Date());

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-slate-800">
            Activity Calendar
          </h3>

          <p className="mt-1 text-sm text-slate-500">
            Track monthly house activities
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => goToMonth(-1)}
            className="rounded-lg border border-slate-200 px-3 py-2 text-slate-600 hover:bg-slate-100"
          >
            ←
          </button>

          <span className="min-w-32 text-center text-sm font-bold text-slate-700">
            {monthName}
          </span>

          <button
            type="button"
            onClick={() => goToMonth(1)}
            className="rounded-lg border border-slate-200 px-3 py-2 text-slate-600 hover:bg-slate-100"
          >
            →
          </button>
        </div>
      </div>

      {/* Week Days */}
      <div className="grid grid-cols-7 gap-2 text-center">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(
          (day) => (
            <div
              key={day}
              className="py-2 text-xs font-bold text-slate-400"
            >
              {day}
            </div>
          )
        )}

        {/* Empty spaces */}
        {Array.from({ length: firstDay }).map((_, index) => (
          <div key={`empty-${index}`} />
        ))}

        {/* Calendar Dates */}
        {Array.from({ length: daysInMonth }, (_, index) => {
          const day = index + 1;

          const dateKey = `${year}-${String(month + 1).padStart(
            2,
            "0"
          )}-${String(day).padStart(2, "0")}`;

          const dayPayments = monthlyPayments.filter(
            (payment) =>
              getDateKey(payment.paymentDate) === dateKey
          );

          const dayExpenses = monthlyExpenses.filter(
            (expense) =>
              getDateKey(expense.date) === dateKey
          );

          const isSelected = selectedDate === dateKey;
          const isToday = todayKey === dateKey;

          return (
            <button
              type="button"
              key={day}
              onClick={() => setSelectedDate(dateKey)}
              className={`relative flex min-h-14 flex-col items-center justify-center rounded-xl border text-sm font-semibold transition ${
                isSelected
                  ? "border-blue-600 bg-blue-600 text-white"
                  : isToday
                    ? "border-blue-300 bg-blue-50 text-blue-700"
                    : "border-transparent text-slate-700 hover:border-blue-200 hover:bg-blue-50"
              }`}
            >
              {day}

              {/* Activity Dots */}
              <div className="mt-1 flex flex-wrap items-center justify-center gap-1">
                {dayPayments.length > 0 && (
                  <span
                    title="Member Payment"
                    className={`h-1.5 w-1.5 rounded-full ${
                      isSelected ? "bg-white" : "bg-green-600"
                    }`}
                  />
                )}

                {dayExpenses.map((expense) => (
                  <span
                    key={expense._id}
                    title={getExpenseLabel(expense.category)}
                    className={`h-1.5 w-1.5 rounded-full ${
                      isSelected
                        ? "bg-white"
                        : getExpenseColor(expense.category)
                    }`}
                  />
                ))}
              </div>
            </button>
          );
        })}
      </div>

      {/* Loading and Error */}
      {loading && (
        <p className="mt-4 text-center text-sm text-slate-400">
          Loading activities...
        </p>
      )}

      {error && (
        <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">
          {error}
        </p>
      )}

      {/* Color Legend */}
      <div className="mt-7 border-t border-slate-100 pt-5">
        <h4 className="mb-3 text-sm font-bold text-slate-700">
          Activity Legend
        </h4>

        <div className="flex flex-wrap gap-x-5 gap-y-3 text-xs text-slate-600">
          <span className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-green-600" />
            Member Payment
          </span>

          <span className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-blue-600" />
            Electricity
          </span>

          <span className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
            Gas Bill
          </span>

          <span className="flex items-center gap-2">
  <span className="h-2.5 w-2.5 rounded-full bg-cyan-600" />
  Wi-Fi Bill
</span>

          <span className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-red-600" />
            Other Expenses
          </span>
        </div>
      </div>

      {/* Selected Date Activities */}
      <div className="mt-5 rounded-xl bg-slate-50 p-4">
        <h4 className="text-sm font-bold text-slate-700">
          {selectedDate
            ? `Activities on ${selectedDate}`
            : "Daily Activities"}
        </h4>

        {!selectedDate ? (
          <p className="mt-2 text-xs text-slate-400">
            Select a date to view activities.
          </p>
        ) : loading ? (
          <p className="mt-2 text-xs text-slate-400">
            Loading activities...
          </p>
        ) : selectedPayments.length > 0 ||
          selectedExpenses.length > 0 ? (
          <div className="mt-3 space-y-3">
            {/* Payments */}
            {selectedPayments.map((payment) => (
              <div
                key={payment._id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-green-100 bg-white p-3"
              >
                <div>
                  <p className="font-semibold text-slate-700">
                    {payment.memberName}
                  </p>

                  <p className="mt-1 text-xs text-slate-400">
                    Member Payment · {payment.method || "Cash"}
                  </p>
                </div>

                <p className="font-bold text-green-600">
                  ৳{Number(payment.amount).toLocaleString("en-BD")}
                </p>
              </div>
            ))}

            {/* Expenses */}
            {selectedExpenses.map((expense) => (
              <div
                key={expense._id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-3"
              >
                <div>
                  <p className="font-semibold text-slate-700">
                    {getExpenseLabel(expense.category)}
                  </p>

                  <p className="mt-1 text-xs text-slate-400">
                    {expense.description || "House Expense"}
                  </p>
                </div>

                <p className="font-bold text-red-600">
                  ৳{Number(expense.amount).toLocaleString("en-BD")}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-2 text-xs text-slate-400">
            No activities recorded for this date.
          </p>
        )}
      </div>
    </section>
  );
};

export default ActivityCalendar;
