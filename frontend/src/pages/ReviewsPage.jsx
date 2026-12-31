import React, { useEffect, useState } from 'react';
import { getAllReviews } from '../utils/api';

const CLUSTER_META = {
  highly_satisfied:    { label: 'Highly Satisfied', color: '#2ecc71', emoji: '🌟' },
  satisfied:           { label: 'Satisfied',         color: '#27ae60', emoji: '😊' },
  neutral_mixed:       { label: 'Neutral/Mixed',     color: '#95a5a6', emoji: '😐' },
  dissatisfied:        { label: 'Dissatisfied',      color: '#e67e22', emoji: '😞' },
  highly_dissatisfied: { label: 'Very Unhappy',      color: '#e74c3c', emoji: '😡' },
  sarcastic_negative:  { label: 'Sarcastic',         color: '#9b59b6', emoji: '🙄' },
  emoji_heavy:         { label: 'Emoji-Heavy',       color: '#3498db', emoji: '😍' },
  spam:                { label: 'Spam',              color: '#7f8c8d', emoji: '🤖' },
};

const LANG_LABELS = { en:'English', hi:'Hindi', hinglish:'Hinglish', kn:'ಕನ್ನಡ', 'kn-latin':'Kannada(Latin)' };

function SentimentBadge({ sentiment }) {
  return <span className={`badge badge-${sentiment}`}>{sentiment}</span>;
}

function SpamCard({ review, i }) {
  return (
    <div key={review.id || i} style={{
      background: 'rgba(127,140,141,0.08)', border: '1px solid rgba(127,140,141,0.3)',
      borderRadius: 10, padding: '0.85rem 1.1rem', opacity: 0.75
    }}>
      <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:6 }}>
        <span style={{ background:'rgba(127,140,141,0.2)', color:'#7f8c8d', padding:'2px 10px', borderRadius:20, fontSize:'0.75rem', fontWeight:700 }}>🤖 SPAM</span>
        <span style={{ fontSize:'0.7rem', color:'#475569' }}>{review.product_category}</span>
        <span style={{ fontSize:'0.7rem', color:'#334155', marginLeft:'auto' }}>{review.created_at?.slice(0,10)}</span>
      </div>
      <p style={{ margin:0, fontSize:'0.82rem', color:'#64748b', lineHeight:1.5, fontStyle:'italic' }}>
        "{review.text?.slice(0, 160)}{review.text?.length > 160 ? '...' : ''}"
      </p>
      {review.summary && (
        <p style={{ margin:'6px 0 0', fontSize:'0.72rem', color:'#475569' }}>📝 {review.summary}</p>
      )}
    </div>
  );
}

