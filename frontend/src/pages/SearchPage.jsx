// src/pages/SearchPage.jsx — 購買前查詢（核心功能）
import React, { useState, useRef } from 'react';
import { useSearchItems } from '../hooks/usePurchases';

export default function SearchPage({ onAddItem }) {
  const [query, setQuery]           = useState('');
  const [debouncedQ, setDebouncedQ] = useState('');
  const timerRef = useRef(null);

  const { data: results, isLoading } = useSearchItems(debouncedQ);

  const handleInput = (val) => {
    setQuery(val);
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setDebouncedQ(val.trim()), 300);
  };

  return (
    <div className="page-container">
      <h1 className="page-title">🔍 購買前先查一查</h1>

      {/* 搜尋框 */}
      <div className="search-wrap">
        <input
          className="search-input"
          type="text"
          value={query}
          onChange={e => handleInput(e.target.value)}
          placeholder="輸入商品名稱，例如：衛生紙、沙拉油..."
          autoFocus
        />
        {isLoading && <span className="search-spinner">⟳</span>}
      </div>

      {/* 結果列表 */}
      {debouncedQ && !isLoading && results?.length === 0 && (
        <div className="empty-card">
          <div className="empty-icon">🔮</div>
          <p className="empty-title">找不到「{debouncedQ}」的購買紀錄</p>
          <p className="empty-sub">這是第一次買這個商品嗎？</p>
          <button className="btn btn-primary" onClick={() => onAddItem(debouncedQ)}>
            ➕ 新增此商品
          </button>
        </div>
      )}

      {results?.map(item => (
        <ItemSearchResult key={item.id} item={item} onAdd={() => onAddItem(item.name)} />
      ))}

      {!debouncedQ && (
        <div className="hint-box">
          <span style={{ fontSize: 40 }}>🏪</span>
          <p>在賣場看到某樣東西，先查一下家裡還有沒有！</p>
        </div>
      )}
    </div>
  );
}

function ItemSearchResult({ item, onAdd }) {
  const hasStock  = item.activeStockCount > 0;
  const latest    = item.purchases?.[0];

  return (
    <>
      {/* 庫存警示 */}
      <div className={`alert ${hasStock ? 'alert-warning' : 'alert-success'}`}>
        <span className="alert-icon">{hasStock ? '⚠️' : '✅'}</span>
        <div>
          <div className="alert-title">
            {hasStock
              ? `家裡還有 ${item.activeStockCount} 件未用完！`
              : '庫存已清空，可以安心購買'}
          </div>
          {hasStock && latest && (
            <div className="alert-sub">
              上次在 {latest.store} 買的（{latest.purchaseDate?.slice(0, 10)}），建議先不要購買
            </div>
          )}
        </div>
      </div>

      {/* 商品卡片 */}
      <div className="card">
        <div className="card-header">
          <div>
            <div className="item-name">{item.name}</div>
            <span className="tag">{item.category}</span>
          </div>
          <button className="btn btn-primary btn-sm" onClick={onAdd}>再次購買</button>
        </div>

        {item.purchases?.length > 0 && (
          <>
            <div className="section-label">購買紀錄</div>
            {item.purchases.slice(0, 3).map(p => (
              <div className="purchase-row" key={p.id}>
                <div>
                  <div className="row-title">{p.store} · {p.purchaseDate?.slice(0, 10)}</div>
                  <div className="row-sub">NT${p.price} × {p.quantity} = NT${p.price * p.quantity}</div>
                </div>
                <span className={`chip ${p.isDepleted ? 'chip-gray' : 'chip-green'}`}>
                  {p.isDepleted ? '已用完' : '庫存中'}
                </span>
              </div>
            ))}
          </>
        )}
      </div>
    </>
  );
}
