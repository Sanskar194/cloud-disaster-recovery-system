
import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import {
  Activity,
  AlertTriangle,
  Archive,
  ArrowDownToLine,
  CheckCircle2,
  Clock3,
  Cloud,
  Database,
  HardDrive,
  LayoutDashboard,
  LoaderCircle,
  Plus,
  RefreshCw,
  ShieldCheck,
  Server,
  Trash2,
  XCircle,
  Zap,
} from "lucide-react";
import "./App.css";

const API = "http://127.0.0.1:5000/api";

function App() {
  const [status, setStatus] = useState(null);
  const [records, setRecords] = useState([]);
  const [logs, setLogs] = useState([]);
  const [recordName, setRecordName] = useState("");
  const [loading, setLoading] = useState(false);
  const [action, setAction] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [recovery, setRecovery] = useState(null);
  const [lastBackup, setLastBackup] = useState(null);

  const loadStatus = useCallback(async () => {
    try {
      const response = await axios.get(`${API}/status`);
      setStatus(response.data);
    } catch {
      setStatus(null);
    }
  }, []);

  const loadRecords = useCallback(async () => {
    try {
      const response = await axios.get(`${API}/records`);
      setRecords(response.data.records || []);
    } catch {
      setRecords([]);
    }
  }, []);

  const loadLogs = useCallback(async () => {
    try {
      const response = await axios.get(`${API}/logs`);
      setLogs(response.data.logs || []);
    } catch {
      setLogs([]);
    }
  }, []);

  const refreshDashboard = useCallback(async () => {
    await Promise.all([
      loadStatus(),
      loadRecords(),
      loadLogs(),
    ]);
  }, [loadStatus, loadRecords, loadLogs]);

  useEffect(() => {
    refreshDashboard();

    const interval = setInterval(refreshDashboard, 5000);

    return () => clearInterval(interval);
  }, [refreshDashboard]);

  const showMessage = (text) => {
    setMessage(text);
    setError("");
  };

  const showError = (err) => {
    const detail =
      err.response?.data?.error ||
      err.message ||
      "Something went wrong.";

    setError(detail);
    setMessage("");
  };

  const createRecord = async (event) => {
    event.preventDefault();

    if (!recordName.trim()) return;

    setLoading(true);
    setAction("record");

    try {
      const response = await axios.post(`${API}/records`, {
        name: recordName.trim(),
      });

      showMessage(response.data.message);
      setRecordName("");
      await refreshDashboard();
    } catch (err) {
      showError(err);
    } finally {
      setLoading(false);
      setAction("");
    }
  };

  const createBackup = async () => {
    setLoading(true);
    setAction("backup");

    try {
      const response = await axios.post(`${API}/backup`);

      setLastBackup(response.data);
      showMessage(
        `Backup created successfully. ${response.data.record_count} records secured.`
      );

      await refreshDashboard();
    } catch (err) {
      showError(err);
    } finally {
      setLoading(false);
      setAction("");
    }
  };

  const simulateFailure = async () => {
    const confirmed = window.confirm(
      "Simulate primary storage failure? This will delete primary record objects. The backup remains in backup storage."
    );

    if (!confirmed) return;

    setLoading(true);
    setAction("failure");

    try {
      const response = await axios.post(`${API}/failure`);

      setRecovery(null);
      showMessage(response.data.message);
      await refreshDashboard();
    } catch (err) {
      showError(err);
      await refreshDashboard();
    } finally {
      setLoading(false);
      setAction("");
    }
  };

  const restoreBackup = async () => {
    const confirmed = window.confirm(
      "Restore primary storage from the latest backup?"
    );

    if (!confirmed) return;

    setLoading(true);
    setAction("restore");

    try {
      const response = await axios.post(`${API}/restore`);

      setRecovery(response.data);
      showMessage(response.data.message);
      await refreshDashboard();
    } catch (err) {
      showError(err);
      await refreshDashboard();
    } finally {
      setLoading(false);
      setAction("");
    }
  };

  const primaryHealthy =
    status?.primary_status === "HEALTHY";

  const backupAvailable =
    status?.backup_status === "AVAILABLE";

  const formatDate = (value) => {
    if (!value) return "Not available";

    return new Date(value).toLocaleString();
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">
            <Cloud size={25} />
          </div>
          <div>
            <h2>CloudGuard</h2>
            <span>Disaster Recovery</span>
          </div>
        </div>

        <div className="nav-label">WORKSPACE</div>

        <div className="nav-item active">
          <LayoutDashboard size={19} />
          <span>Dashboard</span>
        </div>

        <div className="nav-item">
          <Database size={19} />
          <span>Storage Management</span>
        </div>

        <div className="nav-item">
          <Archive size={19} />
          <span>Backup & Recovery</span>
        </div>

        <div className="nav-item">
          <Activity size={19} />
          <span>Activity Logs</span>
        </div>

        <div className="sidebar-bottom">
          <div className="environment-card">
            <div className="environment-icon">
              <Server size={18} />
            </div>
            <div>
              <strong>Local Environment</strong>
              <span>Floci S3 Emulator</span>
            </div>
            <span className="online-dot" />
          </div>
          <p>CloudGuard DR System v1.0</p>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <div className="breadcrumb">
              Workspace <span>/</span> Dashboard
            </div>
            <h1>Disaster Recovery Dashboard</h1>
            <p className="page-subtitle">
              Monitor storage, manage backups and recover your cloud data.
            </p>
          </div>

          <button
            className="refresh-button"
            onClick={refreshDashboard}
            disabled={loading}
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </header>

        {!status && (
          <div className="alert-box error-alert">
            <XCircle size={19} />
            <div>
              <strong>Backend connection unavailable</strong>
              <p>
                Start Flask using python backend\app.py and check port 5000.
              </p>
            </div>
          </div>
        )}

        {message && (
          <div className="alert-box success-alert">
            <CheckCircle2 size={19} />
            <span>{message}</span>
            <button onClick={() => setMessage("")}>×</button>
          </div>
        )}

        {error && (
          <div className="alert-box error-alert">
            <AlertTriangle size={19} />
            <span>{error}</span>
            <button onClick={() => setError("")}>×</button>
          </div>
        )}

        <section className="section-heading">
          <div>
            <h2>Infrastructure Overview</h2>
            <p>Live storage health and system metrics</p>
          </div>
          <div className="live-indicator">
            <span />
            LIVE MONITORING
          </div>
        </section>

        <section className="storage-grid">
          <div className="storage-card">
            <div className="card-top">
              <div className="metric-icon blue-icon">
                <Database size={22} />
              </div>
              <span className={`status-pill ${primaryHealthy ? "healthy" : "failed"}`}>
                <span />
                {status?.primary_status || "UNKNOWN"}
              </span>
            </div>
            <h3>Primary Storage</h3>
            <p className="bucket-name">primary-storage</p>
            <div className="card-footer">
              <span>Primary data repository</span>
              <HardDrive size={17} />
            </div>
          </div>

          <div className="storage-card">
            <div className="card-top">
              <div className="metric-icon green-icon">
                <ShieldCheck size={22} />
              </div>
              <span className={`status-pill ${backupAvailable ? "healthy" : "failed"}`}>
                <span />
                {status?.backup_status || "UNKNOWN"}
              </span>
            </div>
            <h3>Backup Storage</h3>
            <p className="bucket-name">backup-storage</p>
            <div className="card-footer">
              <span>Disaster recovery repository</span>
              <Archive size={17} />
            </div>
          </div>

          <div className="storage-card">
            <div className="card-top">
              <div className="metric-icon purple-icon">
                <Database size={22} />
              </div>
              <span className="neutral-pill">LIVE DATA</span>
            </div>
            <h3>Stored Records</h3>
            <div className="big-number">{records.length}</div>
            <div className="card-footer">
              <span>Records in primary storage</span>
              <Activity size={17} />
            </div>
          </div>

          <div className="storage-card">
            <div className="card-top">
              <div className="metric-icon orange-icon">
                <Zap size={22} />
              </div>
              <span className="neutral-pill">RECOVERY</span>
            </div>
            <h3>Last Recovery Time</h3>
            <div className="big-number">
              {recovery
                ? `${recovery.recovery_time_seconds}s`
                : "—"}
            </div>
            <div className="card-footer">
              <span>Measured recovery duration</span>
              <Clock3 size={17} />
            </div>
          </div>
        </section>

        <section className="content-grid">
          <div className="panel records-panel">
            <div className="panel-header">
              <div>
                <h2>Record Management</h2>
                <p>Create and monitor stored records</p>
              </div>
              <span className="count-badge">
                {records.length} Records
              </span>
            </div>

            <form className="record-form" onSubmit={createRecord}>
              <input
                type="text"
                placeholder="Enter student or record name..."
                value={recordName}
                onChange={(e) => setRecordName(e.target.value)}
                disabled={loading || !primaryHealthy}
              />
              <button
                type="submit"
                className="primary-button"
                disabled={loading || !primaryHealthy || !recordName.trim()}
              >
                {action === "record" ? (
                  <LoaderCircle className="spin" size={17} />
                ) : (
                  <Plus size={18} />
                )}
                Create Record
              </button>
            </form>

            <div className="table-wrapper">
              <table className="records-table">
                <thead>
                  <tr>
                    <th>RECORD NAME</th>
                    <th>RECORD ID</th>
                    <th>CREATED AT</th>
                    <th>STATUS</th>
                  </tr>
                </thead>
                <tbody>
                  {records.length === 0 ? (
                    <tr>
                      <td colSpan="4" className="empty-state">
                        {primaryHealthy
                          ? "No records found. Create your first record."
                          : "Primary storage is unavailable."}
                      </td>
                    </tr>
                  ) : (
                    records.map((record) => (
                      <tr key={record.id}>
                        <td className="record-name">{record.name}</td>
                        <td className="record-id">
                          {record.id.slice(0, 12)}...
                        </td>
                        <td>{formatDate(record.created_at)}</td>
                        <td>
                          <span className="table-status">
                            <CheckCircle2 size={14} />
                            Stored
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="panel actions-panel">
            <div className="panel-header">
              <div>
                <h2>Recovery Operations</h2>
                <p>Manage backup and failure scenarios</p>
              </div>
            </div>

            <div className="operation-item">
              <div className="operation-icon backup-operation">
                <Archive size={20} />
              </div>
              <div className="operation-details">
                <strong>Create Backup</strong>
                <span>Snapshot all primary records</span>
              </div>
              <button
                className="operation-button"
                onClick={createBackup}
                disabled={loading || !primaryHealthy}
                title="Create backup"
              >
                {action === "backup" ? (
                  <LoaderCircle className="spin" size={17} />
                ) : (
                  <ArrowDownToLine size={18} />
                )}
              </button>
            </div>

            <div className="operation-item">
              <div className="operation-icon failure-operation">
                <AlertTriangle size={20} />
              </div>
              <div className="operation-details">
                <strong>Simulate Failure</strong>
                <span>Simulate primary storage data loss</span>
              </div>
              <button
                className="operation-button danger-operation-button"
                onClick={simulateFailure}
                disabled={loading || !primaryHealthy}
                title="Simulate failure"
              >
                {action === "failure" ? (
                  <LoaderCircle className="spin" size={17} />
                ) : (
                  <Zap size={18} />
                )}
              </button>
            </div>

            <div className="operation-item">
              <div className="operation-icon restore-operation">
                <RefreshCw size={20} />
              </div>
              <div className="operation-details">
                <strong>Restore Backup</strong>
                <span>Recover data from latest snapshot</span>
              </div>
              <button
                className="operation-button restore-operation-button"
                onClick={restoreBackup}
                disabled={loading || primaryHealthy}
                title="Restore backup"
              >
                {action === "restore" ? (
                  <LoaderCircle className="spin" size={17} />
                ) : (
                  <RefreshCw size={18} />
                )}
              </button>
            </div>

            <div className="backup-info">
              <div className="backup-info-heading">
                <ShieldCheck size={17} />
                <strong>Backup Information</strong>
              </div>
              {lastBackup ? (
                <>
                  <div className="info-row">
                    <span>Backup ID</span>
                    <strong>{lastBackup.backup_id.slice(0, 12)}...</strong>
                  </div>
                  <div className="info-row">
                    <span>Records secured</span>
                    <strong>{lastBackup.record_count}</strong>
                  </div>
                  <div className="info-row">
                    <span>Backup duration</span>
                    <strong>{lastBackup.backup_duration_seconds}s</strong>
                  </div>
                </>
              ) : (
                <p className="backup-empty">
                  Create a backup to view its details in this session.
                </p>
              )}
            </div>
          </div>
        </section>

        {recovery && (
          <section className="panel recovery-panel">
            <div className="panel-header">
              <div>
                <h2>Latest Recovery Report</h2>
                <p>Actual results returned by the Flask backend</p>
              </div>
              <span className="status-pill healthy">
                <span />
                RECOVERY SUCCESSFUL
              </span>
            </div>

            <div className="recovery-metrics">
              <div>
                <span>Recovered Records</span>
                <strong className="success-text">
                  {recovery.recovered_records}
                </strong>
              </div>
              <div>
                <span>Lost Records</span>
                <strong className="danger-text">
                  {recovery.lost_records_count}
                </strong>
              </div>
              <div>
                <span>Recovery Duration</span>
                <strong>{recovery.recovery_time_seconds}s</strong>
              </div>
            </div>

            <h3 className="lost-heading">Records not present in the backup</h3>

            {recovery.lost_records?.length ? (
              <div className="lost-list">
                {recovery.lost_records.map((record) => (
                  <div className="lost-record" key={record.id}>
                    <XCircle size={17} />
                    <span>{record.name}</span>
                    <small>{record.id}</small>
                  </div>
                ))}
              </div>
            ) : (
              <p className="empty-state">No records were lost.</p>
            )}
          </section>
        )}

        <section className="panel activity-panel">
          <div className="panel-header">
            <div>
              <h2>System Activity</h2>
              <p>Recent operations recorded by the backend</p>
            </div>
            <Activity size={20} />
          </div>

          {logs.length === 0 ? (
            <p className="empty-state">No activity recorded yet.</p>
          ) : (
            <div className="activity-list">
              {[...logs].reverse().slice(0, 8).map((log, index) => (
                <div className="activity-row" key={`${log.timestamp}-${index}`}>
                  <div className="activity-dot" />
                  <div>
                    <strong>{log.message}</strong>
                    <span>{formatDate(log.timestamp)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <footer className="footer">
          <span>CloudGuard Disaster Recovery System</span>
          <span>React + Flask + Floci S3</span>
          <span>Local simulation environment</span>
        </footer>
      </main>
    </div>
  );
}

export default App;
