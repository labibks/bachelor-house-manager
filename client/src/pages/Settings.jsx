
import { useEffect, useState } from "react";

const API_URL = "https://bachelor-house-manager.onrender.com/api/admin/settings";

const defaultSettings = {
  houseInfo: {
    name: "Bachelor House",
    address: "",
    phone: "",
  },
  paymentSettings: {
    monthlyRent: 15400,
    residentPayment: 2180,
    outsidePayment: 1711,
    outsideDuration: 3,
    wifiBill: 1000,
    electricityEstimate: 2000,
  },
  utilitySettings: {
    electricity: true,
    gas: true,
    wifi: true,
  },
};

const Settings = () => {
  const [houseInfo, setHouseInfo] = useState(
    defaultSettings.houseInfo
  );

  const [paymentSettings, setPaymentSettings] = useState(
    defaultSettings.paymentSettings
  );

  const [utilitySettings, setUtilitySettings] = useState(
    defaultSettings.utilitySettings
  );

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  const inputClass =
    "mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:bg-white";

  // Get authentication token
  const getToken = () => {
    return (
      localStorage.getItem("token") ||
      sessionStorage.getItem("token")
    );
  };

  // Load Settings from Backend
  useEffect(() => {
    const fetchSettings = async () => {
      try {
        setLoading(true);
        setError("");

        const token = getToken();

        if (!token) {
          throw new Error("Please login again. Token not found.");
        }

        const response = await fetch(API_URL, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Failed to load settings"
          );
        }

        if (data.settings) {
          setHouseInfo({
            ...defaultSettings.houseInfo,
            ...data.settings.houseInfo,
          });

          setPaymentSettings({
            ...defaultSettings.paymentSettings,
            ...data.settings.paymentSettings,
          });

          setUtilitySettings({
            ...defaultSettings.utilitySettings,
            ...data.settings.utilitySettings,
          });
        }
      } catch (err) {
        setError(err.message || "Could not load settings");
      } finally {
        setLoading(false);
      }
    };

    fetchSettings();
  }, []);

  // Update House Information
  const handleHouseInfoChange = (e) => {
    const { name, value } = e.target;

    setHouseInfo((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Update Payment Settings
  const handlePaymentChange = (e) => {
    const { name, value } = e.target;

    setPaymentSettings((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Update Utility Settings
  const handleUtilityChange = (e) => {
    const { name, checked } = e.target;

    setUtilitySettings((prev) => ({
      ...prev,
      [name]: checked,
    }));
  };

  // Send Settings to Backend
  const saveSettings = async (settingsToSave, action) => {
    const token = getToken();

    if (!token) {
      throw new Error("Please login again. Token not found.");
    }

    const response = await fetch(API_URL, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(settingsToSave),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.message || "Could not save settings"
      );
    }

    setHouseInfo(data.settings.houseInfo);
    setPaymentSettings(data.settings.paymentSettings);
    setUtilitySettings(data.settings.utilitySettings);

    setSuccess(data.message || action);
    setError("");
  };

  // Save Settings
  const handleSave = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);
      setSuccess("");
      setError("");

      const settingsToSave = {
        houseInfo,
        paymentSettings: {
          monthlyRent: Number(paymentSettings.monthlyRent),
          residentPayment: Number(
            paymentSettings.residentPayment
          ),
          outsidePayment: Number(
            paymentSettings.outsidePayment
          ),
          outsideDuration: Number(
            paymentSettings.outsideDuration
          ),
          wifiBill: Number(paymentSettings.wifiBill),
          electricityEstimate: Number(
            paymentSettings.electricityEstimate
          ),
        },
        utilitySettings,
      };

      await saveSettings(
        settingsToSave,
        "Settings saved successfully!"
      );
    } catch (err) {
      setError(err.message || "Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  // Reset Settings and Save Defaults to Database
  const handleReset = async () => {
    const confirmed = window.confirm(
      "Are you sure you want to reset all settings to default values?"
    );

    if (!confirmed) return;

    try {
      setResetting(true);
      setSuccess("");
      setError("");

      await saveSettings(
        {
          houseInfo: { ...defaultSettings.houseInfo },
          paymentSettings: {
            ...defaultSettings.paymentSettings,
          },
          utilitySettings: {
            ...defaultSettings.utilitySettings,
          },
        },
        "Settings restored to default values!"
      );
    } catch (err) {
      setError(err.message || "Failed to reset settings");
    } finally {
      setResetting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600"></div>
          <p className="mt-4 text-sm font-medium text-slate-500">
            Loading settings...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-5 sm:p-8">
      <div className="mx-auto max-w-6xl">
        {/* Header */}
        <div className="mb-8">
          <p className="text-xs font-bold tracking-[0.2em] text-blue-600">
            HOUSE CONFIGURATION
          </p>

          <h1 className="mt-2 text-2xl font-bold text-slate-800 sm:text-3xl">
            Settings
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Manage your house information, payment rules and
            utility configurations.
          </p>
        </div>

        {/* Success Message */}
        {success && (
          <div className="mb-6 flex items-center gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-sm font-medium text-green-700">
            <span className="text-lg">✓</span>
            {success}
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="mb-6 flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">
            <span className="text-lg">!</span>
            {error}
          </div>
        )}

        <form onSubmit={handleSave}>
          {/* House Information */}
          <div className="mb-7 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
            <div className="mb-6 flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-xl">
                🏠
              </div>

              <div>
                <h2 className="text-lg font-bold text-slate-800">
                  House Information
                </h2>
                <p className="text-sm text-slate-500">
                  Basic information about your bachelor house
                </p>
              </div>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label className="text-sm font-semibold text-slate-700">
                  House Name
                </label>

                <input
                  type="text"
                  name="name"
                  value={houseInfo.name}
                  onChange={handleHouseInfoChange}
                  className={inputClass}
                  placeholder="Enter house name"
                  required
                />
              </div>

              <div>
                <label className="text-sm font-semibold text-slate-700">
                  Contact Number
                </label>

                <input
                  type="tel"
                  name="phone"
                  value={houseInfo.phone}
                  onChange={handleHouseInfoChange}
                  className={inputClass}
                  placeholder="Enter contact number"
                />
              </div>

              <div className="md:col-span-2">
                <label className="text-sm font-semibold text-slate-700">
                  House Address
                </label>

                <textarea
                  name="address"
                  value={houseInfo.address}
                  onChange={handleHouseInfoChange}
                  rows="3"
                  className={inputClass}
                  placeholder="Enter complete house address"
                />
              </div>
            </div>
          </div>

          {/* Monthly Payment Rules */}
          <div className="mb-7 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
            <div className="mb-6 flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-green-50 text-xl">
                💰
              </div>

              <div>
                <h2 className="text-lg font-bold text-slate-800">
                  Monthly Payment Rules
                </h2>
                <p className="text-sm text-slate-500">
                  Configure monthly house payments
                </p>
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="text-sm font-semibold text-slate-700">
                  Monthly House Rent (৳)
                </label>

                <input
                  type="number"
                  min="0"
                  name="monthlyRent"
                  value={paymentSettings.monthlyRent}
                  onChange={handlePaymentChange}
                  className={inputClass}
                  required
                />
              </div>

              <div>
                <label className="text-sm font-semibold text-slate-700">
                  Resident Monthly Payment (৳)
                </label>

                <input
                  type="number"
                  min="0"
                  name="residentPayment"
                  value={paymentSettings.residentPayment}
                  onChange={handlePaymentChange}
                  className={inputClass}
                  required
                />
              </div>

              <div>
                <label className="text-sm font-semibold text-slate-700">
                  Outside Member Payment (৳)
                </label>

                <input
                  type="number"
                  min="0"
                  name="outsidePayment"
                  value={paymentSettings.outsidePayment}
                  onChange={handlePaymentChange}
                  className={inputClass}
                  required
                />
              </div>

              <div>
                <label className="text-sm font-semibold text-slate-700">
                  Outside Member Duration (Months)
                </label>

                <input
                  type="number"
                  min="0"
                  name="outsideDuration"
                  value={paymentSettings.outsideDuration}
                  onChange={handlePaymentChange}
                  className={inputClass}
                  required
                />
              </div>

              <div>
                <label className="text-sm font-semibold text-slate-700">
                  Wi-Fi Bill (৳)
                </label>

                <input
                  type="number"
                  min="0"
                  name="wifiBill"
                  value={paymentSettings.wifiBill}
                  onChange={handlePaymentChange}
                  className={inputClass}
                  required
                />
              </div>

              <div>
                <label className="text-sm font-semibold text-slate-700">
                  Electricity Estimate (৳)
                </label>

                <input
                  type="number"
                  min="0"
                  name="electricityEstimate"
                  value={paymentSettings.electricityEstimate}
                  onChange={handlePaymentChange}
                  className={inputClass}
                  required
                />
              </div>
            </div>

            {/* Outside Member Rule */}
            <div className="mt-6 rounded-xl border border-blue-100 bg-blue-50 p-4">
              <p className="text-sm font-semibold text-blue-800">
                Outside Member Rule
              </p>

              <p className="mt-1 text-sm leading-6 text-blue-700">
                Outside Members will be charged ৳
                {Number(paymentSettings.outsidePayment || 0).toLocaleString(
                  "en-BD"
                )}{" "}
                per month for the first{" "}
                {paymentSettings.outsideDuration} months.
              </p>
            </div>
          </div>

          {/* Utility Settings */}
          <div className="mb-7 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
            <div className="mb-6 flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-xl">
                ⚡
              </div>

              <div>
                <h2 className="text-lg font-bold text-slate-800">
                  Utility Settings
                </h2>
                <p className="text-sm text-slate-500">
                  Manage available utility services
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              {[
                {
                  name: "wifi",
                  label: "Wi-Fi",
                  description: "Enable Wi-Fi expense tracking",
                  icon: "📶",
                },
                {
                  name: "electricity",
                  label: "Electricity",
                  description: "Enable electricity expense tracking",
                  icon: "⚡",
                },
                {
                  name: "gas",
                  label: "Gas",
                  description: "Enable gas expense tracking",
                  icon: "🔥",
                },
              ].map((utility) => (
                <label
                  key={utility.name}
                  className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 p-4 transition hover:border-blue-300 hover:bg-slate-50"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">
                      {utility.icon}
                    </span>

                    <div>
                      <p className="text-sm font-bold text-slate-800">
                        {utility.label}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {utility.description}
                      </p>
                    </div>
                  </div>

                  <input
                    type="checkbox"
                    name={utility.name}
                    checked={utilitySettings[utility.name]}
                    onChange={handleUtilityChange}
                    className="h-5 w-5 cursor-pointer accent-blue-600"
                  />
                </label>
              ))}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="mb-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={handleReset}
              disabled={saving || resetting}
              className="rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {resetting ? "Resetting..." : "Reset Defaults"}
            </button>

            <button
              type="submit"
              disabled={saving || resetting}
              className="rounded-xl bg-blue-600 px-7 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Settings"}
            </button>
          </div>
        </form>

        {/* Important Information */}
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
          <div className="flex items-start gap-3">
            <span className="text-xl">💡</span>

            <div>
              <h3 className="text-sm font-bold text-amber-900">
                Important Information
              </h3>

              <ul className="mt-2 list-inside list-disc space-y-1 text-sm leading-6 text-amber-800">
                <li>
                  Settings are saved permanently in the database.
                </li>
                <li>
                  Updated payment rules apply to newly approved
                  members.
                </li>
                <li>
                  Existing members' bills and payment records
                  will not change automatically.
                </li>
                <li>
                  Reset Defaults will also save the default values
                  to the database.
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;
