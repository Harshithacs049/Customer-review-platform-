import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { uploadReviews } from '../utils/api';

const CATEGORIES = ['General', 'Electronics', 'Food & Beverage', 'Fashion', 'Home & Kitchen'];

function SentimentBadge({ sentiment }) {
  return <span className={`badge badge-${sentiment}`}>{sentiment}</span>;
}

export default function UploadPage({ defaultCategory }) {
  const [category, setCategory] = useState(defaultCategory || 'General');
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const onDrop = useCallback(accepted => {
    if (accepted.length) { setFile(accepted[0]); setResult(null); setError(null); }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop, accept: { 'text/csv': ['.csv'], 'application/json': ['.json'] }, maxFiles: 1
  });

  const handleUpload = async () => {
    if (!file) return;
    setLoading(true); setError(null); setResult(null);
    try {
      const data = await uploadReviews(file, category);
      setResult(data);
    } catch (e) {
      setError('Upload failed. Check backend connection.');
    } finally { setLoading(false); }
  };

  return (
    <div style={{ padding: '2rem', maxWidth: 860 }}>
      <div style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ fontFamily: 'Syne', fontWeight: 800, fontSize: '1.8rem', margin: 0 }}>Bulk Upload</h1>
        <p style={{ color: '#64748b', margin: '4px 0 0' }}>Upload CSV or JSON files for batch AI analysis (up to 50 reviews)</p>
      </div>

      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div style={{ marginBottom: '1rem' }}>
          <label style={{ fontSize: '0.8rem', color: '#64748b', display: 'block', marginBottom: 6 }}>Product Category</label>
          <select
            value={category} onChange={e => setCategory(e.target.value)}
            style={{ background: '#0d1220', border: '1px solid rgba(255,255,255,0.1)', color: '#e2e8f0', borderRadius: 8, padding: '8px 12px', fontSize: '0.85rem' }}
          >
            {CATEGORIES.map(c => <option key={c}>{c}</option>)}
          </select>
        </div>

        {/* Dropzone */}
        <div {...getRootProps()} style={{
          border: `2px dashed ${isDragActive ? '#4f6ef7' : 'rgba(255,255,255,0.1)'}`,
          borderRadius: 12, padding: '2.5rem', textAlign: 'center', cursor: 'pointer',
          background: isDragActive ? 'rgba(79,110,247,0.06)' : 'rgba(255,255,255,0.02)',
          transition: 'all 0.2s'
        }}>
          <input {...getInputProps()} />
          <div style={{ fontSize: '2.5rem', marginBottom: 12 }}>📤</div>
          {file ? (
            <div>
              <div style={{ fontWeight: 600, color: '#4f6ef7' }}>{file.name}</div>
              <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: 4 }}>{(file.size / 1024).toFixed(1)} KB</div>
            </div>
          ) : (
            <div>
              <div style={{ fontWeight: 600, marginBottom: 4 }}>Drag & drop CSV or JSON here</div>
              <div style={{ fontSize: '0.8rem', color: '#64748b' }}>or click to browse</div>
            </div>
          )}
        </div>

        <div style={{ marginTop: '1rem', padding: '0.75rem', background: 'rgba(79,110,247,0.06)', borderRadius: 8, fontSize: '0.8rem', color: '#64748b' }}>
          <strong style={{ color: '#94a3b8' }}>CSV format:</strong> Must have a column named <code style={{ color: '#4f6ef7' }}>review</code> or <code style={{ color: '#4f6ef7' }}>text</code><br />
          <strong style={{ color: '#94a3b8' }}>JSON format:</strong> Array of objects with <code style={{ color: '#4f6ef7' }}>{"{ \"text\": \"...\" }"}</code>
        </div>

        <div style={{ display: 'flex', gap: 12, marginTop: '1rem' }}>
          <button className="btn-primary" onClick={handleUpload} disabled={loading || !file}>
            {loading ? '⏳ Processing...' : '🚀 Start Batch Analysis'}
          </button>
          {file && (
            <button onClick={() => { setFile(null); setResult(null); }}
              style={{ background: 'transparent', border: '1px solid rgba(255,255,255,0.1)', color: '#64748b', borderRadius: 8, padding: '6px 14px', cursor: 'pointer', fontSize: '0.85rem' }}>
              Remove File
            </button>
          )}
        </div>
        {error && <div style={{ marginTop: 12, color: '#e74c3c', fontSize: '0.85rem', background: 'rgba(231,76,60,0.1)', padding: '8px 12px', borderRadius: 8 }}>{error}</div>}
      </div>

      {/* Results */}
      {result && (
        <div className="card">
          <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
            {[
              { label: 'Processed', value: result.processed, color: '#4f6ef7' },
              { label: 'Spam Flagged', value: result.flagged_spam, color: '#f39c12' },
              { label: 'Batch ID', value: `#${result.batch_id}`, color: '#64748b' },
            ].map(s => (
              <div key={s.label} style={{ flex: 1, minWidth: 100, background: '#0d1220', borderRadius: 10, padding: '1rem', textAlign: 'center' }}>
                <div style={{ fontFamily: 'Syne', fontWeight: 700, fontSize: '1.5rem', color: s.color }}>{s.value}</div>
                <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: 2 }}>{s.label}</div>
              </div>
            ))}
          </div>

          <h3 style={{ margin: '0 0 1rem', fontSize: '0.9rem', color: '#94a3b8' }}>Review Results</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 400, overflowY: 'auto' }}>
            {result.results.map((r, i) => (
              <div key={i} style={{ background: '#0d1220', borderRadius: 8, padding: '0.75rem', border: '1px solid rgba(255,255,255,0.04)', display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                <div style={{ minWidth: 28, height: 28, borderRadius: '50%', background: 'rgba(79,110,247,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.7rem', color: '#4f6ef7', fontWeight: 700 }}>
                  {i + 1}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: '0.85rem', marginBottom: 4 }}>{r.text}</div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <SentimentBadge sentiment={r.overall_sentiment || 'neutral'} />
                    {r.is_spam && <span className="badge badge-spam">Spam</span>}
                    {r.has_sarcasm && <span className="badge" style={{ background: 'rgba(155,89,182,0.15)', color: '#9b59b6' }}>Sarcasm</span>}
                    <span style={{ fontSize: '0.7rem', color: '#475569', alignSelf: 'center' }}>Score: {r.overall_score?.toFixed(2)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
