import React, { useState, useRef, useEffect } from 'react';
import { getAllReviews, getStats, getFeatureSentiment } from '../utils/api';

const SUGGESTED = [
  "What do customers complain about most?",
  "Which feature has the worst sentiment?",
  "Are delivery issues increasing?",
  "What should we improve first?",
  "Summarize the negative reviews",
  "What are customers praising?",
];

function analyzeLocally(question, reviews, stats, features) {
  const q = question.toLowerCase();
  const total = stats?.total || 0;
  const neg = stats?.negative || 0;
  const pos = stats?.positive || 0;

  // Feature ranking
  const featList = Object.entries(features || {})
    .map(([f, d]) => ({ feature: f, score: d.avg_score, count: d.count,
                         neg_pct: Math.round(d.sentiments?.negative / Math.max(d.count,1) * 100) }))
    .sort((a, b) => a.score - b.score);

  const worstFeat = featList[0];
  const bestFeat  = featList[featList.length - 1];

  // Delivery trend
  const deliveryNeg = reviews.filter(r =>
    r.features?.delivery?.sentiment === 'negative').length;
  const deliveryTotal = reviews.filter(r => r.features?.delivery?.mentioned).length;

  if (q.includes("complain") || q.includes("worst") || q.includes("problem") || q.includes("issue")) {
    if (worstFeat) {
      const examples = reviews
        .filter(r => r.overall_sentiment === 'negative')
        .slice(0,3).map(r => `• "${r.text?.slice(0,80)}..."`).join('\n');
      return `**Most complained about: ${worstFeat.feature.toUpperCase()}**\n\n` +
        `Score: ${worstFeat.score?.toFixed(2)} | Negative mentions: ${worstFeat.neg_pct}%\n\n` +
        `Overall, ${neg} out of ${total} reviews (${Math.round(neg/Math.max(total,1)*100)}%) are negative.\n\n` +
        `Sample negative reviews:\n${examples}`;
    }
    return `Out of ${total} reviews, ${neg} are negative (${Math.round(neg/Math.max(total,1)*100)}%).`;
  }

  if (q.includes("delivery") || q.includes("shipping")) {
    return `**Delivery Analysis:**\n\n` +
      `${deliveryNeg} out of ${deliveryTotal} reviews mentioning delivery are negative ` +
      `(${deliveryTotal ? Math.round(deliveryNeg/deliveryTotal*100) : 0}%).\n\n` +
      (deliveryNeg > deliveryTotal * 0.3
        ? `⚠️ **Alert:** Delivery complaints are HIGH. This is a systemic issue — escalate to logistics partner immediately.`
        : `✅ Delivery sentiment is within acceptable range.`);
  }

  if (q.includes("improve") || q.includes("fix") || q.includes("priorit")) {
    const top3 = featList.slice(0, 3);
    return `**Top 3 Areas to Improve:**\n\n` +
      top3.map((f, i) =>
        `${i+1}. **${f.feature.toUpperCase()}** — Score: ${f.score?.toFixed(2)}, ${f.neg_pct}% negative\n`
      ).join('') +
      `\n💡 Focus on ${top3[0]?.feature} first — it has the most customer impact.`;
  }

  if (q.includes("prais") || q.includes("good") || q.includes("positive") || q.includes("best")) {
    if (bestFeat) {
      const examples = reviews
        .filter(r => r.overall_sentiment === 'positive')
        .slice(0,3).map(r => `• "${r.text?.slice(0,80)}..."`).join('\n');
      return `**Customers love: ${bestFeat.feature.toUpperCase()}**\n\n` +
        `Score: ${bestFeat.score?.toFixed(2)} | ${pos} positive reviews out of ${total} total.\n\n` +
        `Sample positive reviews:\n${examples}`;
    }
    return `${pos} out of ${total} reviews are positive (${Math.round(pos/Math.max(total,1)*100)}%).`;
  }

  if (q.includes("summar") || q.includes("overview") || q.includes("tell me")) {
    return `**Review Summary:**\n\n` +
      `📊 Total Reviews: ${total}\n` +
      `✅ Positive: ${pos} (${Math.round(pos/Math.max(total,1)*100)}%)\n` +
      `❌ Negative: ${neg} (${Math.round(neg/Math.max(total,1)*100)}%)\n` +
      `⚖️ Neutral: ${stats?.neutral || 0}\n` +
      `🤖 Spam: ${stats?.spam || 0}\n` +
      `📈 Avg Score: ${stats?.avg_score?.toFixed(2)}\n\n` +
      (worstFeat ? `⚠️ Biggest concern: **${worstFeat.feature}** (score: ${worstFeat.score?.toFixed(2)})\n` : '') +
      (bestFeat  ? `⭐ Biggest strength: **${bestFeat.feature}** (score: ${bestFeat.score?.toFixed(2)})` : '');
  }

  // Generic fallback
  return `Based on ${total} reviews:\n\n` +
    `• ${pos} positive, ${neg} negative, ${stats?.neutral||0} neutral\n` +
    `• Average sentiment score: ${stats?.avg_score?.toFixed(2)}\n` +
    (featList.length > 0
      ? `• Feature insights available for: ${featList.map(f=>f.feature).join(', ')}\n\n` +
        `Try asking: "What do customers complain about?" or "What should we improve?"`
      : `\nAnalyze more reviews to get feature-level insights!`);
}

