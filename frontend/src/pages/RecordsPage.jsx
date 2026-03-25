// src/pages/RecordsPage.jsx — 購買紀錄管理（逐筆刪除）
import React, { useState } from 'react';
import { useAllPurchases, useDeletePurchase } from '../hooks/usePurchases';

const STORES = ['全部', '全聯', 'Costco', '家樂福', '大潤發', '頂好', '711', '全家', '蝦皮', '其他'];

export default function RecordsPage() {
  const [storeFilter, setStoreFilter] = useState('全部');
  const [showDepleted, setShowDepleted] = useState(true);
  const [confirmId, setConfirmId] = useState(null);
  const [confirmName, setConfirmName] = useState('');

  const { data, isLoading } = useAllPurchases();
  const { mutate: deletePurchase, isPending: deleting } = useDeletePurchase();

  const purchases = data?.purchases || [];

  const filtered = purchases.filter(p => {
    if (storeFilter !== '全部' && p.store !== storeFilter) return false;
    if (!showDepleted && p.isDepleted) return false;
    return true;
  });

  const handleDelete = () => {
    deletePurchase(confirmId, { onSuccess: () => setConfirmId(null) });
  };

  const askDelete = (p) => {
    setConfirmId(p.id);
    setConfirmName(`${p.item?.name} (${p.store} · ${p.purchaseDate?.slice(0, 10)})`);
  };

  if (isLoading) return <div className="loading">載入中...</div>;

  return (
    <div className="page-container">
      <h1 className="page-title">📋 購買紀錄管理</h1>

      {/* 篩選列 */}
      <div className="card" style={{ padding: '12px 16px', marginBottom: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
          <select
            className="form-input"
            style={{ width: 'auto', padding: '6px 12px', fontSize: 13 }}
            value={storeFilter}
            onChange={e => setStoreFilter(e.target.value)}
          >
            {STORES.map(s => <option key={s}>{s}</option>)}
          </select>
          <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--gray-600)', cursor: 'pointer' }}>
            <input type="checkbox" checked={showDepleted} onChange={e => setShowDepleted(e.target.checked)} />
            顯示已用完
          </label>
          <span style={{ fontSize: 12, color: 'var(--gray-400)', marginLeft: 'auto' }}>
            共 {filtered.length} 筆
          </span>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-card">
          <div className="empty-icon">📭</div>
          <p className="empty-title">沒有符合的紀錄</p>
        </div>
      ) : (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          {filtered.map((p, i) => (
            <div key={p.id} className="record-row" style={{ borderTop: i === 0 ? 'none' : '1px solid var(--gray-200)' }}>
              <div className="record-info">
                <div className="record-name">{p.item?.name}</div>
                <div className="record-meta">
                  <span className="tag">{p.item?.category}</span>
                  <span style={{ marginLeft: 6 }}>{p.store}</span>
                  <span style={{ marginLeft: 6 }}>·</span>
                  <span style={{ marginLeft: 6 }}>{p.purchaseDate?.slice(0, 10)}</span>
                </div>
              </div>
              <div className="record-right">
                <div className="record-price">NT${(p.price * p.quantity).toLocaleString()}</div>
                <div style={{ fontSize: 11, color: 'var(--gray-400)', textAlign: 'right' }}>
                  NT${p.price} × {p.quantity}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
                  <span className={`chip ${p.isDepleted ? 'chip-gray' : 'chip-green'}`} style={{ fontSize: 10 }}>
                    {p.isDepleted ? '已用完' : '庫存中'}
                  </span>
                  <button className="btn btn-danger-ghost btn-sm" onClick={() => askDelete(p)}
                    title="刪除此紀錄">🗑</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 確認刪除 Modal */}
      {confirmId && (
        <div className="modal-overlay" onClick={() => setConfirmId(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-title">⚠️ 刪除購買紀錄</div>
            <p className="modal-body">
              確定要刪除「<strong>{confirmName}</strong>」這筆紀錄？
              <br /><span style={{ color: 'var(--danger)', fontSize: 13 }}>此操作無法復原。</span>
            </p>
            <div className="modal-actions">
              <button className="btn btn-ghost" onClick={() => setConfirmId(null)}>取消</button>
              <button className="btn btn-danger" onClick={handleDelete} disabled={deleting}>
                {deleting ? '刪除中...' : '🗑 確認刪除'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}