// src/pages/LoginPage.jsx — 登入 / 註冊
import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login, register } = useAuth();
  const [mode,     setMode]     = useState('login'); // 'login' | 'register'
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error,    setError]    = useState('');
  const [loading,  setLoading]  = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username || !password) { setError('請填寫帳號和密碼'); return; }
    if (mode === 'register' && password.length < 6) {
      setError('密碼至少需要 6 個字元'); return;
    }
    setError('');
    setLoading(true);
    try {
      if (mode === 'login') await login(username, password);
      else                  await register(username, password);
    } catch (err) {
      setError(err.response?.data?.error || '發生錯誤，請再試一次');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-brand">🛒</div>
        <h1 className="login-title">家用採購清單</h1>
        <p className="login-sub">再也不會重複購買了！</p>

        <div className="login-tabs">
          <button
            className={`login-tab ${mode === 'login' ? 'active' : ''}`}
            onClick={() => { setMode('login'); setError(''); }}
          >登入</button>
          <button
            className={`login-tab ${mode === 'register' ? 'active' : ''}`}
            onClick={() => { setMode('register'); setError(''); }}
          >註冊帳號</button>
        </div>

        <form onSubmit={handleSubmit}>
          {error && <div className="form-error">{error}</div>}

          <div className="form-row">
            <label className="form-label">帳號</label>
            <input
              className="form-input"
              type="text"
              value={username}
              onChange={e => setUsername(e.target.value)}
              placeholder="輸入帳號"
              autoComplete="username"
            />
          </div>

          <div className="form-row">
            <label className="form-label">密碼</label>
            <input
              className="form-input"
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder={mode === 'register' ? '至少 6 個字元' : '輸入密碼'}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            />
          </div>

          <button className="btn btn-primary btn-full" type="submit" disabled={loading}>
            {loading ? '處理中...' : mode === 'login' ? '🔑 登入' : '✨ 建立帳號'}
          </button>
        </form>

        <p className="login-hint">
          示範帳號：<code>demo</code> / 密碼：<code>password123</code>
        </p>
      </div>
    </div>
  );
}
