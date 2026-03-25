// src/App.jsx — 家庭管理平台（採購 + 聯絡簿）
import React, { useState, useCallback, useEffect } from 'react';
import {
  BrowserRouter, Routes, Route, Navigate,
  NavLink, useNavigate, useLocation,
} from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider, useAuth } from './context/AuthContext';

// 採購模組
import LoginPage        from './pages/LoginPage';
import SearchPage       from './pages/SearchPage';
import AddPurchasePage  from './pages/AddPurchasePage';
import DashboardPage    from './pages/DashboardPage';
import InventoryPage    from './pages/InventoryPage';
import RecordsPage      from './pages/RecordsPage';
import ScanPage         from './pages/ScanPage';
import InvoicePage      from './pages/InvoicePage';

// 聯絡簿模組
import SchoolDashboard  from './pages/school/SchoolDashboard';
import NewEntry         from './pages/school/NewEntry';
import SchoolHistory    from './pages/school/SchoolHistory';
import SchoolAnalytics  from './pages/school/SchoolAnalytics';
import SchoolSettings   from './pages/school/SchoolSettings';

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } },
});

// ── 路由定義 ──────────────────────────────────────────────────────────
const SHOP_ROUTES = [
  { path:'/search',    icon:'🔍', label:'查詢',  bottom:true  },
  { path:'/scan',      icon:'📷', label:'掃描',  bottom:true  },
  { path:'/add',       icon:'➕', label:'新增',  bottom:true  },
  { path:'/invoice',   icon:'🧾', label:'發票',  bottom:true  },
  { path:'/dashboard', icon:'📊', label:'統計',  bottom:false },
  { path:'/inventory', icon:'📦', label:'庫存',  bottom:true  },
  { path:'/records',   icon:'📋', label:'紀錄',  bottom:false },
];
const SCHOOL_ROUTES = [
  { path:'/school',          icon:'🏠', label:'今日',  bottom:true  },
  { path:'/school/new-entry',icon:'📷', label:'新增',  bottom:true  },
  { path:'/school/history',  icon:'📚', label:'歷史',  bottom:true  },
  { path:'/school/analytics',icon:'📈', label:'分析',  bottom:true  },
  { path:'/school/settings', icon:'⚙️', label:'設定',  bottom:false },
];

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <AppShell />
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}

function RequireAuth({ children }) {
  const { user } = useAuth();
  const location = useLocation();
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  return children;
}

function AppShell() {
  const { user, logout } = useAuth();
  const navigate  = useNavigate();
  const location  = useLocation();
  const [toastMsg,  setToastMsg]  = useState('');
  const [toastShow, setToastShow] = useState(false);

  // 判斷目前在哪個模組
  const isSchool = location.pathname.startsWith('/school');
  const isLogin  = location.pathname === '/login';

  const showToast = useCallback((msg) => {
    setToastMsg(msg); setToastShow(true);
    setTimeout(() => setToastShow(false), 2500);
  }, []);

  const goAdd = useCallback((name = '') => {
    navigate('/add', { state: { prefillName: name } });
  }, [navigate]);

  const handleAddSuccess = useCallback(() => {
    showToast('✅ 購買紀錄已儲存！');
    navigate('/search');
  }, [navigate, showToast]);

  useEffect(() => {
    const h = () => navigate('/inventory');
    window.addEventListener('goto-inventory', h);
    return () => window.removeEventListener('goto-inventory', h);
  }, [navigate]);

  if (isLogin) return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );

  const currentRoutes = isSchool ? SCHOOL_ROUTES : SHOP_ROUTES;
  const allDesktopRoutes = [...SHOP_ROUTES, ...SCHOOL_ROUTES];

  return (
    <div className="app">
      <header className="top-nav">
        {/* 模組切換器 */}
        <div className="module-switcher">
          <button
            className={`module-btn ${!isSchool ? 'active' : ''}`}
            onClick={() => navigate('/search')}>
            🛒 採購
          </button>
          <button
            className={`module-btn ${isSchool ? 'active' : ''}`}
            onClick={() => navigate('/school')}>
            📓 聯絡簿
          </button>
        </div>

        {/* 桌面版頁籤（只顯示當前模組） */}
        <nav className="nav-tabs-desktop">
          {currentRoutes.map(r => (
            <NavLink key={r.path} to={r.path} end={r.path === '/school'}
              className={({ isActive }) => `nav-tab${isActive ? ' active' : ''}`}>
              {r.icon} {r.label}
            </NavLink>
          ))}
        </nav>

        {user && (
          <button className="btn-logout" onClick={logout}>👤 {user.username}</button>
        )}
      </header>

      <main className="main-content">
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          {/* 採購模組 */}
          <Route path="/search"    element={<RequireAuth><SearchPage onAddItem={goAdd} /></RequireAuth>} />
          <Route path="/scan"      element={<RequireAuth><ScanPage   onAddItem={goAdd} /></RequireAuth>} />
          <Route path="/add"       element={<RequireAuth><AddPurchasePage onSuccess={handleAddSuccess} /></RequireAuth>} />
          <Route path="/invoice"   element={<RequireAuth><InvoicePage /></RequireAuth>} />
          <Route path="/dashboard" element={<RequireAuth><DashboardPage /></RequireAuth>} />
          <Route path="/inventory" element={<RequireAuth><InventoryPage /></RequireAuth>} />
          <Route path="/records"   element={<RequireAuth><RecordsPage /></RequireAuth>} />

          {/* 聯絡簿模組 */}
          <Route path="/school"            element={<RequireAuth><SchoolDashboard /></RequireAuth>} />
          <Route path="/school/new-entry"  element={<RequireAuth><NewEntry /></RequireAuth>} />
          <Route path="/school/history"    element={<RequireAuth><SchoolHistory /></RequireAuth>} />
          <Route path="/school/analytics"  element={<RequireAuth><SchoolAnalytics /></RequireAuth>} />
          <Route path="/school/settings"   element={<RequireAuth><SchoolSettings /></RequireAuth>} />

          <Route path="/" element={<Navigate to="/search" replace />} />
          <Route path="*" element={<Navigate to="/search" replace />} />
        </Routes>
      </main>

      {/* 手機底部導航（只顯示當前模組） */}
      <nav className="bottom-nav">
        {currentRoutes.filter(r => r.bottom).map(r => (
          <NavLink key={r.path} to={r.path} end={r.path === '/school'}
            className={({ isActive }) => `bn-item${isActive ? ' active' : ''}`}>
            <span className="bn-icon">{r.icon}</span>
            <span>{r.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className={`toast ${toastShow ? 'show' : ''}`}>{toastMsg}</div>
    </div>
  );
}
