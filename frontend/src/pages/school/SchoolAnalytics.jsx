// src/pages/school/SchoolAnalytics.jsx — 體溫折線圖 + 情緒 + 症狀統計
import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../context/AuthContext';

function useStudents() {
  return useQuery({ queryKey: ['students'], queryFn: () => api.get('/students').then(r => r.data) });
}
function useSchoolSummary(studentId, days) {
  return useQuery({
    queryKey: ['school-analytics', studentId, days],
    queryFn: () => api.get('/school-analytics/summary', { params: { studentId, days } }).then(r => r.data),
    enabled: !!studentId,
  });
}

const MOOD_EMOJI   = { 愉悅:'😄', 穩定:'😊', 生氣:'😠', 哭鬧:'😢' };
const SYMPTOM_ICON = { 發燒:'🌡', 咳嗽:'🤧', 打噴嚏:'🤧', 腹瀉:'🚽', 流鼻涕:'😮‍💨', 鼻塞:'😤', 嘔吐:'🤢' };

export default function SchoolAnalytics() {
  const { data: students = [] } = useStudents();
  const [studentId, setStudentId] = useState('');
  const [days,      setDays]      = useState(30);

  const currentId  = studentId || students[0]?.id;
  const { data, isLoading } = useSchoolSummary(currentId, days);

  if (isLoading) return <div className="loading">載入中...</div>;

  const maxMood    = Math.max(...Object.values(data?.moodCount    || {}), 1);
  const maxSymptom = Math.max(...Object.values(data?.symptomCount || {}), 1);
  const maxAct     = Math.max(...Object.values(data?.activityCount|| {}), 1);

  return (
    <div className="page-container">
      <h1 className="page-title">📈 成長分析</h1>

      {students.length > 1 && (
        <div className="filter-scroll" style={{ marginBottom: 12 }}>
          {students.map(s => (
            <button key={s.id}
              className={`filter-chip ${currentId === s.id ? 'active' : ''}`}
              onClick={() => setStudentId(s.id)}>{s.name}</button>
          ))}
        </div>
      )}

      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        {[7, 14, 30, 60].map(d => (
          <button key={d} className={`filter-chip ${days === d ? 'active' : ''}`}
            onClick={() => setDays(d)}>近 {d} 天</button>
        ))}
      </div>

      {!data ? (
        <div className="empty-card"><div className="empty-icon">📭</div><p className="empty-title">尚無資料</p></div>
      ) : (
        <>
          {/* 統計卡片 */}
          <div className="stats-grid" style={{ marginBottom: 16 }}>
            <div className="stat-card">
              <div className="stat-label">總記錄天數</div>
              <div className="stat-value">{data.totalLogs}</div>
              <div className="stat-sub">近 {days} 天</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">待辦完成率</div>
              <div className="stat-value">
                {data.taskCompletion.total > 0
                  ? Math.round(data.taskCompletion.done / data.taskCompletion.total * 100)
                  : 0}%
              </div>
              <div className="stat-sub">{data.taskCompletion.done}/{data.taskCompletion.total} 項</div>
            </div>
          </div>

          {/* 體溫折線圖（純 CSS 實現） */}
          {data.tempTrend.length > 0 && (
            <div className="card" style={{ marginBottom: 12 }}>
              <div className="section-label">🌡 體溫趨勢</div>
              <div className="temp-chart">
                {data.tempTrend.slice(-14).map((d, i) => {
                  const maxTemp = d.temps[0]?.value || 36.5;
                  const pct = Math.min(Math.max((maxTemp - 35) / 4 * 100, 0), 100);
                  const isHigh = maxTemp >= 37.5;
                  return (
                    <div key={i} className="temp-bar-col">
                      <div className="temp-bar-wrap">
                        <div className="temp-bar-fill"
                          style={{ height: `${pct}%`, background: isHigh ? 'var(--danger)' : 'var(--primary)' }} />
                      </div>
                      <div className="temp-bar-val" style={{ color: isHigh ? 'var(--danger)' : 'inherit' }}>
                        {maxTemp}
                      </div>
                      <div className="temp-bar-date">{d.date.slice(5)}</div>
                    </div>
                  );
                })}
              </div>
              <div style={{ display: 'flex', gap: 12, fontSize: 11, marginTop: 8 }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <span style={{ width: 10, height: 10, borderRadius: 2, background: 'var(--primary)', display: 'inline-block' }} /> 正常
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <span style={{ width: 10, height: 10, borderRadius: 2, background: 'var(--danger)', display: 'inline-block' }} /> 發燒 (≥37.5°C)
                </span>
              </div>
            </div>
          )}

          {/* 情緒統計 */}
          {Object.keys(data.moodCount).length > 0 && (
            <div className="card" style={{ marginBottom: 12 }}>
              <div className="section-label">😊 情緒分佈</div>
              {Object.entries(data.moodCount).sort((a, b) => b[1] - a[1]).map(([mood, count]) => (
                <div className="bar-row" key={mood}>
                  <div className="bar-label" style={{ width: 56 }}>
                    {MOOD_EMOJI[mood] || ''} {mood}
                  </div>
                  <div className="bar-track">
                    <div className="bar-fill"
                      style={{ width: `${Math.round(count / maxMood * 100)}%`, background: 'var(--primary)' }} />
                  </div>
                  <div className="bar-val">{count} 次</div>
                </div>
              ))}
            </div>
          )}

          {/* 症狀統計 */}
          {Object.keys(data.symptomCount).length > 0 && (
            <div className="card" style={{ marginBottom: 12 }}>
              <div className="section-label">⚕ 症狀出現次數</div>
              {Object.entries(data.symptomCount).sort((a, b) => b[1] - a[1]).map(([sym, count]) => (
                <div className="bar-row" key={sym}>
                  <div className="bar-label" style={{ width: 72, fontSize: 11 }}>
                    {SYMPTOM_ICON[sym] || '⚕'} {sym}
                  </div>
                  <div className="bar-track">
                    <div className="bar-fill"
                      style={{ width: `${Math.round(count / maxSymptom * 100)}%`, background: 'var(--danger)' }} />
                  </div>
                  <div className="bar-val">{count} 次</div>
                </div>
              ))}
            </div>
          )}

          {/* 活動統計 */}
          {Object.keys(data.activityCount).length > 0 && (
            <div className="card" style={{ marginBottom: 12 }}>
              <div className="section-label">🎨 活動參與</div>
              {Object.entries(data.activityCount).sort((a, b) => b[1] - a[1]).map(([act, count]) => (
                <div className="bar-row" key={act}>
                  <div className="bar-label" style={{ width: 72, fontSize: 11 }}>{act}</div>
                  <div className="bar-track">
                    <div className="bar-fill"
                      style={{ width: `${Math.round(count / maxAct * 100)}%`, background: 'var(--success)' }} />
                  </div>
                  <div className="bar-val">{count} 次</div>
                </div>
              ))}
            </div>
          )}

          {/* 睡眠品質 */}
          {data.sleepQuality.length > 0 && (
            <div className="card">
              <div className="section-label">💤 近期睡眠品質</div>
              {data.sleepQuality.map((s, i) => (
                <div key={i} className="purchase-row">
                  <div className="row-sub">{s.date}</div>
                  <span className={`chip ${s.quality === '安穩' ? 'chip-green' : s.quality === '不安穩' ? 'chip-red' : 'chip-gray'}`}>
                    {s.quality}
                  </span>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
