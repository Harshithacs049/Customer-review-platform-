import axios from 'axios';

const API = axios.create({ baseURL: 'http://localhost:8000/api' });

export const analyzeReview       = (text, category='General') =>
  API.post('/reviews/analyze', { text, product_category: category }).then(r => r.data);
export const uploadReviews       = (file, category='General') => {
  const form = new FormData(); form.append('file', file); form.append('product_category', category);
  return API.post('/reviews/upload', form, { headers:{'Content-Type':'multipart/form-data'} }).then(r=>r.data);
};
export const loadDataset         = ()           => API.post('/reviews/load-dataset').then(r=>r.data);
export const getAllReviews        = (cat=null,lim=200) =>
  API.get('/reviews/all', { params:{product_category:cat,limit:lim} }).then(r=>r.data);
export const getFeatureSentiment = (cat=null)   =>
  API.get('/reviews/features', { params:{product_category:cat} }).then(r=>r.data);
export const getStats            = (cat=null)   =>
  API.get('/reviews/stats', { params:{product_category:cat} }).then(r=>r.data);
export const getClusters         = (cat=null)   =>
  API.get('/reviews/clusters', { params:{product_category:cat} }).then(r=>r.data);
export const getImprovements     = (cat=null)   =>
  API.get('/reviews/improvements', { params:{product_category:cat} }).then(r=>r.data);
export const getTimeseries       = (cat=null,days=30) =>
  API.get('/trends/timeseries', { params:{product_category:cat,days} }).then(r=>r.data);
export const getFeatureTrends    = (cat=null)   =>
  API.get('/trends/features-over-time', { params:{product_category:cat} }).then(r=>r.data);
export const getAITrendAnalysis  = (cat=null)   =>
  API.get('/trends/ai-analysis', { params:{product_category:cat} }).then(r=>r.data);
export const getAnomalies        = (cat=null)   =>
  API.get('/trends/anomalies', { params:{product_category:cat} }).then(r=>r.data);
export const getActiveAlerts     = (cat=null)   =>
  API.get('/alerts/active', { params:{product_category:cat} }).then(r=>r.data);
export const getTrendPercentages = (cat=null)   =>
  API.get('/alerts/trend-percentages', { params:{product_category:cat} }).then(r=>r.data);
export const getDuplicates       = (cat=null)   =>
  API.get('/alerts/duplicates', { params:{product_category:cat} }).then(r=>r.data);
export const getSummaryReport    = (cat=null)   =>
  API.get('/reports/summary', { params:{product_category:cat} }).then(r=>r.data);
export const exportCSV           = (cat=null)   => {
  const url = `http://localhost:8000/api/reports/export/csv${cat?`?product_category=${cat}`:''}`;
  window.open(url,'_blank');
};
export const exportJSON          = (cat=null)   => {
  const url = `http://localhost:8000/api/reports/export/json${cat?`?product_category=${cat}`:''}`;
  window.open(url,'_blank');
};
