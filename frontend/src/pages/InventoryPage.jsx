// src/pages/InventoryPage.jsx — 庫存清單 + 標記用完 + 刪除商品
import React, { useState } from 'react';
import { useInventory, useDepleteItem, useDeleteItem } from '../hooks/usePurchases';

const CATEGORIES = ['全部', '日用品', '食品', '飲料', '清潔用品', '個人保養', '五金', '其他'];

export default function InventoryPage() {
  const [filter,  setFilter]  = useState('全部');
  const [confirm, setConfirm] = useState(null); // { type: 'deplete'|'delete', id, name }

  const { data: inventory = [], isLoading } = useInventory();
  const { mutate: deplete,  isPending: depleting  } = useDepleteItem();
  const { mutate: delItem,  isPending: deleting   } = useDeleteItem();

  const filtered = filter === '全部'
    ? inventory
    : inventory.filter(g => g.item.category === filter);

  const handleConfirm = () => {
    if (!confirm) return;
    if (confirm.type === 'deplete') {
      deplete(confirm.id,  { onSuccess: () => setConfirm(null) });
    } else {
      delItem(confirm.id,  { onSuccess: () => setConfirm(null) });
    }
  };

  if (isLoading) return <div className="loading">載入中...</div>;

  return (
    <div className="page-container">
      <h1 className="page-title">📦 庫存清單</h1>

      <div className="filter-scroll">
        {CATEGORIES.map(cat => (
          <button key={cat}
            className={`filter-chip ${filter === cat ? 'active' : ''}`}
            onClick={() => setFilter(cat)}>{cat}</button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="empty-card">
          <div className="empty-icon">📭</div>
          <p className="empty-title">沒有符合的庫存</p>
          <p className="empty-sub">所有東西都用完了，趕快去採購！</p>
        </div>
      ) : (
        filtered.map(group => (
          <InventoryCard key={group.item.id} group={group}
            onDeplete={() => setConfirm({ type: 'deplete', id: group.item.id, name: group.item.name })}
            onDelete ={() => setConfirm({ type: 'delete',  id: group.item.id, name: group.item.name })}
          />
        ))
      )}

      {/* 確認 Modal */}
      {confirm && (
        <div className="modal-overlay" onClick={() => setConfirm(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-title">
              {confirm.type === 'deplete' ? '確認用完' : '⚠️ 刪除商品'}
            </div>
            <p className="modal-body">
              {confirm.type === 'deplete'
                ? <>確定將「<strong>{confirm.name}</strong>」所有庫存標記為已用完？</>
                : <>確定要刪除「<strong>{confirm.name}</strong>」及其所有購買紀錄？<br/><span style={{color:'var(--danger)',fontSize:13}}>此操作無法復原。</span></>
              }
            </p>
            <div className="modal-actions">
              <button className="btn btn-ghost" onClick={() => setConfirm(null)}>取消</button>
              <button
                className={`btn ${confirm.type === 'deplete' ? 'btn-success' : 'btn-danger'}`}
                onClick={handleConfirm}
                disabled={depleting || deleting}
              >
                {depleting || deleting ? '處理中...'
                  : confirm.type === 'deplete' ? '✓ 確認用完' : '🗑 確認刪除'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function InventoryCard({ group, onDeplete, onDelete }) {
  const { item, purchases, totalQuantity } = group;
  const latest = purchases[0];

  return (
    <div className="card inv-card">
      <div className="inv-header">
        <div className="inv-info">
          <div className="item-name">{item.name}</div>
          <div style={{ marginTop: 4 }}>
            <span className="chip chip-blue">{item.category}</span>
          </div>
          {latest && (
            <div className="row-sub" style={{ marginTop: 6 }}>
              上次購買：{latest.store} · {latest.purchaseDate?.slice(0, 10)}
            </div>
          )}
        </div>
        <div className="inv-qty-block">
          <div className="inv-qty">{totalQuantity}<span className="inv-qty-unit">件</span></div>
          <div style={{ display: 'flex', gap: 6, marginTop: 6, justifyContent: 'flex-end' }}>
            <button className="btn btn-ghost btn-sm" onClick={onDeplete}>✓ 用完</button>
            <button className="btn btn-danger-ghost btn-sm" onClick={onDelete}>🗑</button>
          </div>
        </div>
      </div>

      {purchases.length > 1 && (
        <div className="inv-detail">
          {purchases.map(p => (
            <div className="inv-detail-row" key={p.id}>
              <span>{p.store} · {p.purchaseDate?.slice(0, 10)}</span>
              <span>×{p.quantity}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}