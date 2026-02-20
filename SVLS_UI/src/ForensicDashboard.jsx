import React, { useState } from 'react';
import './ForensicDashboard.css';

const ForensicDashboard = () => {
  const [regNumber, setRegNumber] = useState('');
  const [logs, setLogs] = useState([]);
  const [clips, setClips] = useState([]);
  const [isStolen, setIsStolen] = useState(0);
  const [loading, setLoading] = useState(false);

  const BASE_URL = "https://bertram-balding-inappositely.ngrok-free.dev";

  // Unified API handler with ngrok bypass
  const apiRequest = async (endpoint, method = 'GET', body = null) => {
    const options = {
      method,
      headers: {
        'Content-Type': 'application/json',
        'ngrok-skip-browser-warning': 'true',
      },
    };
    if (body) options.body = JSON.stringify(body);
    const response = await fetch(`${BASE_URL}${endpoint}`, options);
    return response.json();
  };

  const handleSearch = async () => {
    if (!regNumber) return;
    setLoading(true);
    try {
      const [logData, clipData, statusData] = await Promise.all([
        apiRequest(`/logs/by-reg/${regNumber}`),
        apiRequest(`/clips/by-reg/${regNumber}`),
        apiRequest(`/vehicle-status/${regNumber}`)
      ]);
      setLogs(logData);
      setClips(clipData);
      setIsStolen(statusData.stolen);
    } catch (error) {
      console.error("Forensic Retrieval Error:", error);
    } finally {
      setLoading(false);
    }
  };

  const toggleStatus = async () => {
    if (!regNumber) return;

    // Optimistic UI Update
    const previousState = isStolen;
    const newState = isStolen === 1 ? 0 : 1;
    setIsStolen(newState);

    const endpoint = previousState ? '/unflag-vehicle' : '/flag-stolen';
    try {
      await apiRequest(endpoint, 'POST', { regNumber });
    } catch (error) {
      alert("Blockchain layer unreachable. Reverting state.");
      setIsStolen(previousState);
    }
  };

  // Helper for Date + Time formatting
  const formatDateTime = (ts) => {
    const d = new Date(ts);
    return `${d.toLocaleDateString()} ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`;
  };

  return (
    <div className="fd-container">
      <div className="fd-max-width">
        <header className="fd-header">
          <div>
            <h1 className="fd-title">SVLS Forensic Dashboard</h1>
            <p className="fd-subtitle">Edge-Cloud Monitoring System | Secure Forensic Chain</p>
          </div>
          <div style={{ textAlign: 'right' }}>
            <span className="fd-status-badge" style={{
              backgroundColor: isStolen ? '#fee2e2' : '#dcfce7',
              color: isStolen ? '#991b1b' : '#166534',
              border: `1px solid ${isStolen ? '#f87171' : '#4ade80'}`
            }}>
              ● {isStolen ? 'Vehicle Blacklisted' : 'Vehicle Secure'}
            </span>
            {/* <div style={{ fontSize: '10px', color: '#94a3b8', marginTop: '8px', fontWeight: 'bold' }}>
              TUNNEL: {BASE_URL.replace('https://', '')}
            </div> */}
          </div>
        </header>

        <section className="fd-controls">
          <div className="fd-input-group">
            <input
              className="fd-input"
              placeholder="Enter Registration (e.g. TN-37-BY-1234)"
              value={regNumber}
              onChange={(e) => setRegNumber(e.target.value)}
            />
            <button onClick={handleSearch} className="fd-btn fd-btn-primary">
              {loading ? 'Processing...' : 'Search'}
            </button>
          </div>
          <button
            onClick={toggleStatus}
            className="fd-btn"
            style={{
              backgroundColor: isStolen ? '#16a34a' : '#dc2626',
              color: 'white',
              width: '210px',
              boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
            }}
          >
            {isStolen ? 'Unflag / Restore' : 'Flag as Stolen'}
          </button>
        </section>

        <main className="fd-grid">
          <div className="fd-card">
            <div className="fd-card-header">Vehicle Access Logs (Forensic Chain)</div>
            <table className="fd-table">
              <thead>
                <tr>
                  <th>RFID UID</th>
                  <th>Detection Location</th>
                  <th>Date & Time</th>
                  <th>Integrity</th>
                </tr>
              </thead>
              <tbody>
                {logs.length > 0 ? logs.map(log => (
                  <tr key={log.id}>
                    <td className="fd-mono font-bold">{log.uid}</td>
                    <td>{log.checkpoint}</td>
                    <td style={{ color: '#64748b' }}>{formatDateTime(log.timestamp)}</td>
                    <td>
                      <span style={{
                        padding: '3px 10px',
                        borderRadius: '12px',
                        fontSize: '0.75rem',
                        fontWeight: '700',
                        letterSpacing: '0.05em',
                        backgroundColor: log.integrity === 'VALID' ? '#dcfce7' : '#fee2e2',
                        color: log.integrity === 'VALID' ? '#166534' : '#991b1b',
                        border: `1px solid ${log.integrity === 'VALID' ? '#4ade80' : '#f87171'}`
                      }}>
                        {log.integrity === 'VALID' ? '✔ VALID' : '✘ TAMPERED'}
                      </span>
                    </td>
                  </tr>
                )) : (
                  <tr><td colSpan="4" style={{ textAlign: 'center', padding: '3rem', color: '#94a3b8', fontStyle: 'italic' }}>No forensic records retrieved.</td></tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="fd-card">
            <div className="fd-card-header">Edge Evidence (Targeted Slices)</div>
            <div>
              {clips.length > 0 ? clips.map((clip, i) => {
                // 1. Extract filename from the URL 
                // Example URL: https://.../clips/KA-01-MJ-1234_2025-09-04_15-22-06.mp4
                const filename = clip.url.split('/').pop();

                // 2. Parse the parts using the underscore delimiter
                // parts will be: ["KA-01-MJ-1234", "2025-09-04", "15-22-06.mp4"]
                const parts = filename.split('_');

                const datePart = parts[1]; // "2025-09-04"
                const timePart = parts[2]?.replace('.mp4', '').replaceAll('-', ':'); // "15:22:06"

                return (
                  <div key={i} className="fd-clip-item">
                    <div style={{ fontSize: '0.85rem' }}>
                      {/* Display extracted Date and Time */}
                      <div style={{ fontWeight: '700', color: '#0f172a' }}>
                        {datePart} | {timePart}
                      </div>
                      <div style={{ fontSize: '10px', color: '#94a3b8', fontFamily: 'monospace', marginTop: '2px' }}>
                        ID: {parts[0]} (Edge_Slice)
                      </div>
                    </div>
                    <a
                      href={`${clip.url}?ngrok-skip-browser-warning=true`}
                      target="_blank"
                      rel="noreferrer"
                      style={{ fontSize: '0.75rem', color: '#2563eb', fontWeight: '800', textDecoration: 'none', border: '1px solid #dbeafe', padding: '4px 8px', borderRadius: '4px', backgroundColor: '#eff6ff' }}
                    >
                      STREAM
                    </a>
                  </div>
                );
              }) : (
                <div style={{ textAlign: 'center', padding: '3rem', color: '#94a3b8', fontSize: '0.8rem', fontStyle: 'italic' }}>
                  No clips available at edge.
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default ForensicDashboard;