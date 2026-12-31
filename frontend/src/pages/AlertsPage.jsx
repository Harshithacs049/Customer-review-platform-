import React, { useEffect, useState, useCallback } from 'react';
import { getActiveAlerts, getTrendPercentages, getDuplicates, loadDataset } from '../utils/api';

function AlertCard({ alert }) {
  const icons = { critical: '🚨', warning: '⚠️', info: 'ℹ️', success: '🌟' };
  const borders = { critical: '#e74c3c', warning: '#f39c12', info: '#3498db', success: '#2ecc71' };
  return (
    <div style={{
      background: '#131929', borderRadius: 12, padding: '1.25rem',
      borderLeft: `4px solid ${borders[alert.severity] || '#4f6ef7'}`,
      marginBottom: '0.75rem', animation: 'fadeIn 0.3s ease'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <span style={{ fontSize: '1.2rem' }}>{icons[alert.severity]}</span>
          <span style={{ fontFamily: 'Syne', fontWeight: 700, fontSize: '0.95rem', color: '#e2e8f0' }}>
            {alert.title}
          </span>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexShrink: 0 }}>
          {alert.delta !== 0 && (
            <span style={{
              fontFamily: 'JetBrains Mono', fontSize: '0.8rem', fontWeight: 700,
              color: alert.delta > 0 ? '#e74c3c' : '#2ecc71'
            }}>
              {alert.delta > 0 ? '▲' : '▼'} {Math.abs(alert.delta)}%
            </span>
          )}
          <span style={{
            fontSize: '0.7rem', padding: '2px 10px', borderRadius: 20, fontWeight: 700,
            background: `${borders[alert.severity]}22`, color: borders[alert.severity]
          }}>
            {alert.severity.toUpperCase()}
          </span>
        </div>
      </div>
      <p style={{ margin: '0 0 10px', fontSize: '0.85rem', color: '#94a3b8', lineHeight: 1.6 }}>
        {alert.message}
      </p>
      <div style={{
        background: 'rgba(79,110,247,0.08)', borderRadius: 8, padding: '8px 12px',
        fontSize: '0.8rem', color: '#64748b', borderLeft: '2px solid #4f6ef7'
      }}>
        💡 <strong style={{ color: '#4f6ef7' }}>Recommended Action:</strong> {alert.action}
      </div>
    </div>
  );
}

function TrendPercentageCard({ trend }) {
  const isRising = trend.trend === 'rising';
  return (
    <div style={{ background: '#0d1220', borderRadius: 10, padding: '1rem', border: '1px solid rgba(255,255,255,0.05)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
        <span style={{ fontWeight: 600, fontSize: '0.85rem', textTransform: 'capitalize', color: '#e2e8f0' }}>
          {trend.feature}
        </span>
        <span style={{ fontSize: '0.75rem', color: isRising ? '#e74c3c' : '#2ecc71', fontWeight: 700 }}>
          {isRising ? '▲ Rising' : '▼ Falling'}
        </span>
      </div>
      <p style={{ margin: '0 0 8px', fontSize: '0.8rem', color: '#94a3b8', lineHeight: 1.5 }}>
        {trend.label}
      </p>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: '0.65rem', color: '#475569', marginBottom: 3 }}>Recent 50</div>
          <div style={{ background: 'rgba(255,255,255,0.05)', borderRadius: 4, height: 8 }}>
            <div style={{ width: `${Math.min(trend.recent_complaint_pct, 100)}%`, height: '100%',
                          background: isRising ? '#e74c3c' : '#2ecc71', borderRadius: 4 }} />
          </div>
        </div>
        <div style={{ fontFamily: 'JetBrains Mono', fontSize: '0.9rem', fontWeight: 700,
                      color: isRising ? '#e74c3c' : '#2ecc71', minWidth: 45 }}>
          {trend.recent_complaint_pct}%
        </div>
      </div>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginTop: 6 }}>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: '0.65rem', color: '#475569', marginBottom: 3 }}>Previous 50</div>
          <div style={{ background: 'rgba(255,255,255,0.05)', borderRadius: 4, height: 8 }}>
            <div style={{ width: `${Math.min(trend.prev_complaint_pct, 100)}%`, height: '100%',
                          background: '#475569', borderRadius: 4 }} />
          </div>
        </div>
        <div style={{ fontFamily: 'JetBrains Mono', fontSize: '0.9rem', color: '#475569', minWidth: 45 }}>
          {trend.prev_complaint_pct}%
        </div>
      </div>
    </div>
  );
}

