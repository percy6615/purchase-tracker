// src/pages/InvoicePage.jsx — 財政部電子發票載具解析
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../context/AuthContext';
import { useQueryClient } from '@tanstack/react-query';

const STEPS = { INPUT: 'input', LIST: 'list', DETAIL: 'detail', IMPORT: 'import' };
const CATEGORIES = ['日用品', '食品', '飲料', '清潔用品', '個人保養', '五金', '其他'];

export default function InvoicePage() {
  const navigate = useNavigate();
  const qc       = useQueryClient();

  const [step,        setStep]        = useState(STEPS.INPUT);
  const [cardNo,      setCardNo]      = useState('');
  const [cardEncrypt, setCardEncrypt] = useState('');
  const [invoices,    setInvoices]    = useState([]);
  const [selected,    setSelected]    = useState(null);
  const [editItems,   setEditItems]   = useState([]);
  const [loading,     setLoading]     = useState(false);
  const [error,       setError]       = useState('');
  const [imported,    setImported]    = useState(null);

  const fetchList = async () => {
    if (!cardNo.startsWith('/') || cardNo.length !== 8)
      return setError('手機條碼格式錯誤，應為 /XXXXXXX（斜線+7碼英數字）');
    if (!cardEncrypt) return setError('請輸入驗證碼');
    setError(''); setLoading(true);
    try {
      const { data } = await api.post('/invoice/list', { cardNo, cardEncrypt });
      setInvoices(data.invoices || []);
      setStep(STEPS.LIST);
    } catch (e) {
      setError(e.response?.data?.error || '查詢失敗，請確認載具資訊是否正確');
    } finally { setLoading(false); }
  };

  const fetchDetail = async (inv) => {
    setSelected(inv); setLoading(true); setError('');
    try {
      const { data } = await api.post('/invoice/detail', {
        cardNo, cardEncrypt, invNum: inv.invNum, invDate: inv.invDate,
      });
      const items = (data.details || []).map(d => ({ ...d, selected: true, category: '其他' }));
      setEditItems(items);
      setStep(STEPS.DETAIL);
    } catch (e) {
      setError(e.response?.data?.error || '查詢明細失敗');
    } finally { setLoading(false); }
  };

  const doImport = async () => {
    const toImport = editItems.filter(i => i.selected);
    if (toImport.length === 0) return setError('請至少選擇一項商品');
    setLoading(true); setError('');
    try {
      const { data } = await api.post('/invoice/import', {
        items: toImport.map(i => ({ name: i.description, unitPrice: i.unitPrice, quantity: i.quantity, category: i.category })),
        store: selected?.sellerName || '電子發票',
        purchaseDate: invoiceDateToISO(selected?.invDate),
      });
      qc.invalidateQueries({ queryKey: ['purchases'] });
      qc.invalidateQueries({ queryKey: ['analytics'] });
      qc.invalidateQueries({ queryKey: ['inventory'] });
      setImported(data.imported);
      setStep(STEPS.IMPORT);
    } catch (e) {
      setError(e.response?.data?.error || '匯入失敗');
    } finally { setLoading(false); }
  };

  const toggleItem = i => setEditItems(p => p.map((item, idx) => idx === i ? { ...item, selected: !item.selected } : item));
  const setCat    = (i, cat) => setEditItems(p => p.map((item, idx) => idx === i ? { ...item, category: cat } : item));

  function invoiceDateToISO(d) {
    if (!d) return new Date().toISOString();
    const [y, m, day] = d.split('/');
    return new Date(+y, +m - 1, +day).toISOString();
  }

  return (
    <div className="page-container">
      <h1 className="page-title">🧾 電子發票載具</h1>

      <div className="step-bar">
        {['輸入載具','選擇發票','確認品項','匯入完成'].map((label, i) => {
          const cur = [STEPS.INPUT, STEPS.LIST, STEPS.DETAIL, STEPS.IMPORT].indexOf(step);
          return (
            <div key={i} className={`step-item ${cur >= i ? 'done' : ''} ${cur === i ? 'active' : ''}`}>
              <div className="step-dot">{cur > i ? '✓' : i + 1}</div>
              <div className="step-label">{label}</div>
            </div>
          );
        })}
      </div>

      {error && (
        <div className="alert alert-warning" style={{ marginBottom: 16 }}>
          <span className="alert-icon">⚠️</span>
          <div><div className="alert-title">{error}</div></div>
        </div>
      )}

      {step === STEPS.INPUT && (
        <div className="card">
          <div className="section-label">手機條碼載具</div>
          <div className="form-row">
            <label className="form-label">手機條碼（/XXXXXXX）</label>
            <input className="form-input" type="text" placeholder="/ABC1234"
              value={cardNo} onChange={e => setCardNo(e.target.value.toUpperCase())} maxLength={8} />
          </div>
          <div className="form-row">
            <label className="form-label">驗證碼</label>
            <input className="form-input" type="password" placeholder="請輸入載具驗證碼"
              value={cardEncrypt} onChange={e => setCardEncrypt(e.target.value)} />
          </div>
          <button className="btn btn-primary btn-full" onClick={fetchList} disabled={loading}>
            {loading ? '查詢中...' : '🔍 查詢發票清單'}
          </button>
          <div className="invoice-hint">
            <div className="section-label" style={{ marginTop: 16 }}>如何取得驗證碼？</div>
            <div className="how-to-row"><span className="how-num">1</span><span>開啟「統一發票 APP」或「財政部電子發票平台」</span></div>
            <div className="how-to-row"><span className="how-num">2</span><span>登入後在載具管理中找到驗證碼</span></div>
            <div className="how-to-row"><span className="how-num">3</span><span>需在 backend/.env 設定 INVOICE_APP_ID 與 INVOICE_API_KEY</span></div>
          </div>
        </div>
      )}

      {step === STEPS.LIST && (
        <>
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:12 }}>
            <span style={{ fontSize:13, color:'var(--gray-500)' }}>共 {invoices.length} 張發票</span>
            <button className="btn btn-ghost btn-sm" onClick={() => setStep(STEPS.INPUT)}>← 返回</button>
          </div>
          {invoices.length === 0
            ? <div className="empty-card"><div className="empty-icon">📭</div><p className="empty-title">查無發票紀錄</p></div>
            : <div className="card" style={{ padding:0, overflow:'hidden' }}>
                {invoices.map((inv, i) => (
                  <div key={inv.invNum} className="record-row"
                    style={{ borderTop: i===0 ? 'none' : '1px solid var(--gray-200)', cursor:'pointer' }}
                    onClick={() => fetchDetail(inv)}>
                    <div className="record-info">
                      <div className="record-name">{inv.sellerName || '（商家名稱）'}</div>
                      <div className="record-meta"><span>{inv.invNum}</span><span>·</span><span>{inv.invDate}</span></div>
                    </div>
                    <div className="record-right">
                      <div className="record-price">NT${Number(inv.invAmt||0).toLocaleString()}</div>
                      <div style={{ fontSize:12, color:'var(--primary)', marginTop:4 }}>查看明細 →</div>
                    </div>
                  </div>
                ))}
              </div>
          }
        </>
      )}

      {step === STEPS.DETAIL && (
        <>
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:12 }}>
            <div>
              <div style={{ fontWeight:600 }}>{selected?.sellerName}</div>
              <div style={{ fontSize:12, color:'var(--gray-500)' }}>{selected?.invNum} · {selected?.invDate}</div>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={() => setStep(STEPS.LIST)}>← 返回</button>
          </div>
          <div className="card" style={{ marginBottom:12, padding:'12px 16px' }}>
            <label style={{ display:'flex', alignItems:'center', gap:8, fontSize:13, cursor:'pointer' }}>
              <input type="checkbox" checked={editItems.every(i => i.selected)}
                onChange={e => setEditItems(p => p.map(i => ({ ...i, selected: e.target.checked })))} />
              全選 / 取消全選
            </label>
          </div>
          {editItems.map((item, i) => (
            <div key={i} className="card inv-import-row">
              <div style={{ display:'flex', gap:10, alignItems:'flex-start' }}>
                <input type="checkbox" checked={item.selected} onChange={() => toggleItem(i)}
                  style={{ marginTop:3, flexShrink:0 }} />
                <div style={{ flex:1 }}>
                  <div style={{ fontWeight:600, fontSize:14 }}>{item.description}</div>
                  <div style={{ fontSize:12, color:'var(--gray-500)', marginTop:2 }}>
                    NT${item.unitPrice} × {item.quantity} = NT${item.unitPrice * item.quantity}
                  </div>
                  <select className="form-input"
                    style={{ marginTop:8, fontSize:12, padding:'5px 10px' }}
                    value={item.category} onChange={e => setCat(i, e.target.value)} disabled={!item.selected}>
                    {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <div style={{ fontWeight:700, color:'var(--primary)', whiteSpace:'nowrap' }}>
                  NT${(item.unitPrice * item.quantity).toLocaleString()}
                </div>
              </div>
            </div>
          ))}
          <div style={{ display:'flex', gap:10, marginTop:8 }}>
            <button className="btn btn-ghost" style={{ flex:1 }} onClick={() => setStep(STEPS.LIST)}>← 返回</button>
            <button className="btn btn-primary" style={{ flex:1 }} onClick={doImport} disabled={loading}>
              {loading ? '匯入中...' : `💾 匯入 ${editItems.filter(i=>i.selected).length} 項`}
            </button>
          </div>
        </>
      )}

      {step === STEPS.IMPORT && (
        <div className="card" style={{ textAlign:'center', padding:32 }}>
          <div style={{ fontSize:52, marginBottom:12 }}>🎉</div>
          <div style={{ fontSize:20, fontWeight:700, marginBottom:8 }}>匯入完成！</div>
          <div style={{ color:'var(--gray-500)', marginBottom:24 }}>
            已成功匯入 <strong>{imported}</strong> 筆購買紀錄
          </div>
          <div style={{ display:'flex', gap:10 }}>
            <button className="btn btn-ghost" style={{ flex:1 }}
              onClick={() => { setStep(STEPS.INPUT); setImported(null); }}>繼續匯入</button>
            <button className="btn btn-primary" style={{ flex:1 }}
              onClick={() => navigate('/inventory')}>查看庫存 →</button>
          </div>
        </div>
      )}

      {loading && (
        <div style={{ textAlign:'center', padding:20, color:'var(--gray-400)', fontSize:14 }}>
          ⟳ 處理中，請稍候...
        </div>
      )}
    </div>
  );
}
