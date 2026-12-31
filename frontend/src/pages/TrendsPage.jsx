import React, { useEffect, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Cell, RadarChart, PolarGrid, PolarAngleAxis, Radar } from 'recharts';
import { getTimeseries, getFeatureTrends, getAITrendAnalysis, getAnomalies, getImprovements, getClusters } from '../utils/api';

const CLUSTER_META = {
  highly_satisfied:    { label:'Highly Satisfied', color:'#2ecc71', emoji:'🌟' },
  satisfied:           { label:'Satisfied',         color:'#27ae60', emoji:'😊' },
  neutral_mixed:       { label:'Neutral/Mixed',     color:'#95a5a6', emoji:'😐' },
  dissatisfied:        { label:'Dissatisfied',      color:'#e67e22', emoji:'😞' },
  highly_dissatisfied: { label:'Very Unhappy',      color:'#e74c3c', emoji:'😡' },
  sarcastic_negative:  { label:'Sarcastic',         color:'#9b59b6', emoji:'🙄' },
  emoji_heavy:         { label:'Emoji-Heavy',       color:'#3498db', emoji:'😍' },
  spam:                { label:'Spam',              color:'#7f8c8d', emoji:'🤖' },
};

function AlertLevel({ level }) {
  const colors = { low:'#2ecc71', medium:'#f39c12', high:'#e74c3c' };
  return (
    <span style={{ background:`${colors[level]}22`, color:colors[level], padding:'3px 12px', borderRadius:20, fontSize:'0.8rem', fontWeight:600 }}>
      {level?.toUpperCase()} ALERT
    </span>
  );
}