export default function AlertsPage({ category }) {
  const [alerts, setAlerts]       = useState([]);
  const [trends, setTrends]       = useState([]);
  const [duplicates, setDups]     = useState([]);
  const [loading, setLoading]     = useState(true);
  const [loadingDS, setLoadingDS] = useState(false);
  const [dsMsg, setDsMsg]         = useState('');
  const [lastRefresh, setLastRefresh] = useState(new Date());

  const refresh = useCallback(() => {
    setLoading(true);
    Promise.all([
      getActiveAlerts(category || null),
      getTrendPercentages(category || null),
      getDuplicates(category || null),
    ]).then(([a, t, d]) => {
      setAlerts(a.alerts || []);
      setTrends(t.trend_percentages || []);
      setDups(d.duplicate_clusters || []);
      setLastRefresh(new Date());
    }).catch(console.error).finally(() => setLoading(false));
  }, [category]);

  useEffect(() => { refresh(); }, [refresh]);

  // Auto-refresh every 30s
  useEffect(() => {
    const id = setInterval(refresh, 30000);
    return () => clearInterval(id);
  }, [refresh]);

  const handleLoadDataset = async () => {
    setLoadingDS(true);
    setDsMsg('');
    try {
      const r = await loadDataset();
      setDsMsg(r.message);
      setTimeout(refresh, 5000);
    } catch { setDsMsg('Failed to load dataset. Check backend.'); }
    finally { setLoadingDS(false); }
  };

  const criticalCount = alerts.filter(a => a.severity === 'critical').length;

  return (
    <div style={{ padding: '2rem', maxWidth: 1100 }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <h1 style={{ fontFamily: 'Syne', fontWeight: 800, fontSize: '1.8rem', margin: 0 }}>
              Alert Center
            </h1>
            {criticalCount > 0 && (
              <span style={{ background: '#e74c3c', color: '#fff', borderRadius: 20,
                             padding: '2px 12px', fontSize: '0.8rem', fontWeight: 700,
                             animation: 'pulse 1.5s infinite' }}>
                {criticalCount} CRITICAL
              </span>
            )}
          </div>
          <p style={{ color: '#64748b', margin: '4px 0 0', fontSize: '0.85rem' }}>
            Auto-refreshes every 30s · Last updated: {lastRefresh.toLocaleTimeString()}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button onClick={handleLoadDataset} disabled={loadingDS}
            style={{ background: 'rgba(46,204,113,0.15)', color: '#2ecc71',
                     border: '1px solid rgba(46,204,113,0.3)', borderRadius: 8,
                     padding: '8px 16px', cursor: 'pointer', fontWeight: 600, fontSize: '0.85rem' }}>
            {loadingDS ? '⏳ Loading...' : '📦 Load 501 Review Dataset'}
          </button>
          <button onClick={refresh}
            style={{ background: 'rgba(79,110,247,0.15)', color: '#4f6ef7',
                     border: '1px solid rgba(79,110,247,0.3)', borderRadius: 8,
                     padding: '8px 16px', cursor: 'pointer', fontWeight: 600, fontSize: '0.85rem' }}>
            🔄 Refresh
          </button>
        </div>
      </div>

      {dsMsg && (
        <div style={{ background: 'rgba(46,204,113,0.1)', border: '1px solid rgba(46,204,113,0.2)',
                      borderRadius: 8, padding: '10px 16px', marginBottom: '1rem',
                      color: '#2ecc71', fontSize: '0.85rem' }}>
          ✅ {dsMsg}
        </div>
      )}

      {loading ? (
        <div style={{ color: '#4f6ef7', fontFamily: 'Syne', padding: '3rem', textAlign: 'center' }}>
          Scanning for alerts...
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>

          {/* Active Alerts */}
          <div style={{ gridColumn: '1 / -1' }}>
            <h2 style={{ fontFamily: 'Syne', fontSize: '1rem', color: '#94a3b8', margin: '0 0 1rem' }}>
              🔔 Active Alerts ({alerts.length})
            </h2>
            {alerts.length === 0 ? (
              <div className="card" style={{ textAlign: 'center', color: '#475569', padding: '2rem' }}>
                <div style={{ fontSize: '2rem', marginBottom: 8 }}>✅</div>
                <div>No alerts! Load the dataset or analyze more reviews to see alerts.</div>
              </div>
            ) : alerts.map(a => <AlertCard key={a.id} alert={a} />)}
          </div>

          {/* Trend Percentages — Judge-facing format */}
          <div>
            <h2 style={{ fontFamily: 'Syne', fontSize: '1rem', color: '#94a3b8', margin: '0 0 1rem' }}>
              📊 Complaint Trend Percentages
            </h2>
            {trends.length === 0 ? (
              <div className="card" style={{ color: '#475569', fontSize: '0.85rem', padding: '1.5rem', textAlign: 'center' }}>
                Load the dataset to see trend percentages.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {trends.map(t => <TrendPercentageCard key={t.feature} trend={t} />)}
              </div>
            )}
          </div>

          {/* Duplicate Clusters */}
          <div>
            <h2 style={{ fontFamily: 'Syne', fontSize: '1rem', color: '#94a3b8', margin: '0 0 1rem' }}>
              🔁 Near-Duplicate Clusters
            </h2>
            {duplicates.length === 0 ? (
              <div className="card" style={{ color: '#475569', fontSize: '0.85rem', padding: '1.5rem', textAlign: 'center' }}>
                No duplicate clusters detected yet.
              </div>
            ) : duplicates.map((d, i) => (
              <div key={i} style={{ background: '#131929', borderRadius: 10, padding: '1rem',
                                    marginBottom: '0.75rem', border: '1px solid rgba(255,165,0,0.2)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span style={{ fontWeight: 600, color: '#f39c12', fontSize: '0.85rem' }}>
                    {d.count} similar reviews
                  </span>
                  <span style={{ fontSize: '0.7rem', color: '#475569' }}>Similarity: {d.similarity}</span>
                </div>
                <p style={{ margin: 0, fontSize: '0.8rem', color: '#64748b', fontStyle: 'italic' }}>
                  "{d.sample}..."
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      <style>{`
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.6} }
        @keyframes fadeIn { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:translateY(0)} }
      `}</style>
    </div>
  );
}
