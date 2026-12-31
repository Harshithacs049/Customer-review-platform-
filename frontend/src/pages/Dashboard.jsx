import React, { useEffect, useState } from 'react';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, CartesianGrid } from 'recharts';
import { getStats, getFeatureSentiment, getTimeseries } from '../utils/api';

const COLORS = { positive: '#2ecc71', negative: '#e74c3c', neutral: '#95a5a6' };

const CLUSTER_META = {
  highly_satisfied:    { label: 'Highly Satisfied', color: '#2ecc71', emoji: '🌟' },
  satisfied:           { label: 'Satisfied',         color: '#27ae60', emoji: '😊' },
  neutral_mixed:       { label: 'Neutral / Mixed',   color: '#95a5a6', emoji: '😐' },
  dissatisfied:        { label: 'Dissatisfied',      color: '#e67e22', emoji: '😞' },
  highly_dissatisfied: { label: 'Very Unhappy',      color: '#e74c3c', emoji: '😡' },
  sarcastic_negative:  { label: 'Sarcastic',         color: '#9b59b6', emoji: '🙄' },
  emoji_heavy:         { label: 'Emoji-Heavy',       color: '#3498db', emoji: '😍' },
  spam:                { label: 'Spam',              color: '#7f8c8d', emoji: '🤖' },
};

const PRIORITY_COLOR = { high: '#e74c3c', medium: '#f39c12', low: '#3498db' };

function StatCard({ label, value, sub, color }) {
  return (
    <div className="card" style={{ flex: 1, minWidth: 140 }}>
      <div style={{ fontSize: '0.75rem', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.08em' }}>{label}</div>
      <div style={{ fontSize: '2rem', fontFamily: 'Syne', fontWeight: 700, color: color || '#e2e8f0', marginTop: 4 }}>{value}</div>
      {sub && <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: 2 }}>{sub}</div>}
    </div>
  );
}