export default function TrendsPage({ category }) {
  const [timeseries, setTimeseries]     = useState([]);
  const [featureTrends, setFeatureTrends] = useState([]);
  const [aiAnalysis, setAiAnalysis]     = useState(null);
  const [anomalies, setAnomalies]       = useState([]);
  const [improvements, setImprovements] = useState([]);
  const [clusters, setClusters]         = useState({});
  const [loading, setLoading]           = useState(true);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      getTimeseries(category||null),
      getFeatureTrends(category||null),
      getAITrendAnalysis(category||null),
      getAnomalies(category||null),
      getImprovements(category||null),
      getClusters(category||null),
    ]).then(([t, f, ai, an, imp, cl]) => {
      setTimeseries(t.timeseries||[]);
      setFeatureTrends(f.feature_trends||[]);
      setAiAnalysis(ai.ai_trend_analysis||null);
      setAnomalies(an.anomalies||[]);
      setImprovements(imp.improvements||[]);
      setClusters(cl.clusters||{});
    }).catch(console.error).finally(() => setLoading(false));
  }, [category]);

  const scoreColor = (s) => s >= 0 ? '#2ecc71' : '#e74c3c';
  const PRIORITY_COLOR = { high:'#e74c3c', medium:'#f39c12', low:'#3498db' };

  // Radar data from feature trends
  const radarData = featureTrends.map(f => ({
    feature: f.feature?.charAt(0).toUpperCase() + f.feature?.slice(1),
    score: Math.round((f.avg_score + 1) * 50),
  }));

  // Cluster bar data
  const clusterBarData = Object.entries(clusters)
    .map(([key, data]) => ({
      name: (CLUSTER_META[key]?.emoji || '') + ' ' + (CLUSTER_META[key]?.label || key),
      count: data.count,
      avg: data.avg_score,
      color: CLUSTER_META[key]?.color || '#64748b',
    }))
    .sort((a, b) => b.count - a.count);

  if (loading) return <div style={{ padding:'3rem', color:'#4f6ef7', fontFamily:'Syne' }}>Loading trend data...</div>;

  return (
    <div style={{ padding:'2rem', maxWidth:1150 }}>
      <div style={{ marginBottom:'1.5rem' }}>
        <h1 style={{ fontFamily:'Syne', fontWeight:800, fontSize:'1.8rem', margin:0 }}>Trends & Insights</h1>
        <p style={{ color:'#64748b', margin:'4px 0 0' }}>Time-series, cluster analysis, improvement roadmap & AI summaries</p>
      </div>

      {/* Timeseries */}
      <div className="card" style={{ marginBottom:'1rem' }}>
        <h3 style={{ margin:'0 0 1rem', fontSize:'0.9rem', color:'#94a3b8' }}>Sentiment Over Time</h3>
        {timeseries.length === 0 ? (
          <div style={{ textAlign:'center', color:'#475569', padding:'2rem' }}>Not enough data yet. Analyze more reviews!</div>
        ) : (
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={timeseries}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
              <XAxis dataKey="date" tick={{ fontSize:10, fill:'#64748b' }} />
              <YAxis domain={[-1,1]} tick={{ fontSize:10, fill:'#64748b' }} />
              <Tooltip contentStyle={{ background:'#1e2d3d', border:'none', borderRadius:8 }} />
              <Line type="monotone" dataKey="avg_score" stroke="#4f6ef7" strokeWidth={2} dot={{ r:3, fill:'#4f6ef7' }} name="Avg Score" />
              <Line type="monotone" dataKey="positive" stroke="#2ecc71" strokeWidth={1.5} dot={false} name="Positive" />
              <Line type="monotone" dataKey="negative" stroke="#e74c3c" strokeWidth={1.5} dot={false} name="Negative" />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Cluster Distribution */}
      {clusterBarData.length > 0 && (
        <div className="card" style={{ marginBottom:'1rem' }}>
          <h3 style={{ margin:'0 0 1rem', fontSize:'0.9rem', color:'#94a3b8' }}>🗂️ Review Cluster Distribution</h3>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={clusterBarData} margin={{ left:10, bottom:30 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
              <XAxis dataKey="name" tick={{ fontSize:9, fill:'#94a3b8' }} angle={-15} textAnchor="end" />
              <YAxis tick={{ fontSize:10, fill:'#64748b' }} />
              <Tooltip contentStyle={{ background:'#1e2d3d', border:'none', borderRadius:8 }} />
              <Bar dataKey="count" radius={[4,4,0,0]}>
                {clusterBarData.map((entry, i) => (
                  <Cell key={i} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Feature Trends — Bar + Radar */}
      {featureTrends.length > 0 && (
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'1rem', marginBottom:'1rem' }}>
          <div className="card">
            <h3 style={{ margin:'0 0 1rem', fontSize:'0.9rem', color:'#94a3b8' }}>Feature Sentiment Scores</h3>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={featureTrends} layout="vertical" margin={{ left:10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                <XAxis type="number" domain={[-1,1]} tick={{ fontSize:10, fill:'#64748b' }} />
                <YAxis dataKey="feature" type="category" width={72} tick={{ fontSize:11, fill:'#94a3b8', textTransform:'capitalize' }} />
                <Tooltip contentStyle={{ background:'#1e2d3d', border:'none', borderRadius:8 }} />
                <Bar dataKey="avg_score" radius={[0,4,4,0]}>
                  {featureTrends.map((entry, i) => (
                    <Cell key={i} fill={scoreColor(entry.avg_score)} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {radarData.length >= 3 && (
            <div className="card">
              <h3 style={{ margin:'0 0 1rem', fontSize:'0.9rem', color:'#94a3b8' }}>Feature Health Radar</h3>
              <ResponsiveContainer width="100%" height={200}>
                <RadarChart cx="50%" cy="50%" outerRadius={75} data={radarData}>
                  <PolarGrid stroke="rgba(255,255,255,0.08)" />
                  <PolarAngleAxis dataKey="feature" tick={{ fontSize:9, fill:'#94a3b8' }} />
                  <Radar name="Score" dataKey="score" stroke="#4f6ef7" fill="#4f6ef7" fillOpacity={0.25} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      )}

      {/* Effective Trends — Improvement Roadmap */}
      {improvements.length > 0 && (
        <div className="card" style={{ marginBottom:'1rem' }}>
          <h3 style={{ margin:'0 0 1rem', fontSize:'0.9rem', color:'#94a3b8' }}>📈 Effective Trends — What Needs Fixing (Ranked by Frequency)</h3>
          <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
            {improvements.map((imp, i) => (
              <div key={i} style={{
                display:'flex', gap:12, alignItems:'flex-start', background:'#0d1220',
                borderRadius:8, padding:'0.75rem 1rem',
                borderLeft:`3px solid ${PRIORITY_COLOR[imp.priority]||'#64748b'}`
              }}>
                <div style={{ minWidth:28, fontFamily:'Syne', fontWeight:700, color:'#475569', fontSize:'0.8rem' }}>#{i+1}</div>
                <div style={{ flex:1 }}>
                  <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:4 }}>
                    <span style={{ fontWeight:700, fontSize:'0.85rem', textTransform:'capitalize' }}>{imp.area}</span>
                    <span style={{ background:`${PRIORITY_COLOR[imp.priority]}20`, color:PRIORITY_COLOR[imp.priority], fontSize:'0.65rem', padding:'2px 8px', borderRadius:20, fontWeight:700, textTransform:'uppercase' }}>
                      {imp.priority}
                    </span>
                    <span style={{ color:'#475569', fontSize:'0.75rem' }}>mentioned {imp.mention_count}x</span>
                  </div>
                  <div style={{ fontSize:'0.83rem', color:'#94a3b8', lineHeight:1.5 }}>{imp.top_suggestion}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* AI Trend Analysis */}
      {aiAnalysis && !aiAnalysis.error && (
        <div className="card" style={{ marginBottom:'1rem' }}>
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'1rem' }}>
            <h3 style={{ margin:0, fontSize:'0.9rem', color:'#94a3b8' }}>🤖 AI Trend Analysis</h3>
            {aiAnalysis.alert_level && <AlertLevel level={aiAnalysis.alert_level} />}
          </div>
          <p style={{ color:'#94a3b8', fontSize:'0.9rem', margin:'0 0 1rem', lineHeight:1.6 }}>
            {aiAnalysis.trend_summary}
          </p>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'1rem' }}>
            {aiAnalysis.improving_features?.length > 0 && (
              <div>
                <div style={{ fontSize:'0.75rem', color:'#2ecc71', fontWeight:600, marginBottom:6 }}>✅ IMPROVING</div>
                {aiAnalysis.improving_features.map((f,i) => (
                  <div key={i} style={{ fontSize:'0.85rem', color:'#94a3b8', padding:'3px 0' }}>• {f}</div>
                ))}
              </div>
            )}
            {aiAnalysis.declining_features?.length > 0 && (
              <div>
                <div style={{ fontSize:'0.75rem', color:'#e74c3c', fontWeight:600, marginBottom:6 }}>⚠ DECLINING</div>
                {aiAnalysis.declining_features.map((f,i) => (
                  <div key={i} style={{ fontSize:'0.85rem', color:'#94a3b8', padding:'3px 0' }}>• {f}</div>
                ))}
              </div>
            )}
            {aiAnalysis.systemic_issues?.length > 0 && (
              <div style={{ gridColumn:'1 / -1' }}>
                <div style={{ fontSize:'0.75rem', color:'#f39c12', fontWeight:600, marginBottom:6 }}>🔴 SYSTEMIC ISSUES</div>
                {aiAnalysis.systemic_issues.map((f,i) => (
                  <div key={i} style={{ fontSize:'0.85rem', color:'#94a3b8', padding:'3px 0' }}>• {f}</div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Anomalies */}
      {anomalies.length > 0 && (
        <div className="card">
          <h3 style={{ margin:'0 0 1rem', fontSize:'0.9rem', color:'#94a3b8' }}>🚨 Sentiment Anomalies</h3>
          <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
            {anomalies.slice(0,10).map((a,i) => (
              <div key={i} style={{ background:'#0d1220', borderRadius:8, padding:'0.75rem', display:'flex', gap:12, alignItems:'center' }}>
                <div style={{ fontFamily:'JetBrains Mono', fontSize:'1rem', fontWeight:700, color:a.score>=0?'#2ecc71':'#e74c3c', minWidth:50 }}>
                  {a.score?.toFixed(2)}
                </div>
                <div style={{ flex:1, fontSize:'0.85rem', color:'#94a3b8' }}>{a.text}...</div>
                <div style={{ fontSize:'0.7rem', color:'#475569', minWidth:80, textAlign:'right' }}>Δ {a.deviation?.toFixed(2)}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
