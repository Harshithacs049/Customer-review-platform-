import React, { useState } from 'react';
import { analyzeReview } from '../utils/api';

const CATEGORIES = ['General', 'Electronics', 'Food & Beverage', 'Fashion', 'Home & Kitchen'];
const CLUSTER_META = {
  highly_satisfied:    { label: 'Highly Satisfied', color: '#2ecc71', emoji: '🌟' },
  satisfied:           { label: 'Satisfied',         color: '#27ae60', emoji: '😊' },
  neutral_mixed:       { label: 'Neutral / Mixed',   color: '#95a5a6', emoji: '😐' },
  dissatisfied:        { label: 'Dissatisfied',      color: '#e67e22', emoji: '😞' },
  highly_dissatisfied: { label: 'Very Unhappy',      color: '#e74c3c', emoji: '😡' },
  sarcastic_negative:  { label: 'Sarcastic',         color: '#9b59b6', emoji: '🙄' },
  emoji_heavy:         { label: 'Emoji-Heavy',       color: '#3498db', emoji: '😍' },
  spam:                { label: 'Spam Detected',     color: '#7f8c8d', emoji: '🤖' },
};
const LANG_LABELS = { en:'English 🇬🇧', hi:'Hindi 🇮🇳', hinglish:'Hinglish 🇮🇳', kn:'ಕನ್ನಡ 🌿', 'kn-latin':'Kannada (Latin) 🌿' };
const PRIORITY_COLOR = { high:'#e74c3c', medium:'#f39c12', low:'#3498db' };

function ScoreBar({ score }) {
  const pct = Math.round((score + 1) * 50);
  const color = pct >= 60 ? '#2ecc71' : pct >= 40 ? '#f39c12' : '#e74c3c';
  return (
    <div style={{ display:'flex', alignItems:'center', gap:8 }}>
      <div style={{ flex:1, background:'rgba(255,255,255,0.06)', borderRadius:4, height:8 }}>
        <div style={{ width:`${pct}%`, height:'100%', background:color, borderRadius:4, transition:'width 0.6s ease' }} />
      </div>
      <span style={{ fontFamily:'JetBrains Mono', fontSize:'0.75rem', color, minWidth:36 }}>{score?.toFixed(2)}</span>
    </div>
  );
}

function SentimentBadge({ sentiment }) {
  return <span className={`badge badge-${sentiment}`}>{sentiment}</span>;
}

