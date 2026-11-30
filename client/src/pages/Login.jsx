
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

const Login = () => {
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState("Admin");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [formData, setFormData] = useState({
    email: "",
    password: "",
    remember: false,
  });

  const handleChange = (e) => {
    const { name, value, checked, type } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      const response = await fetch("https://bachelor-house-manager.onrender.com/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: formData.email.trim(),
          password: formData.password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Login failed");
      }

      if (!data.token || !data.user) {
        throw new Error("Invalid login response from server.");
      }

      if (data.user.role !== role.toLowerCase()) {
        throw new Error(`This account is not registered as ${role}.`);
      }

      // Remove old login data
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      sessionStorage.removeItem("token");
      sessionStorage.removeItem("user");

      // Save new login data
      const storage = formData.remember ? localStorage : sessionStorage;

      storage.setItem("token", data.token);
      storage.setItem("user", JSON.stringify(data.user));

      // Navigate after saving token
      navigate("/dashboard", { replace: true });
    } catch (error) {
      setError(error.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
      <div className="grid w-full max-w-6xl overflow-hidden rounded-3xl bg-white shadow-2xl lg:grid-cols-2">
        {/* Left Side */}
        <div className="relative hidden min-h-[700px] flex-col justify-between overflow-hidden bg-slate-950 p-12 text-white lg:flex">
          <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-blue-600/20 blur-3xl" />
          <div className="absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-indigo-600/20 blur-3xl" />

          <div className="relative z-10">
            <h1 className="text-3xl font-extrabold tracking-tight">
              Bachelor<span className="text-blue-400">House</span>
            </h1>
            <p className="mt-2 text-xs font-semibold tracking-[0.3em] text-slate-400">
              HOUSE MANAGEMENT SYSTEM
            </p>
          </div>

          <div className="relative z-10">
            <div className="mb-8 flex h-24 w-24 items-center justify-center rounded-3xl border border-blue-400/20 bg-blue-500/10 text-5xl">
              ⌂
            </div>

            <h2 className="max-w-md text-4xl font-bold leading-tight">
              Manage Your House,
              <span className="text-blue-400"> Simplify Your Life.</span>
            </h2>

            <p className="mt-5 max-w-md leading-7 text-slate-400">
              Keep track of members, payments, expenses and monthly
              financial reports from one secure dashboard.
            </p>

            <div className="mt-10 grid grid-cols-2 gap-4">
              <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
                <p className="text-2xl font-bold text-blue-400">01</p>
                <p className="mt-2 text-sm text-slate-400">
                  Easy Management
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
                <p className="text-2xl font-bold text-blue-400">02</p>
                <p className="mt-2 text-sm text-slate-400">
                  Financial Tracking
                </p>
              </div>
            </div>
          </div>

          <p className="relative z-10 text-xs text-slate-500">
            © 2026 BachelorHouse. All rights reserved.
          </p>
        </div>

        {/* Right Side */}
        <div className="flex items-center justify-center p-6 sm:p-10 lg:p-14">
          <div className="w-full max-w-md">
            <div className="mb-10 text-center lg:hidden">
              <h1 className="text-3xl font-extrabold text-slate-900">
                Bachelor<span className="text-blue-600">House</span>
              </h1>
              <p className="mt-2 text-xs tracking-widest text-slate-500">
                HOUSE MANAGEMENT SYSTEM
              </p>
            </div>

            <div className="mb-8">
              <p className="text-sm font-semibold tracking-wider text-blue-600">
                WELCOME BACK
              </p>
              <h2 className="mt-2 text-3xl font-bold text-slate-900">
                Sign in to your account
              </h2>
              <p className="mt-3 text-sm text-slate-500">
                Enter your credentials to access your dashboard.
              </p>
            </div>

            {/* Role Selection */}
            <div className="mb-7 grid grid-cols-2 gap-3 rounded-xl bg-slate-100 p-1.5">
              {["Admin", "Member"].map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => {
                    setRole(item);
                    setError("");
                  }}
                  className={`rounded-lg py-3 text-sm font-semibold transition ${
                    role === item
                      ? "bg-white text-blue-600 shadow-sm"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {item} Login
                </button>
              ))}
            </div>

            {/* Login Form */}
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="text-sm font-semibold text-slate-700">
                  Email Address
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  placeholder="Enter your email"
                  className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
                />
              </div>

              <div>
                <label className="text-sm font-semibold text-slate-700">
                  Password
                </label>
                <div className="relative mt-2">
                  <input
                    type={showPassword ? "text" : "password"}
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    required
                    placeholder="Enter your password"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 pr-16 text-sm outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-semibold text-blue-600 hover:text-blue-700"
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3">
                <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600">
                  <input
                    type="checkbox"
                    name="remember"
                    checked={formData.remember}
                    onChange={handleChange}
                    className="h-4 w-4 rounded accent-blue-600"
                  />
                  Remember me
                </label>

                <button
                  type="button"
                  onClick={() =>
                    alert("Forgot password will be implemented later.")
                  }
                  className="text-sm font-semibold text-blue-600 hover:text-blue-700"
                >
                  Forgot password?
                </button>
              </div>

              {error && (
                <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-blue-600 py-4 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "Signing In..." : `Sign In as ${role}`}
              </button>
            </form>

            <div className="my-8 flex items-center gap-4">
              <div className="h-px flex-1 bg-slate-200" />
              <span className="text-xs text-slate-400">SECURE ACCESS</span>
              <div className="h-px flex-1 bg-slate-200" />
            </div>

            <p className="text-center text-xs leading-6 text-slate-400">
              Your account is protected. Only authorized users can access
              house management information.
            </p>

            {/* Registration Link */}
            <div className="mt-7 text-center">
              <p className="text-sm text-slate-500">
                Don't have an account?
              </p>

              <Link
                to="/register"
                className="mt-2 inline-block text-sm font-bold text-blue-600 transition hover:text-blue-700"
              >
                Create an Account →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