function Message({ msg }) {
  const isUser = msg.role === 'user';
  return (
    <div style={{ display: 'flex', gap: 10, marginBottom: '1rem',
                  flexDirection: isUser ? 'row-reverse' : 'row', alignItems: 'flex-start' }}>
      <div style={{ width: 32, height: 32, borderRadius: '50%', flexShrink: 0,
                    background: isUser ? '#4f6ef7' : '#131929',
                    border: isUser ? 'none' : '1px solid rgba(255,255,255,0.1)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.85rem' }}>
        {isUser ? '👤' : '🤖'}
      </div>
      <div style={{ maxWidth: '80%', background: isUser ? '#4f6ef7' : '#131929',
                    borderRadius: isUser ? '12px 12px 4px 12px' : '12px 12px 12px 4px',
                    padding: '0.75rem 1rem', border: isUser ? 'none' : '1px solid rgba(255,255,255,0.06)' }}>
        <pre style={{ margin: 0, fontFamily: 'DM Sans, sans-serif', fontSize: '0.875rem',
                      color: isUser ? '#fff' : '#c8d8f0', whiteSpace: 'pre-wrap',
                      lineHeight: 1.6 }}>
          {msg.content}
        </pre>
        <div style={{ fontSize: '0.65rem', color: isUser ? 'rgba(255,255,255,0.5)' : '#334155', marginTop: 4 }}>
          {msg.time}
        </div>
      </div>
    </div>
  );
}

export default function ChatbotPage({ category }) {
  const [messages, setMessages] = useState([{
    role: 'assistant',
    content: `Hi! I'm your ReviewIQ assistant 🤖\n\nI can answer questions about your customer reviews.\n\nTry: "What do customers complain about?" or "What should we improve first?"`,
    time: new Date().toLocaleTimeString()
  }]);
  const [input, setInput]       = useState('');
  const [loading, setLoading]   = useState(false);
  const [reviews, setReviews]   = useState([]);
  const [stats, setStats]       = useState(null);
  const [features, setFeatures] = useState({});
  const bottomRef = useRef(null);

  useEffect(() => {
    Promise.all([
      getAllReviews(category||null, 300),
      getStats(category||null),
      getFeatureSentiment(category||null)
    ]).then(([r,s,f]) => {
      setReviews(r.reviews||[]);
      setStats(s);
      setFeatures(f.features||{});
    });
  }, [category]);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const send = async (text) => {
    const q = text || input;
    if (!q.trim()) return;
    setInput('');
    const userMsg = { role: 'user', content: q, time: new Date().toLocaleTimeString() };
    setMessages(prev => [...prev, userMsg]);
    setLoading(true);
    await new Promise(r => setTimeout(r, 600)); // Simulate thinking
    const answer = analyzeLocally(q, reviews, stats, features);
    setMessages(prev => [...prev, { role: 'assistant', content: answer, time: new Date().toLocaleTimeString() }]);
    setLoading(false);
  };

  return (
    <div style={{ padding: '2rem', maxWidth: 800, display: 'flex', flexDirection: 'column', height: 'calc(100vh - 4rem)' }}>
      <div style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ fontFamily: 'Syne', fontWeight: 800, fontSize: '1.8rem', margin: 0 }}>
          💬 Ask Your Reviews
        </h1>
        <p style={{ color: '#64748b', margin: '4px 0 0' }}>
          AI chatbot powered by your review data · {reviews.length} reviews loaded
        </p>
      </div>

      {/* Suggested questions */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: '1rem' }}>
        {SUGGESTED.map(s => (
          <button key={s} onClick={() => send(s)}
            style={{ background: 'rgba(79,110,247,0.1)', border: '1px solid rgba(79,110,247,0.2)',
                     color: '#4f6ef7', borderRadius: 20, padding: '4px 12px', fontSize: '0.75rem',
                     cursor: 'pointer', transition: 'all 0.15s' }}>
            {s}
          </button>
        ))}
      </div>

      {/* Chat window */}
      <div style={{ flex: 1, overflowY: 'auto', background: '#0d1220', borderRadius: 12,
                    padding: '1rem', border: '1px solid rgba(255,255,255,0.06)', marginBottom: '1rem' }}>
        {messages.map((m, i) => <Message key={i} msg={m} />)}
        {loading && (
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', color: '#64748b', fontSize: '0.85rem' }}>
            <div style={{ width: 32, height: 32, borderRadius: '50%', background: '#131929',
                          border: '1px solid rgba(255,255,255,0.1)', display: 'flex',
                          alignItems: 'center', justifyContent: 'center' }}>🤖</div>
            <div style={{ display: 'flex', gap: 4 }}>
              {[0,1,2].map(i => (
                <div key={i} style={{ width: 6, height: 6, borderRadius: '50%', background: '#4f6ef7',
                                      animation: `bounce 1s ${i*0.2}s infinite` }} />
              ))}
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div style={{ display: 'flex', gap: 10 }}>
        <input
          value={input} onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && send()}
          placeholder="Ask anything about your reviews..."
          style={{ flex: 1, background: '#131929', border: '1px solid rgba(255,255,255,0.1)',
                   borderRadius: 10, padding: '12px 16px', color: '#e2e8f0',
                   fontSize: '0.9rem', outline: 'none', fontFamily: 'DM Sans' }}
        />
        <button className="btn-primary" onClick={() => send()} disabled={loading || !input.trim()}
          style={{ padding: '12px 20px', borderRadius: 10, fontSize: '1rem' }}>
          ➤
        </button>
      </div>

      <style>{`
        @keyframes bounce { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-6px)} }
      `}</style>
    </div>
  );
}
