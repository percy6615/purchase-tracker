// src/pages/ScanPage.jsx — 條碼掃描頁面（html5-qrcode）
import React, { useEffect, useRef, useState } from 'react';
import { api } from '../context/AuthContext';

const SCAN_STATES = { IDLE: 'idle', SCANNING: 'scanning', FOUND: 'found', NOT_FOUND: 'not_found', ERROR: 'error' };

export default function ScanPage({ onAddItem }) {
  const [state,       setState]      = useState(SCAN_STATES.IDLE);
  const [result,      setResult]     = useState(null);   // 掃到的商品資料
  const [barcode,     setBarcode]    = useState('');
  const [manualCode,  setManualCode] = useState('');
  const [camError,    setCamError]   = useState('');
  const [libLoaded,   setLibLoaded]  = useState(false);
  const scannerRef = useRef(null);
  const scannerObj = useRef(null);

  // ── 動態載入 html5-qrcode（避免 SSR 問題）──────────────────────────
  useEffect(() => {
    if (window.Html5Qrcode) { setLibLoaded(true); return; }
    const script = document.createElement('script');
    script.src = 'https://unpkg.com/html5-qrcode@2.3.8/html5-qrcode.min.js';
    script.onload  = () => setLibLoaded(true);
    script.onerror = () => setCamError('無法載入掃描套件，請檢查網路連線');
    document.head.appendChild(script);
    return () => { stopScanner(); };
  }, []);

  // ── 啟動相機掃描 ─────────────────────────────────────────────────────
  const startScanner = async () => {
    if (!libLoaded) return;
    setState(SCAN_STATES.SCANNING);
    setCamError('');
    try {
      const scanner = new window.Html5Qrcode('qr-reader');
      scannerObj.current = scanner;
      await scanner.start(
        { facingMode: 'environment' },                  // 後鏡頭
        { fps: 10, qrbox: { width: 260, height: 140 } },
        (decodedText) => { stopScanner(); lookupBarcode(decodedText); },
        () => {}                                        // 靜默忽略解析失敗
      );
    } catch (err) {
      setState(SCAN_STATES.ERROR);
      setCamError(
        err.message?.includes('Permission')
          ? '請允許瀏覽器存取相機權限，然後重試'
          : `相機啟動失敗：${err.message}`
      );
    }
  };

  const stopScanner = async () => {
    try {
      if (scannerObj.current?.isScanning) {
        await scannerObj.current.stop();
        scannerObj.current.clear();
      }
    } catch (_) {}
    scannerObj.current = null;
  };

  // ── 查詢條碼 ─────────────────────────────────────────────────────────
  const lookupBarcode = async (code) => {
    setBarcode(code);
    setState(SCAN_STATES.SCANNING);
    try {
      const { data } = await api.get(`/items/barcode/${encodeURIComponent(code)}`);
      setResult(data);
      setState(data.found ? SCAN_STATES.FOUND : SCAN_STATES.NOT_FOUND);
    } catch (err) {
      if (err.response?.status === 404) {
        setResult({ found: false, barcode: code });
        setState(SCAN_STATES.NOT_FOUND);
      } else {
        setState(SCAN_STATES.ERROR);
        setCamError('查詢失敗，請稍後再試');
      }
    }
  };

  const reset = () => { setState(SCAN_STATES.IDLE); setResult(null); setBarcode(''); setManualCode(''); };

  // ── UI ───────────────────────────────────────────────────────────────
  return (
    <div className="page-container">
      <h1 className="page-title">📷 條碼掃描</h1>

      {/* 相機視窗 */}
      {state === SCAN_STATES.SCANNING && (
        <div className="card scan-card">
          <div id="qr-reader" ref={scannerRef} style={{ width: '100%' }} />
          <button className="btn btn-ghost btn-full" style={{ marginTop: 12 }} onClick={() => { stopScanner(); setState(SCAN_STATES.IDLE); }}>
            ✕ 取消掃描
          </button>
        </div>
      )}

      {/* 待機畫面 */}
      {state === SCAN_STATES.IDLE && (
        <>
          <div className="scan-hero">
            <div className="scan-icon">📷</div>
            <p className="scan-hint">掃描商品條碼，立即查詢家裡是否還有庫存</p>
            <button className="btn btn-primary btn-full scan-btn"
              onClick={startScanner} disabled={!libLoaded}>
              {libLoaded ? '📷 開始掃描' : '載入中...'}
            </button>
          </div>

          <div className="divider"><span>或手動輸入條碼</span></div>

          <div className="card">
            <div className="form-row">
              <label className="form-label">條碼號碼</label>
              <div style={{ display: 'flex', gap: 8 }}>
                <input className="form-input" type="text" placeholder="例如：4710088001234"
                  value={manualCode} onChange={e => setManualCode(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && manualCode && lookupBarcode(manualCode)} />
                <button className="btn btn-primary" style={{ whiteSpace: 'nowrap' }}
                  disabled={!manualCode} onClick={() => lookupBarcode(manualCode)}>查詢</button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* 錯誤 */}
      {camError && (
        <div className="alert alert-warning" style={{ marginTop: 12 }}>
          <span className="alert-icon">⚠️</span>
          <div><div className="alert-title">{camError}</div></div>
        </div>
      )}

      {/* 查到商品 */}
      {state === SCAN_STATES.FOUND && result && (
        <>
          {result.activeStockCount > 0 ? (
            <div className="alert alert-warning">
              <span className="alert-icon">⚠️</span>
              <div>
                <div className="alert-title">家裡還有 {result.activeStockCount} 件未用完！</div>
                <div className="alert-sub">
                  上次在 {result.latestPurchase?.store} 購買（{result.latestPurchase?.purchaseDate?.slice(0, 10)}）
                </div>
              </div>
            </div>
          ) : (
            <div className="alert alert-ok">
              <span className="alert-icon">✅</span>
              <div><div className="alert-title">庫存已清空，可以安心購買</div></div>
            </div>
          )}
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <div className="item-name">{result.item?.name}</div>
                <div style={{ marginTop: 4 }}><span className="chip chip-blue">{result.item?.category}</span></div>
                <div className="row-sub" style={{ marginTop: 6 }}>條碼：{barcode}</div>
              </div>
              <button className="btn btn-primary btn-sm" onClick={() => onAddItem(result.item?.name)}>再次購買</button>
            </div>
          </div>
          <button className="btn btn-ghost btn-full" onClick={reset}>↩ 重新掃描</button>
        </>
      )}

      {/* 找不到條碼 */}
      {state === SCAN_STATES.NOT_FOUND && (
        <>
          <div className="card scan-nofound">
            <div style={{ fontSize: 36, marginBottom: 12 }}>🔮</div>
            <div className="empty-title">找不到此條碼的紀錄</div>
            <div className="empty-sub" style={{ marginBottom: 0 }}>條碼：{barcode}</div>
            <div className="empty-sub">這是第一次購買這個商品嗎？</div>
            <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
              <button className="btn btn-ghost" style={{ flex: 1 }} onClick={reset}>↩ 重新掃描</button>
              <button className="btn btn-primary" style={{ flex: 1 }} onClick={() => onAddItem('')}>➕ 新增商品</button>
            </div>
          </div>
        </>
      )}

      {/* 使用說明 */}
      {state === SCAN_STATES.IDLE && (
        <div className="card" style={{ marginTop: 8 }}>
          <div className="section-label">使用說明</div>
          <div className="how-to-row"><span className="how-num">1</span><span>點擊「開始掃描」，允許相機權限</span></div>
          <div className="how-to-row"><span className="how-num">2</span><span>將條碼對準掃描框，自動識別</span></div>
          <div className="how-to-row"><span className="how-num">3</span><span>系統立即顯示家中庫存狀態</span></div>
          <div className="how-to-row"><span className="how-num">4</span><span>找不到紀錄時，可直接新增商品</span></div>
        </div>
      )}
    </div>
  );
}
