import React, { useEffect, useState } from 'react';
import { getSummaryReport, exportCSV, exportJSON } from '../utils/api';

export default function ReportsPage({ category }) {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    getSummaryReport(category || null)
      .then(setReport)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [category]);

  const scoreColor = (s) => s >= 60 ? '#2ecc71' : s >= 40 ? '#f39c12' : '#e74c3c';

  return (
    <div style={{ padding: '2rem', maxWidth: 900 }}>
      <div style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ fontFamily: 'Syne', fontWeight: 800, fontSize: '1.8rem', margin: 0 }}>Reports</h1>
        <p style={{ color: '#64748b', margin: '4px 0 0' }}>Summary report and data export</p>
      </div>

      {/* Export Buttons */}
      <div className="card" style={{ marginBottom: '1rem' }}>
        <h3 style={{ margin: '0 0 1rem', fontSize: '0.9rem', color: '#94a3b8' }}>Export Data</h3>
        <div style={{ display: 'flex', gap: 12 }}>
          <button className="btn-primary" onClick={() => exportCSV(category || null)}>
            ⬇ Download CSV
          </button>
          <button onClick={() => exportJSON(category || null)}
            style={{ background: 'rgba(46,204,113,0.15)', color: '#2ecc71', border: '1px solid rgba(46,204,113,0.3)', borderRadius: 8, padding: '6px 16px', cursor: 'pointer', fontWeight: 600, fontSize: '0.875rem' }}>
            ⬇ Download JSON
          </button>
        </div>
      </div>

      {/* Summary Report */}
      {loading ? (
        <div style={{ color: '#4f6ef7', fontFamily: 'Syne', padding: '2rem' }}>Generating report...</div>
      ) : report && !report.message ? (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
            {[
              { label: 'Total Reviews', value: report.total_reviews, color: '#4f6ef7' },
              { label: 'Avg Score', value: report.avg_sentiment_score?.toFixed(2), color: report.avg_sentiment_score >= 0 ? '#2ecc71' : '#e74c3c' },
              { label: 'Positive', value: report.sentiment_breakdown?.positive, color: '#2ecc71' },
              { label: 'Negative', value: report.sentiment_breakdown?.negative, color: '#e74c3c' },
              { label: 'Neutral', value: report.sentiment_breakdown?.neutral, color: '#95a5a6' },
              { label: 'Spam Removed', value: report.spam_count, color: '#f39c12' },
              { label: 'Multilingual', value: report.multilingual_count, color: '#9b59b6' },
            ].map(s => (
              <div key={s.label} className="card" style={{ textAlign: 'center', padding: '1rem' }}>
                <div style={{ fontFamily: 'Syne', fontWeight: 700, fontSize: '1.8rem', color: s.color }}>{s.value ?? 0}</div>
                <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: 2 }}>{s.label}</div>
              </div>
            ))}
          </div>

          {/* Top Features */}
          {report.top_features?.length > 0 && (
            <div className="card" style={{ marginBottom: '1rem' }}>
              <h3 style={{ margin: '0 0 1rem', fontSize: '0.9rem', color: '#94a3b8' }}>🏆 Top Performing Features</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {report.top_features.map(f => {
                  const pct = Math.round((f.avg_score + 1) * 50);
                  return (
                    <div key={f.feature} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <div style={{ width: 80, fontSize: '0.85rem', color: '#94a3b8', textTransform: 'capitalize' }}>{f.feature}</div>
                      <div style={{ flex: 1, background: 'rgba(255,255,255,0.05)', borderRadius: 6, height: 10 }}>
                        <div style={{ width: `${pct}%`, height: '100%', background: scoreColor(pct), borderRadius: 6 }} />
                      </div>
                      <div style={{ width: 36, fontFamily: 'JetBrains Mono', fontSize: '0.8rem', color: scoreColor(pct) }}>{pct}</div>
                      <div style={{ width: 40, fontSize: '0.7rem', color: '#475569' }}>{f.count}x</div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Worst Features */}
          {report.worst_features?.length > 0 && (
            <div className="card">
              <h3 style={{ margin: '0 0 1rem', fontSize: '0.9rem', color: '#e74c3c' }}>⚠ Needs Attention</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {report.worst_features.map(f => {
                  const pct = Math.round((f.avg_score + 1) * 50);
                  return (
                    <div key={f.feature} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <div style={{ width: 80, fontSize: '0.85rem', color: '#94a3b8', textTransform: 'capitalize' }}>{f.feature}</div>
                      <div style={{ flex: 1, background: 'rgba(255,255,255,0.05)', borderRadius: 6, height: 10 }}>
                        <div style={{ width: `${pct}%`, height: '100%', background: scoreColor(pct), borderRadius: 6 }} />
                      </div>
                      <div style={{ width: 36, fontFamily: 'JetBrains Mono', fontSize: '0.8rem', color: scoreColor(pct) }}>{pct}</div>
                      <div style={{ width: 40, fontSize: '0.7rem', color: '#475569' }}>{f.count}x</div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="card" style={{ textAlign: 'center', color: '#475569', padding: '3rem' }}>
          <div style={{ fontSize: '2rem', marginBottom: 12 }}>📭</div>
          <div>No report data available yet. Analyze some reviews first!</div>
        </div>
      )}
    </div>
  );
}
