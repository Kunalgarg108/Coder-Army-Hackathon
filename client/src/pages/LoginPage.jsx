import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const DEMO_USERS = [
  {
    name: "Rohan Mehta",
    tag: "Customer — Live Apply Demo",
    email: "rohan@demo.clearstart.test",
    pass: "Demo@123",
    badge: "bg-blue-100 text-blue-800"
  },
  {
    name: "Ananya Verma",
    tag: "Customer — Clean Case",
    email: "ananya@demo.clearstart.test",
    pass: "Demo@123",
    badge: "bg-emerald-100 text-emerald-800"
  },
  {
    name: "Vikram Nair",
    tag: "Customer — High Risk Case",
    email: "vikram@demo.clearstart.test",
    pass: "Demo@123",
    badge: "bg-rose-100 text-rose-800"
  },
  {
    name: "Meera Kulkarni",
    tag: "Underwriter — Reviewer Queue",
    email: "meera@demo.clearstart.test",
    pass: "Review@123",
    badge: "bg-amber-100 text-amber-800"
  }
];

export default function LoginPage() {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const u = isRegister ? await register(name, email, password) : await login(email, password);
      navigate(u.role === "reviewer" ? "/reviewer" : "/apply");
    } catch (err) {
      setError(err.response?.data?.error || "Authentication failed");
    } finally {
      setLoading(false);
    }
  }

  async function quickLogin(demo) {
    setError("");
    setLoading(true);
    try {
      const u = await login(demo.email, demo.pass);
      navigate(u.role === "reviewer" ? "/reviewer" : "/apply");
    } catch (err) {
      setError(err.response?.data?.error || "Seed the database first (npm run seed)");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid md:grid-cols-2 gap-8 mt-6 items-start">
      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
        <h1 className="text-xl font-bold mb-1">
          {isRegister ? "Create Synthetic Customer Account" : "Sign In to ClearStart"}
        </h1>
        <p className="text-sm text-slate-500 mb-5">
          Guided health insurance onboarding with real document verification & human underwriting.
        </p>

        {error && <div className="mb-4 p-3 rounded bg-rose-50 text-rose-700 text-sm">{error}</div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          {isRegister && (
            <div>
              <label className="block text-sm font-medium mb-1">Full Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full border rounded-lg px-3 py-2 text-sm"
                placeholder="e.g. Priya Sharma"
              />
            </div>
          )}
          <div>
            <label className="block text-sm font-medium mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border rounded-lg px-3 py-2 text-sm"
              placeholder="you@example.test"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border rounded-lg px-3 py-2 text-sm"
              placeholder="••••••"
            />
          </div>
          <button
            disabled={loading}
            className="w-full bg-slate-900 hover:bg-slate-800 text-white py-2.5 rounded-lg text-sm font-medium cursor-pointer disabled:opacity-50"
          >
            {loading ? "Please wait..." : isRegister ? "Register Account" : "Sign In"}
          </button>
        </form>

        <button
          type="button"
          onClick={() => setIsRegister(!isRegister)}
          className="mt-4 text-sm text-emerald-700 hover:underline cursor-pointer"
        >
          {isRegister ? "Already have an account? Sign in" : "New applicant? Create a synthetic account"}
        </button>
      </div>

      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
        <h2 className="text-lg font-bold mb-1">1-Click Synthetic Demo Users</h2>
        <p className="text-xs text-slate-500 mb-4">
          Pre-seeded synthetic personas for testing Customer and Underwriter Reviewer roles.
        </p>
        <div className="space-y-3">
          {DEMO_USERS.map((d) => (
            <button
              key={d.email}
              disabled={loading}
              onClick={() => quickLogin(d)}
              className="w-full text-left p-3 rounded-lg border border-slate-200 hover:border-slate-400 hover:bg-slate-50 flex items-center justify-between transition cursor-pointer"
            >
              <div>
                <div className="font-semibold text-sm">{d.name}</div>
                <div className="text-xs text-slate-500">{d.email}</div>
              </div>
              <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${d.badge}`}>{d.tag}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}