export default function Dashboard({ category }) {
  const [stats, setStats] = useState(null);
  const [features, setFeatures] = useState({});
  const [timeseries, setTimeseries] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      getStats(category || null),
      getFeatureSentiment(category || null),
      getTimeseries(category || null)
    ]).then(([s, f, t]) => {
      setStats(s);
      setFeatures(f.features || {});
      setTimeseries(t.timeseries || []);
    }).catch(console.error).finally(() => setLoading(false));
  }, [category]);

  if (loading) return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:'60vh', color:'#4f6ef7', fontFamily:'Syne' }}>
      Loading insights...
    </div>
  );

  const pieData = stats ? [
    { name: 'Positive', value: stats.positive },
    { name: 'Negative', value: stats.negative },
    { name: 'Neutral',  value: stats.neutral },
  ] : [];

  const featureData = Object.entries(features).map(([feat, data]) => ({
    feature: feat.charAt(0).toUpperCase() + feat.slice(1),
    score: Math.round((data.avg_score + 1) * 50),
    count: data.count,
  })).sort((a, b) => b.score - a.score);

  const scoreColor = (s) => s >= 60 ? '#2ecc71' : s >= 40 ? '#f39c12' : '#e74c3c';

  const clusters = stats?.clusters || {};
  const improvements = stats?.improvements || [];

  return (
    <div style={{ padding: '2rem', maxWidth: 1200 }}>
      <div style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ fontFamily: 'Syne', fontWeight: 800, fontSize: '1.8rem', margin: 0 }}>
          Dashboard {category && <span style={{ color: '#4f6ef7', fontSize: '1rem' }}>— {category}</span>}
        </h1>
        <p style={{ color: '#64748b', margin: '4px 0 0' }}>AI-powered review analytics overview</p>
      </div>

      {/* Stat Cards */}
      <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginBottom: '1.5rem' }}>
        <StatCard label="Total Reviews" value={stats?.total || 0} />
        <StatCard label="Avg Sentiment" value={stats?.avg_score?.toFixed(2) || '0.00'}
          color={stats?.avg_score >= 0 ? '#2ecc71' : '#e74c3c'} sub="Score (-1 to +1)" />
        <StatCard label="Positive" value={stats?.positive || 0} color="#2ecc71" />
        <StatCard label="Negative" value={stats?.negative || 0} color="#e74c3c" />
        <StatCard label="Neutral"  value={stats?.neutral  || 0} color="#95a5a6" />
        <StatCard label="Spam Flagged" value={stats?.spam || 0} color="#f39c12" />
      </div>

      {/* Charts Row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '1rem', marginBottom: '1rem' }}>
        <div className="card">
          <h3 style={{ margin: '0 0 1rem', fontSize: '0.9rem', color: '#94a3b8' }}>Sentiment Distribution</h3>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={pieData} cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={3} dataKey="value">
                {pieData.map((entry, i) => (
                  <Cell key={i} fill={COLORS[entry.name.toLowerCase()]} />
                ))}
              </Pie>
              <Tooltip formatter={(v, n) => [v, n]} contentStyle={{ background: '#1e2d3d', border: 'none', borderRadius: 8 }} />
            </PieChart>
          </ResponsiveContainer>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 16, marginTop: 8 }}>
            {pieData.map(d => (
              <div key={d.name} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.75rem' }}>
                <div style={{ width: 8, height: 8, borderRadius: '50%', background: COLORS[d.name.toLowerCase()] }} />
                <span style={{ color: '#94a3b8' }}>{d.name}: {d.value}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <h3 style={{ margin: '0 0 1rem', fontSize: '0.9rem', color: '#94a3b8' }}>Sentiment Over Time</h3>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={timeseries}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
              <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#64748b' }} />
              <YAxis domain={[-1, 1]} tick={{ fontSize: 10, fill: '#64748b' }} />
              <Tooltip contentStyle={{ background: '#1e2d3d', border: 'none', borderRadius: 8 }} />
              <Line type="monotone" dataKey="avg_score" stroke="#4f6ef7" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Cluster Overview */}
      {Object.keys(clusters).length > 0 && (
        <div className="card" style={{ marginBottom: '1rem' }}>
          <h3 style={{ margin: '0 0 1rem', fontSize: '0.9rem', color: '#94a3b8' }}>🗂️ Review Clusters</h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
            {Object.entries(clusters).sort((a,b) => b[1].count - a[1].count).map(([key, data]) => {
              const meta = CLUSTER_META[key] || { label: key, color: '#64748b', emoji: '📦' };
              return (
                <div key={key} style={{
                  background: `${meta.color}15`, border: `1px solid ${meta.color}40`,
                  borderRadius: 10, padding: '0.75rem 1rem', minWidth: 130
                }}>
                  <div style={{ fontSize: '1.5rem' }}>{meta.emoji}</div>
                  <div style={{ fontWeight: 700, fontSize: '1.2rem', color: meta.color }}>{data.count}</div>
                  <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: 2 }}>{meta.label}</div>
                  <div style={{ fontSize: '0.7rem', color: '#475569', marginTop: 2 }}>avg: {data.avg_score?.toFixed(2)}</div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* What to Improve */}
      {improvements.length > 0 && (
        <div className="card" style={{ marginBottom: '1rem' }}>
          <h3 style={{ margin: '0 0 1rem', fontSize: '0.9rem', color: '#94a3b8' }}>🔧 Owner Action Items — What to Improve</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {improvements.map((imp, i) => (
              <div key={i} style={{
                display: 'flex', gap: 12, alignItems: 'flex-start',
                background: '#0d1220', borderRadius: 8, padding: '0.75rem 1rem',
                borderLeft: `3px solid ${PRIORITY_COLOR[imp.priority] || '#64748b'}`
              }}>
                <div style={{
                  minWidth: 60, fontSize: '0.65rem', fontWeight: 700,
                  color: PRIORITY_COLOR[imp.priority], textTransform: 'uppercase', paddingTop: 2
                }}>{imp.priority}</div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.85rem', textTransform: 'capitalize', marginBottom: 4 }}>
                    {imp.area} <span style={{ color: '#475569', fontWeight: 400 }}>({imp.mention_count} reviews mention this)</span>
                  </div>
                  <div style={{ fontSize: '0.82rem', color: '#94a3b8', lineHeight: 1.5 }}>{imp.top_suggestion}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Feature Bars */}
      {featureData.length > 0 && (
        <div className="card">
          <h3 style={{ margin: '0 0 1.2rem', fontSize: '0.9rem', color: '#94a3b8' }}>Feature Sentiment Scores (0–100)</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {featureData.map(f => (
              <div key={f.feature} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ width: 90, fontSize: '0.8rem', color: '#94a3b8', flexShrink: 0 }}>{f.feature}</div>
                <div style={{ flex: 1, background: 'rgba(255,255,255,0.05)', borderRadius: 6, height: 12, overflow: 'hidden' }}>
                  <div style={{ width: `${f.score}%`, height: '100%', background: scoreColor(f.score), borderRadius: 6, transition: 'width 0.6s ease' }} />
                </div>
                <div style={{ width: 36, fontSize: '0.8rem', fontFamily: 'JetBrains Mono', color: scoreColor(f.score), textAlign: 'right' }}>{f.score}</div>
                <div style={{ width: 40, fontSize: '0.7rem', color: '#475569' }}>{f.count}x</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {!stats?.total && (
        <div className="card" style={{ textAlign: 'center', color: '#475569', marginTop: '2rem', padding: '3rem' }}>
          <div style={{ fontSize: '3rem', marginBottom: 12 }}>📭</div>
          <div style={{ fontFamily: 'Syne', fontSize: '1.1rem', marginBottom: 8 }}>No reviews yet</div>
          <div style={{ fontSize: '0.85rem' }}>Go to "Analyze Review" or "Bulk Upload" to get started.</div>
        </div>
      )}
    </div>
  );
}
