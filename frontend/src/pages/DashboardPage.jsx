// src/pages/DashboardPage.jsx — 統計分析儀表板
import React from 'react';
import { useAnalyticsSummary } from '../hooks/usePurchases';

const CATEGORY_COLORS = {
  '日用品':   '#2563EB',
  '食品':     '#059669',
  '飲料':     '#0891B2',
  '清潔用品': '#7C3AED',
  '個人保養': '#DB2777',
  '五金':     '#D97706',
  '其他':     '#9CA3AF',
};

function fmt(n) {
  return `NT$${Number(n || 0).toLocaleString()}`;
}

export default function DashboardPage() {
  const { data, isLoading, error } = useAnalyticsSummary();

  if (isLoading) return <div className="loading">載入中...</div>;
  if (error)     return <div className="error-msg">載入失敗，請重新整理</div>;

  const {
    totalSpend      = 0,
    monthSpend      = 0,
    activeItemCount = 0,
    categorySpend   = {},
    topStores       = [],
    recentPurchases = [],
  } = data || {};

  const maxCat = Math.max(...Object.values(categorySpend), 1);

  return (
    <div className="page-container">
      <h1 className="page-title">📊 統計分析</h1>

      {/* 統計卡片 */}
      <div className="stats-grid">
        <StatCard label="歷史總支出"  value={fmt(totalSpend)}      sub={`共 ${recentPurchases.length} 筆近期`} />
        <StatCard label="本月支出"    value={fmt(monthSpend)}      sub="本月至今" />
        <StatCard label="目前庫存"    value={`${activeItemCount} 種`} sub="未用完商品" />
        <StatCard label="最愛超市"    value={topStores[0]?.store || '—'} sub={topStores[0] ? `共 ${topStores[0].count} 次` : ''} />
      </div>

      {/* 分類支出圖 */}
      <div className="card">
        <div className="section-label">各分類支出佔比</div>
        {Object.entries(categorySpend)
          .sort((a, b) => b[1] - a[1])
          .map(([cat, amt]) => (
            <div className="bar-row" key={cat}>
              <div className="bar-label">{cat}</div>
              <div className="bar-track">
                <div
                  className="bar-fill"
                  style={{
                    width:      `${Math.round((amt / maxCat) * 100)}%`,
                    background: CATEGORY_COLORS[cat] || '#9CA3AF',
                  }}
                />
              </div>
              <div className="bar-val">{fmt(amt)}</div>
            </div>
          ))}
      </div>

      {/* 常去超市 */}
      {topStores.length > 0 && (
        <div className="card">
          <div className="section-label">常去購物地點 Top 3</div>
          {topStores.map((s, i) => (
            <div className="purchase-row" key={s.store}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span className="rank-badge">{i + 1}</span>
                <span className="row-title">{s.store}</span>
              </div>
              <span className="chip chip-blue">{s.count} 次</span>
            </div>
          ))}
        </div>
      )}

      {/* 近期購買 */}
      <div className="card">
        <div className="section-label">近期購買紀錄</div>
        {recentPurchases.length === 0
          ? <p className="empty-sub">尚無購買紀錄</p>
          : recentPurchases.map(p => (
            <div className="purchase-row" key={p.id}>
              <div>
                <div className="row-title">{p.item?.name}</div>
                <div className="row-sub">{p.store} · {p.purchaseDate?.slice(0, 10)}</div>
              </div>
              <div className="price-badge">{fmt(p.price * p.quantity)}</div>
            </div>
          ))
        }
      </div>
    </div>
  );
}

function StatCard({ label, value, sub }) {
  return (
    <div className="stat-card">
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      {sub && <div className="stat-sub">{sub}</div>}
    </div>
  );
}
