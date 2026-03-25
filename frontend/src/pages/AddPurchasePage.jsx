// src/pages/AddPurchasePage.jsx — 新增購買紀錄
// prefillName 現在從 react-router location.state 取得，也保留 props 向下相容
import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useAddPurchase } from '../hooks/usePurchases';

const CATEGORIES = ['日用品', '食品', '飲料', '清潔用品', '個人保養', '五金', '其他'];
const STORES     = ['全聯', 'Costco', '家樂福', '大潤發', '頂好', '711', '全家', '蝦皮', '其他'];

export default function AddPurchasePage({ prefillName: prefillProp = '', onSuccess }) {
  const location    = useLocation();
  // Router state 優先，其次 prop（向下相容舊用法）
  const initialName = location.state?.prefillName || prefillProp;

  const today = new Date().toISOString().split('T')[0];

  const [form, setForm] = useState({
    itemName:     initialName,
    category:     '日用品',
    quantity:     1,
    price:        '',
    store:        '全聯',
    purchaseDate: today,
    note:         '',
  });
  const [error, setError] = useState('');

  const { mutate: addPurchase, isPending } = useAddPurchase();

  // 當從掃描/查詢頁帶入名稱時同步更新
  useEffect(() => {
    const name = location.state?.prefillName || prefillProp;
    if (name) setForm(f => ({ ...f, itemName: name }));
  }, [location.state?.prefillName, prefillProp]);

  const set = (key, val) => setForm(f => ({ ...f, [key]: val }));

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.itemName.trim()) { setError('請輸入商品名稱'); return; }
    if (form.price === '' || +form.price < 0) { setError('請輸入有效的價格'); return; }
    setError('');

    addPurchase(
      { ...form, price: +form.price, quantity: +form.quantity },
      {
        onSuccess: () => {
          setForm(f => ({ ...f, itemName: '', price: '', quantity: 1, note: '' }));
          onSuccess?.();
        },
        onError: (err) => setError(err.response?.data?.error || '儲存失敗，請再試一次'),
      }
    );
  };

  return (
    <div className="page-container">
      <h1 className="page-title">➕ 新增購買紀錄</h1>
      <div className="card">
        <form onSubmit={handleSubmit}>
          {error && <div className="form-error">{error}</div>}

          <div className="form-row">
            <label className="form-label">商品名稱 *</label>
            <input className="form-input" type="text"
              value={form.itemName} onChange={e => set('itemName', e.target.value)}
              placeholder="例如：舒潔衛生紙 110抽" />
          </div>

          <div className="form-row">
            <label className="form-label">分類</label>
            <select className="form-input" value={form.category} onChange={e => set('category', e.target.value)}>
              {CATEGORIES.map(c => <option key={c}>{c}</option>)}
            </select>
          </div>

          <div className="form-grid-2">
            <div className="form-row">
              <label className="form-label">購買數量 *</label>
              <input className="form-input" type="number" min="1"
                value={form.quantity} onChange={e => set('quantity', e.target.value)} />
            </div>
            <div className="form-row">
              <label className="form-label">單價（元）*</label>
              <input className="form-input" type="number" min="0" step="0.01"
                value={form.price} onChange={e => set('price', e.target.value)} placeholder="0" />
            </div>
          </div>

          <div className="form-row">
            <label className="form-label">購買地點</label>
            <select className="form-input" value={form.store} onChange={e => set('store', e.target.value)}>
              {STORES.map(s => <option key={s}>{s}</option>)}
            </select>
          </div>

          <div className="form-row">
            <label className="form-label">購買日期</label>
            <input className="form-input" type="date"
              value={form.purchaseDate} onChange={e => set('purchaseDate', e.target.value)} />
          </div>

          <div className="form-row">
            <label className="form-label">備註（選填）</label>
            <input className="form-input" type="text"
              value={form.note} onChange={e => set('note', e.target.value)}
              placeholder="例如：特價、效期..." />
          </div>

          <button className="btn btn-primary btn-full" type="submit" disabled={isPending}>
            {isPending ? '儲存中...' : '💾 儲存購買紀錄'}
          </button>
        </form>
      </div>
    </div>
  );
}