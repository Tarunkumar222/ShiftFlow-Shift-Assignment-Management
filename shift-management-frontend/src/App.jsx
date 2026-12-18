
import { useEffect, useState } from "react";
import "./App.css";

const API = import.meta.env.VITE_API_URL || "http://localhost:8080";

function App() {
  const [token, setToken] = useState(localStorage.getItem("token") || "");
  const [user, setUser] = useState(
    JSON.parse(localStorage.getItem("user") || "null")
  );

  const [page, setPage] = useState("dashboard");
  const [authMode, setAuthMode] = useState("login");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [shifts, setShifts] = useState([]);
  const [assignments, setAssignments] = useState([]);

  const [auth, setAuth] = useState({
    fullName: "",
    email: "",
    password: ""
  });

  const [shiftForm, setShiftForm] = useState({
    name: "",
    startTime: "",
    endTime: ""
  });

  const [assignmentForm, setAssignmentForm] = useState({
    staffId: "",
    shiftId: "",
    shiftDate: ""
  });

  const isManager = user?.role === "MANAGER";

  async function api(path, options = {}) {
    const response = await fetch(`${API}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers
      }
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(
        data.message || data.error || `Request failed (${response.status})`
      );
    }

    return data;
  }

  function saveSession(data) {
    if (!data.token) {
      throw new Error("Login response does not contain a token.");
    }

    const newUser = {
      userId: data.userId || data.id,
      fullName: data.fullName || data.name || data.email,
      email: data.email,
      role: data.role
    };

    localStorage.setItem("token", data.token);
    localStorage.setItem("user", JSON.stringify(newUser));

    setToken(data.token);
    setUser(newUser);
    setPage("dashboard");
    setMessage("Welcome to ShiftFlow!");
    setError("");
  }

  async function handleAuth(e) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");

    try {
      const path =
        authMode === "login"
          ? "/api/auth/login"
          : "/api/auth/register";

      const payload =
        authMode === "login"
          ? {
              email: auth.email,
              password: auth.password
            }
          : {
              fullName: auth.fullName,
              email: auth.email,
              password: auth.password
            };

      const data = await api(path, {
        method: "POST",
        body: JSON.stringify(payload)
      });

      saveSession(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    setToken("");
    setUser(null);
    setShifts([]);
    setAssignments([]);
    setPage("dashboard");
    setMessage("");
    setError("");
  }

  async function loadData() {
    if (!token) return;

    setError("");

    try {
      const shiftData = await api("/api/shifts");

      setShifts(
        Array.isArray(shiftData)
          ? shiftData
          : shiftData.data || []
      );

      const assignmentPath = isManager
        ? "/api/assignments"
        : "/api/assignments/my";

      const assignmentData = await api(assignmentPath);

      setAssignments(
        Array.isArray(assignmentData)
          ? assignmentData
          : assignmentData.data || []
      );
    } catch (err) {
      setError("Unable to load data: " + err.message);
    }
  }

  useEffect(() => {
    if (token && user) {
      loadData();
    }
  }, [token, user]);

  async function createShift(e) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");

    try {
      await api("/api/shifts", {
        method: "POST",
        body: JSON.stringify(shiftForm)
      });

      setShiftForm({
        name: "",
        startTime: "",
        endTime: ""
      });

      setMessage("Shift created successfully!");
      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function assignShift(e) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");

    try {
      await api("/api/assignments", {
        method: "POST",
        body: JSON.stringify(assignmentForm)
      });

      setAssignmentForm({
        staffId: "",
        shiftId: "",
        shiftDate: ""
      });

      setMessage("Shift assigned successfully!");
      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function showPage(value) {
    setPage(value);
    setError("");
    setMessage("");
  }

  if (!token || !user) {
    return (
      <div className="auth-container">
        <div className="auth-card">
          <div className="brand-icon">⏱️</div>

          <h1>ShiftFlow</h1>
          <p className="subtitle">
            Smart Shift Assignment Management
          </p>

          <div className="auth-tabs">
            <button
              className={authMode === "login" ? "active" : ""}
              onClick={() => setAuthMode("login")}
            >
              Login
            </button>

            <button
              className={authMode === "register" ? "active" : ""}
              onClick={() => setAuthMode("register")}
            >
              Register
            </button>
          </div>

          <form onSubmit={handleAuth}>
            {authMode === "register" && (
              <div className="form-group">
                <label>Full Name</label>
                <input
                  required
                  placeholder="Enter your name"
                  value={auth.fullName}
                  onChange={(e) =>
                    setAuth({
                      ...auth,
                      fullName: e.target.value
                    })
                  }
                />
              </div>
            )}

            <div className="form-group">
              <label>Email Address</label>
              <input
                type="email"
                required
                placeholder="Enter your email"
                value={auth.email}
                onChange={(e) =>
                  setAuth({
                    ...auth,
                    email: e.target.value
                  })
                }
              />
            </div>

            <div className="form-group">
              <label>Password</label>
              <input
                type="password"
                required
                placeholder="Enter your password"
                value={auth.password}
                onChange={(e) =>
                  setAuth({
                    ...auth,
                    password: e.target.value
                  })
                }
              />
            </div>

            {error && (
              <div className="alert error">{error}</div>
            )}

            <button
              className="primary-btn full-btn"
              disabled={loading}
            >
              {loading
                ? "Please wait..."
                : authMode === "login"
                ? "Login to Dashboard →"
                : "Create Account →"}
            </button>
          </form>

          <p className="auth-footer">
            ShiftFlow · Workforce Management System
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <span>⏱️</span>
          <h2>ShiftFlow</h2>
        </div>

        <div className="menu-label">MAIN MENU</div>

        <button
          className={
            page === "dashboard"
              ? "nav-item selected"
              : "nav-item"
          }
          onClick={() => showPage("dashboard")}
        >
          ◫ Dashboard
        </button>

        <button
          className={
            page === "shifts"
              ? "nav-item selected"
              : "nav-item"
          }
          onClick={() => showPage("shifts")}
        >
          ◷ Shifts
        </button>

        {isManager && (
          <>
            <button
              className={
                page === "create"
                  ? "nav-item selected"
                  : "nav-item"
              }
              onClick={() => showPage("create")}
            >
              ＋ Create Shift
            </button>

            <button
              className={
                page === "assign"
                  ? "nav-item selected"
                  : "nav-item"
              }
              onClick={() => showPage("assign")}
            >
              ⇄ Assign Shifts
            </button>
          </>
        )}

        <button
          className={
            page === "assignments"
              ? "nav-item selected"
              : "nav-item"
          }
          onClick={() => showPage("assignments")}
        >
          ▤ Assignments
        </button>

        <div className="sidebar-bottom">
          <div className="profile">
            <div className="avatar">
              {(user.fullName || "U")
                .charAt(0)
                .toUpperCase()}
            </div>

            <div>
              <strong>{user.fullName}</strong>
              <small>{user.role}</small>
            </div>
          </div>

          <button className="logout-btn" onClick={logout}>
            ↪ Logout
          </button>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <h2>
              {page === "dashboard"
                ? "Dashboard"
                : page === "shifts"
                ? "Shift Management"
                : page === "create"
                ? "Create New Shift"
                : page === "assign"
                ? "Assign Shift"
                : "Shift Assignments"}
            </h2>

            <p>Welcome back, {user.fullName}!</p>
          </div>

          <div className="topbar-right">
            <span className="role-badge">
              {user.role}
            </span>

            <button
              className="refresh-btn"
              onClick={loadData}
            >
              ↻ Refresh
            </button>
          </div>
        </header>

        {message && (
          <div className="alert success">{message}</div>
        )}

        {error && (
          <div className="alert error">{error}</div>
        )}

        {page === "dashboard" && (
          <>
            <section className="welcome-banner">
              <div>
                <h1>Manage Your Workforce Smarter.</h1>
                <p>
                  Organize shifts, manage assignments
                  and keep your team on track.
                </p>
              </div>

              <div className="banner-icon">📅</div>
            </section>

            <section className="stats-grid">
              <div className="stat-card">
                <span>📅</span>
                <p>Total Shifts</p>
                <h2>{shifts.length}</h2>
              </div>

              <div className="stat-card">
                <span>👥</span>
                <p>Total Assignments</p>
                <h2>{assignments.length}</h2>
              </div>

              <div className="stat-card">
                <span>🛡️</span>
                <p>Your Role</p>
                <h2 className="role-stat">
                  {user.role}
                </h2>
              </div>
            </section>

            <section className="panel">
              <div className="panel-heading">
                <div>
                  <h3>Recent Assignments</h3>
                  <p>Latest shift allocation records</p>
                </div>

                <button
                  className="text-btn"
                  onClick={() => showPage("assignments")}
                >
                  View All →
                </button>
              </div>

              <AssignmentTable
                assignments={assignments.slice(0, 5)}
              />
            </section>
          </>
        )}

        {page === "shifts" && (
          <section className="panel">
            <div className="panel-heading">
              <div>
                <h3>Available Shifts</h3>
                <p>All configured work shifts</p>
              </div>
            </div>

            <div className="shift-grid">
              {shifts.map((shift, index) => (
                <div
                  className="shift-card"
                  key={shift.id || shift.shiftId || index}
                >
                  <span className="shift-symbol">◷</span>

                  <h3>
                    {shift.name || shift.shiftName}
                  </h3>

                  <p>
                    {shift.startTime} - {shift.endTime}
                  </p>

                  <span className="status-badge">
                    Active
                  </span>
                </div>
              ))}

              {shifts.length === 0 && (
                <p>No shifts available yet.</p>
              )}
            </div>
          </section>
        )}

        {page === "create" && isManager && (
          <section className="panel form-panel">
            <h3>Create a New Shift</h3>
            <p>Add a new work schedule to your organization.</p>

            <form onSubmit={createShift}>
              <div className="form-group">
                <label>Shift Name</label>
                <input
                  required
                  placeholder="Example: Morning Shift"
                  value={shiftForm.name}
                  onChange={(e) =>
                    setShiftForm({
                      ...shiftForm,
                      name: e.target.value
                    })
                  }
                />
              </div>

              <div className="two-columns">
                <div className="form-group">
                  <label>Start Time</label>
                  <input
                    type="time"
                    required
                    value={shiftForm.startTime}
                    onChange={(e) =>
                      setShiftForm({
                        ...shiftForm,
                        startTime: e.target.value
                      })
                    }
                  />
                </div>

                <div className="form-group">
                  <label>End Time</label>
                  <input
                    type="time"
                    required
                    value={shiftForm.endTime}
                    onChange={(e) =>
                      setShiftForm({
                        ...shiftForm,
                        endTime: e.target.value
                      })
                    }
                  />
                </div>
              </div>

              <button
                className="primary-btn"
                disabled={loading}
              >
                {loading ? "Creating..." : "＋ Create Shift"}
              </button>
            </form>
          </section>
        )}

        {page === "assign" && isManager && (
          <section className="panel form-panel">
            <h3>Assign a Shift to Staff</h3>
            <p>
              Allocate a work shift to a registered staff member.
            </p>

            <form onSubmit={assignShift}>
              <div className="form-group">
                <label>Staff ID</label>
                <input
                  required
                  placeholder="Enter registered staff user ID"
                  value={assignmentForm.staffId}
                  onChange={(e) =>
                    setAssignmentForm({
                      ...assignmentForm,
                      staffId: e.target.value
                    })
                  }
                />
              </div>

              <div className="form-group">
                <label>Select Shift</label>
                <select
                  required
                  value={assignmentForm.shiftId}
                  onChange={(e) =>
                    setAssignmentForm({
                      ...assignmentForm,
                      shiftId: e.target.value
                    })
                  }
                >
                  <option value="">Choose a shift</option>

                  {shifts.map((shift, index) => (
                    <option
                      key={shift.id || shift.shiftId || index}
                      value={shift.id || shift.shiftId}
                    >
                      {shift.name || shift.shiftName}
                      {" "}({shift.startTime} - {shift.endTime})
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Shift Date</label>
                <input
                  type="date"
                  required
                  value={assignmentForm.shiftDate}
                  onChange={(e) =>
                    setAssignmentForm({
                      ...assignmentForm,
                      shiftDate: e.target.value
                    })
                  }
                />
              </div>

              <button
                className="primary-btn"
                disabled={loading}
              >
                {loading ? "Assigning..." : "⇄ Assign Shift"}
              </button>
            </form>
          </section>
        )}

        {page === "assignments" && (
          <section className="panel">
            <div className="panel-heading">
              <div>
                <h3>All Assignments</h3>
                <p>Shift allocation overview</p>
              </div>
            </div>

            <AssignmentTable assignments={assignments} />
          </section>
        )}
      </main>
    </div>
  );
}

function AssignmentTable({ assignments }) {
  if (!assignments.length) {
    return (
      <p className="empty-state">
        No assignments found.
      </p>
    );
  }

  return (
    <div className="table-wrapper">
      <table>
        <thead>
          <tr>
            <th>Staff ID</th>
            <th>Shift ID</th>
            <th>Date</th>
            <th>Status</th>
          </tr>
        </thead>

        <tbody>
          {assignments.map((item, index) => (
            <tr
              key={item.id || item.assignmentId || index}
            >
              <td>
                {item.staffId || item.staff?.id || "—"}
              </td>

              <td>
                {item.shiftId || item.shift?.id || "—"}
              </td>

              <td>
                {item.shiftDate || item.date || "—"}
              </td>

              <td>
                <span className="status-badge">
                  {item.status || "Assigned"}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default App;
