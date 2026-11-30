import React from "react";
import { Routes, Route, Navigate, Link } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import LoginPage from "./pages/LoginPage";
import ApplyFormPage from "./pages/ApplyFormPage";
import ReviewerDashboard from "./pages/ReviewerDashboard";

export default function App() {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-slate-900 text-white px-6 py-3 flex items-center justify-between shadow">
        <div className="flex items-center gap-3">
          <Link to="/" className="font-bold text-lg tracking-tight text-emerald-400">
            ClearStart Health
          </Link>
          <span className="text-xs bg-slate-800 border border-slate-700 px-2 py-0.5 rounded text-slate-300">
            Synthetic Sandbox Mode
          </span>
        </div>
        {user && (
          <div className="flex items-center gap-4 text-sm">
            <span className="text-slate-300">
              {user.name} <span className="uppercase text-xs bg-slate-700 px-2 py-0.5 rounded ml-1">{user.role}</span>
            </span>
            <button
              onClick={logout}
              className="bg-slate-700 hover:bg-slate-600 px-3 py-1 rounded text-xs font-medium cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        )}
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto p-4 md:p-6">
        <Routes>
          <Route
            path="/"
            element={
              !user ? (
                <LoginPage />
              ) : user.role === "reviewer" ? (
                <Navigate to="/reviewer" replace />
              ) : (
                <Navigate to="/apply" replace />
              )
            }
          />
          <Route
            path="/apply"
            element={user && user.role === "customer" ? <ApplyFormPage /> : <Navigate to="/" replace />}
          />
          <Route
            path="/reviewer"
            element={user && user.role === "reviewer" ? <ReviewerDashboard /> : <Navigate to="/" replace />}
          />
        </Routes>
      </main>
    </div>
  );
}