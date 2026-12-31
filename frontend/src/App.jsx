import React, { useState } from 'react';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import AnalyzePage from './pages/AnalyzePage';
import ReviewsPage from './pages/ReviewsPage';
import UploadPage from './pages/UploadPage';
import TrendsPage from './pages/TrendsPage';
import AlertsPage from './pages/AlertsPage';
import ReportsPage from './pages/ReportsPage';
import ChatbotPage from './pages/ChatbotPage';

export default function App() {
  const [page, setPage] = useState('dashboard');
  const [category, setCategory] = useState('');

  const cat = category || null;

  const renderPage = () => {
    switch (page) {
      case 'dashboard': return <Dashboard category={cat} />;
      case 'analyze':   return <AnalyzePage defaultCategory={cat} />;
      case 'reviews':   return <ReviewsPage category={cat} />;
      case 'upload':    return <UploadPage />;
      case 'trends':    return <TrendsPage category={cat} />;
      case 'alerts':    return <AlertsPage category={cat} />;
      case 'reports':   return <ReportsPage category={cat} />;
      case 'chatbot':   return <ChatbotPage category={cat} />;
      default:          return <Dashboard category={cat} />;
    }
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#080f1a', color: '#e2e8f0' }}>
      <Sidebar currentPage={page} onNavigate={setPage} category={category} onCategoryChange={setCategory} />
      <main style={{ flex: 1, overflowY: 'auto', minWidth: 0 }}>
        {renderPage()}
      </main>
    </div>
  );
}