export default function ReviewsPage({ category }) {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState('list'); // 'list' | 'cluster'

  useEffect(() => {
    setLoading(true);
    getAllReviews(category || null, 300)
      .then(data => setReviews(data.reviews || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [category]);

  const filtered = reviews.filter(r => {
    if (filter === 'spam' && !r.is_spam) return false;
    if (filter === 'positive' && r.overall_sentiment !== 'positive') return false;
    if (filter === 'negative' && r.overall_sentiment !== 'negative') return false;
    if (filter === 'neutral' && r.overall_sentiment !== 'neutral') return false;
    if (filter === 'sarcasm' && !r.has_sarcasm) return false;
    if (filter === 'kannada' && !['kn','kn-latin'].includes(r.language_detected)) return false;
    if (search && !r.text?.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const filterBtns = ['all','positive','negative','neutral','spam','sarcasm','kannada'];

  // cluster grouping
  const clustered = {};
  filtered.forEach(r => {
    const c = r.cluster || 'neutral_mixed';
    if (!clustered[c]) clustered[c] = [];
    clustered[c].push(r);
  });

  const ReviewCard = ({ r, i }) => {
    if (r.is_spam) return <SpamCard review={r} i={i} />;
    const featMentioned = Object.entries(r.features || {}).filter(([,v]) => v.mentioned).map(([k]) => k);
    const negFeatures   = Object.entries(r.features || {}).filter(([,v]) => v.mentioned && v.sentiment === 'negative').map(([k]) => k);
    const emojiAnalysis = r.emoji_analysis || {};
    const improvements  = r.improvements || [];
    const meta = CLUSTER_META[r.cluster] || { color:'#64748b', emoji:'📦' };
    return (
      <div className="card" style={{ padding:'1rem 1.25rem', borderLeft:`3px solid ${meta.color}40` }}>
        <div style={{ display:'flex', justifyContent:'space-between', marginBottom:8, flexWrap:'wrap', gap:8 }}>
          <div style={{ display:'flex', gap:6, flexWrap:'wrap', alignItems:'center' }}>
            <SentimentBadge sentiment={r.overall_sentiment || 'neutral'} />
            {r.has_sarcasm && <span className="badge" style={{ background:'rgba(155,89,182,0.15)', color:'#9b59b6' }}>🎭 Sarcasm</span>}
            {r.language_detected && r.language_detected !== 'en' && (
              <span className="badge" style={{ background:'rgba(52,152,219,0.15)', color:'#3498db' }}>
                🌐 {LANG_LABELS[r.language_detected] || r.language_detected}
              </span>
            )}
            {r.cluster && (
              <span style={{ fontSize:'0.68rem', padding:'2px 8px', borderRadius:4, background:`${meta.color}15`, color:meta.color }}>
                {meta.emoji} {CLUSTER_META[r.cluster]?.label || r.cluster}
              </span>
            )}
            {r.product_category && <span style={{ fontSize:'0.7rem', color:'#475569' }}>{r.product_category}</span>}
          </div>
          <div style={{ display:'flex', gap:12, alignItems:'center' }}>
            <span style={{ fontFamily:'JetBrains Mono', fontSize:'0.85rem', color:(r.overall_score||0)>=0?'#2ecc71':'#e74c3c' }}>
              {r.overall_score?.toFixed(2)||'0.00'}
            </span>
            <span style={{ fontSize:'0.7rem', color:'#334155' }}>{r.created_at?.slice(0,10)}</span>
          </div>
        </div>

        <p style={{ margin:'0 0 8px', fontSize:'0.875rem', color:'#94a3b8', lineHeight:1.6 }}>{r.text}</p>

        {/* Summary */}
        {r.summary && (
          <p style={{ margin:'0 0 8px', fontSize:'0.78rem', color:'#64748b', fontStyle:'italic' }}>📝 {r.summary}</p>
        )}

        {/* Emoji interpretation */}
        {emojiAnalysis.emoji_count > 0 && (
          <div style={{ background:'rgba(79,110,247,0.06)', borderRadius:6, padding:'6px 10px', marginBottom:8, fontSize:'0.78rem' }}>
            <span style={{ color:'#4f6ef7', fontWeight:600 }}>🎭 What emojis mean: </span>
            <span style={{ color:'#94a3b8' }}>{emojiAnalysis.emoji_summary}</span>
          </div>
        )}

        {/* Negative feature warnings */}
        {negFeatures.length > 0 && (
          <div style={{ background:'rgba(231,76,60,0.06)', borderRadius:6, padding:'6px 10px', marginBottom:8, fontSize:'0.78rem' }}>
            <span style={{ color:'#e74c3c', fontWeight:600 }}>⚠️ Issues found: </span>
            <span style={{ color:'#94a3b8' }}>{negFeatures.join(', ')}</span>
          </div>
        )}

        {/* Improvement suggestions */}
        {improvements.length > 0 && (
          <div style={{ marginBottom:8 }}>
            {improvements.map((imp, idx) => (
              <div key={idx} style={{ fontSize:'0.72rem', color:'#f39c12', padding:'3px 0' }}>
                🔧 <strong>{imp.area}:</strong> {imp.suggestion}
              </div>
            ))}
          </div>
        )}

        {/* Feature tags */}
        {featMentioned.length > 0 && (
          <div style={{ display:'flex', gap:6, flexWrap:'wrap', marginTop:4 }}>
            {featMentioned.map(f => {
              const fdata = r.features[f];
              const fc = fdata?.sentiment==='positive'?'#2ecc71':fdata?.sentiment==='negative'?'#e74c3c':'#95a5a6';
              return (
                <span key={f} style={{ fontSize:'0.68rem', padding:'2px 8px', borderRadius:4, background:`${fc}15`, color:fc, textTransform:'capitalize' }}>
                  {f}
                </span>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  return (
    <div style={{ padding:'2rem', maxWidth:1050 }}>
      <div style={{ marginBottom:'1.5rem', display:'flex', justifyContent:'space-between', alignItems:'flex-start', flexWrap:'wrap', gap:12 }}>
        <div>
          <h1 style={{ fontFamily:'Syne', fontWeight:800, fontSize:'1.8rem', margin:0 }}>All Reviews</h1>
          <p style={{ color:'#64748b', margin:'4px 0 0' }}>{reviews.length} reviews · {filtered.length} shown</p>
        </div>
        <div style={{ display:'flex', gap:8 }}>
          {['list','cluster'].map(m => (
            <button key={m} onClick={() => setViewMode(m)} style={{
              padding:'6px 16px', borderRadius:20, border:'none', cursor:'pointer', fontSize:'0.8rem', fontWeight:600,
              background: viewMode===m ? '#4f6ef7' : 'rgba(255,255,255,0.06)',
              color: viewMode===m ? '#fff' : '#94a3b8'
            }}>
              {m==='list' ? '☰ List' : '🗂️ Cluster'}
            </button>
          ))}
        </div>
      </div>

      {/* Filters */}
      <div style={{ display:'flex', gap:8, marginBottom:'1rem', flexWrap:'wrap' }}>
        {filterBtns.map(f => (
          <button key={f} onClick={() => setFilter(f)} style={{
            padding:'6px 14px', borderRadius:20, border:'none', cursor:'pointer', fontSize:'0.8rem', fontWeight:600,
            background: filter===f ? '#4f6ef7' : 'rgba(255,255,255,0.06)',
            color: filter===f ? '#fff' : '#94a3b8', textTransform:'capitalize', transition:'all 0.15s'
          }}>
            {f === 'spam' ? '🤖 Spam' : f === 'kannada' ? '🌐 Kannada' : f === 'sarcasm' ? '🎭 Sarcasm' : f}
          </button>
        ))}
        <input
          value={search} onChange={e => setSearch(e.target.value)}
          placeholder="Search reviews..."
          style={{ flex:1, minWidth:200, background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.08)',
            borderRadius:20, padding:'6px 14px', color:'#e2e8f0', fontSize:'0.85rem', outline:'none' }}
        />
      </div>

      {loading ? (
        <div style={{ color:'#4f6ef7', fontFamily:'Syne', padding:'2rem' }}>Loading reviews...</div>
      ) : filtered.length === 0 ? (
        <div className="card" style={{ textAlign:'center', color:'#475569', padding:'3rem' }}>
          <div style={{ fontSize:'2rem', marginBottom:12 }}>📭</div>
          <div>No reviews match your filter.</div>
        </div>
      ) : viewMode === 'cluster' ? (
        <div style={{ display:'flex', flexDirection:'column', gap:'1.5rem' }}>
          {Object.entries(clustered).sort((a,b) => b[1].length - a[1].length).map(([clusterKey, clusterReviews]) => {
            const meta = CLUSTER_META[clusterKey] || { label:clusterKey, color:'#64748b', emoji:'📦' };
            return (
              <div key={clusterKey}>
                <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:10 }}>
                  <div style={{ width:4, height:28, background:meta.color, borderRadius:2 }} />
                  <span style={{ fontFamily:'Syne', fontWeight:700, fontSize:'1rem', color:meta.color }}>
                    {meta.emoji} {meta.label}
                  </span>
                  <span style={{ background:`${meta.color}20`, color:meta.color, fontSize:'0.75rem', padding:'2px 10px', borderRadius:20, fontWeight:600 }}>
                    {clusterReviews.length}
                  </span>
                </div>
                <div style={{ display:'flex', flexDirection:'column', gap:8, paddingLeft:14 }}>
                  {clusterReviews.map((r, i) => <ReviewCard key={r.id || i} r={r} i={i} />)}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
          {filtered.map((r, i) => <ReviewCard key={r.id || i} r={r} i={i} />)}
        </div>
      )}
    </div>
  );
}