export default function AnalyzePage({ defaultCategory }) {
  const [text, setText] = useState('');
  const [category, setCategory] = useState(defaultCategory || 'General');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleAnalyze = async () => {
    if (!text.trim()) return;
    setLoading(true); setError(null); setResult(null);
    try {
      const data = await analyzeReview(text, category);
      setResult(data);
    } catch (e) {
      setError('Analysis failed. Make sure the backend is running.');
    } finally {
      setLoading(false);
    }
  };

  const mentionedFeatures = result ? Object.entries(result.features || {}).filter(([,v]) => v.mentioned) : [];
  const emojiAnalysis = result?.emoji_analysis || {};
  const improvements = result?.improvements || [];
  const clusterMeta = result?.cluster ? (CLUSTER_META[result.cluster] || { label: result.cluster, color:'#64748b', emoji:'📦' }) : null;

  return (
    <div style={{ padding:'2rem', maxWidth:900 }}>
      <div style={{ marginBottom:'1.5rem' }}>
        <h1 style={{ fontFamily:'Syne', fontWeight:800, fontSize:'1.8rem', margin:0 }}>Analyze Review</h1>
        <p style={{ color:'#64748b', margin:'4px 0 0' }}>Deep AI analysis — English, Hindi, Hinglish & ಕನ್ನಡ supported</p>
      </div>

      <div className="card" style={{ marginBottom:'1.5rem' }}>
        <div style={{ display:'flex', gap:'1rem', marginBottom:'1rem', flexWrap:'wrap' }}>
          <select value={category} onChange={e => setCategory(e.target.value)}
            style={{ background:'#0d1220', border:'1px solid rgba(255,255,255,0.1)', color:'#e2e8f0', borderRadius:8, padding:'8px 12px', fontSize:'0.85rem' }}>
            {CATEGORIES.map(c => <option key={c}>{c}</option>)}
          </select>
        </div>

        <textarea value={text} onChange={e => setText(e.target.value)}
          placeholder="Paste a customer review here... (English, Hindi, Hinglish, ಕನ್ನಡ — emojis supported 😊👍😡)"
          rows={6}
          style={{ width:'100%', background:'#0d1220', border:'1px solid rgba(255,255,255,0.08)',
            borderRadius:8, padding:'1rem', color:'#e2e8f0', fontSize:'0.9rem',
            resize:'vertical', fontFamily:'DM Sans, sans-serif', outline:'none' }}
        />

        <div style={{ display:'flex', gap:12, marginTop:'1rem', alignItems:'center' }}>
          <button className="btn-primary" onClick={handleAnalyze} disabled={loading || !text.trim()}>
            {loading ? '⏳ Analyzing...' : '🔍 Analyze Review'}
          </button>
          <button onClick={() => { setText(''); setResult(null); }}
            style={{ background:'transparent', border:'1px solid rgba(255,255,255,0.1)', color:'#64748b', borderRadius:8, padding:'6px 14px', cursor:'pointer', fontSize:'0.85rem' }}>
            Clear
          </button>
          {text.length > 0 && <span style={{ color:'#475569', fontSize:'0.75rem' }}>{text.length} chars</span>}
        </div>
        {error && <div style={{ marginTop:12, color:'#e74c3c', fontSize:'0.85rem', background:'rgba(231,76,60,0.1)', padding:'8px 12px', borderRadius:8 }}>{error}</div>}
      </div>

      {result && !result.duplicate && (
        <div style={{ display:'flex', flexDirection:'column', gap:'1rem' }}>
          {/* Overall + Cluster */}
          <div className="card">
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', flexWrap:'wrap', gap:12 }}>
              <div>
                <div style={{ fontSize:'0.75rem', color:'#64748b', marginBottom:6 }}>OVERALL SENTIMENT</div>
                <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
                  <SentimentBadge sentiment={result.overall_sentiment} />
                  {result.is_spam && <span className="badge badge-spam">🤖 Spam</span>}
                  {result.has_sarcasm && <span className="badge" style={{ background:'rgba(155,89,182,0.15)', color:'#9b59b6' }}>🎭 Sarcasm</span>}
                  {result.is_ambiguous && <span className="badge" style={{ background:'rgba(52,152,219,0.15)', color:'#3498db' }}>❓ Ambiguous</span>}
                  <span className="badge" style={{ background:'rgba(255,255,255,0.06)', color:'#94a3b8' }}>
                    🌐 {LANG_LABELS[result.language_detected] || result.language_detected || 'en'}
                  </span>
                  {clusterMeta && (
                    <span style={{ background:`${clusterMeta.color}20`, color:clusterMeta.color, padding:'3px 10px', borderRadius:20, fontSize:'0.75rem', fontWeight:600 }}>
                      {clusterMeta.emoji} {clusterMeta.label}
                    </span>
                  )}
                </div>
              </div>
              <div style={{ textAlign:'right' }}>
                <div style={{ fontFamily:'Syne', fontWeight:700, fontSize:'2.5rem', color:result.overall_score>=0?'#2ecc71':'#e74c3c' }}>
                  {result.overall_score?.toFixed(2)}
                </div>
                <div style={{ fontSize:'0.7rem', color:'#64748b' }}>Sentiment Score</div>
              </div>
            </div>

            {result.summary && (
              <div style={{ marginTop:'1rem', padding:'0.75rem 1rem', background:'rgba(79,110,247,0.08)', borderRadius:8, borderLeft:'3px solid #4f6ef7', fontSize:'0.875rem', color:'#94a3b8' }}>
                📝 {result.summary}
              </div>
            )}
          </div>

          {/* Emoji Interpretation */}
          {emojiAnalysis.emoji_count > 0 && (
            <div className="card">
              <h3 style={{ margin:'0 0 0.75rem', fontSize:'0.9rem', color:'#94a3b8' }}>🎭 Emoji Interpretation — What the consumer is expressing</h3>
              <div style={{ display:'flex', flexWrap:'wrap', gap:8 }}>
                {Object.entries(emojiAnalysis.emojis || {}).map(([emoji, data]) => (
                  <div key={emoji} style={{
                    background: data.score > 0 ? 'rgba(46,204,113,0.1)' : data.score < 0 ? 'rgba(231,76,60,0.1)' : 'rgba(148,163,184,0.1)',
                    border: `1px solid ${data.score > 0 ? '#2ecc7140' : data.score < 0 ? '#e74c3c40' : '#94a3b840'}`,
                    borderRadius:8, padding:'0.5rem 0.85rem', display:'flex', flexDirection:'column', alignItems:'center', minWidth:80
                  }}>
                    <span style={{ fontSize:'1.6rem' }}>{emoji}</span>
                    <span style={{ fontSize:'0.7rem', color:'#94a3b8', marginTop:3, textAlign:'center' }}>{data.meaning}</span>
                    <span style={{ fontSize:'0.65rem', color: data.score>0?'#2ecc71':data.score<0?'#e74c3c':'#95a5a6', fontFamily:'JetBrains Mono' }}>
                      {data.score > 0 ? '+' : ''}{data.score}
                    </span>
                  </div>
                ))}
              </div>
              <div style={{ marginTop:8, fontSize:'0.78rem', color:'#64748b' }}>
                Emoji sentiment avg: <strong style={{ color: emojiAnalysis.emoji_avg_score > 0 ? '#2ecc71' : emojiAnalysis.emoji_avg_score < 0 ? '#e74c3c' : '#95a5a6' }}>
                  {emojiAnalysis.emoji_avg_score > 0 ? '+' : ''}{emojiAnalysis.emoji_avg_score}
                </strong>
              </div>
            </div>
          )}

          {/* Improvement Suggestions */}
          {improvements.length > 0 && (
            <div className="card">
              <h3 style={{ margin:'0 0 0.75rem', fontSize:'0.9rem', color:'#94a3b8' }}>🔧 Owner Improvement Actions</h3>
              <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
                {improvements.map((imp, i) => (
                  <div key={i} style={{
                    background:'#0d1220', borderRadius:8, padding:'0.75rem 1rem',
                    borderLeft:`3px solid ${PRIORITY_COLOR[imp.priority]||'#64748b'}`
                  }}>
                    <div style={{ fontSize:'0.7rem', fontWeight:700, color:PRIORITY_COLOR[imp.priority], textTransform:'uppercase', marginBottom:4 }}>
                      {imp.priority} priority — {imp.area}
                    </div>
                    <div style={{ fontSize:'0.85rem', color:'#94a3b8', lineHeight:1.5 }}>{imp.suggestion}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Feature Cards */}
          {mentionedFeatures.length > 0 && (
            <div className="card">
              <h3 style={{ margin:'0 0 1rem', fontSize:'0.9rem', color:'#94a3b8' }}>Feature-Level Analysis</h3>
              <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(220px, 1fr))', gap:'0.75rem' }}>
                {mentionedFeatures.map(([feat, data]) => (
                  <div key={feat} style={{ background:'#0d1220', borderRadius:10, padding:'0.875rem', border:'1px solid rgba(255,255,255,0.05)' }}>
                    <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:8 }}>
                      <span style={{ fontWeight:600, fontSize:'0.85rem', textTransform:'capitalize' }}>{feat}</span>
                      <SentimentBadge sentiment={data.sentiment} />
                    </div>
                    <ScoreBar score={data.score} />
                    <div style={{ marginTop:6, fontSize:'0.7rem', color:'#475569' }}>
                      Confidence: {Math.round((data.confidence||0)*100)}%
                    </div>
                    {data.excerpt && (
                      <div style={{ marginTop:6, fontSize:'0.75rem', color:'#64748b', fontStyle:'italic' }}>
                        "{data.excerpt}"
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {result?.duplicate && (
        <div className="card" style={{ borderLeft:'3px solid #f39c12' }}>
          <div style={{ color:'#f39c12', fontWeight:600 }}>⚠️ Duplicate Review Detected</div>
          <div style={{ color:'#94a3b8', fontSize:'0.85rem', marginTop:4 }}>This review is too similar to an existing one and was skipped.</div>
          {result.similar_to && <div style={{ fontSize:'0.78rem', color:'#64748b', marginTop:8, fontStyle:'italic' }}>Similar to: "{result.similar_to}"</div>}
        </div>
      )}
    </div>
  );
}
