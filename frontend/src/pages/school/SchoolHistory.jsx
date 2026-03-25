// src/pages/school/SchoolHistory.jsx — 歷史紀錄列表
import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../context/AuthContext';

const MOOD_EMOJI = { 愉悅:'😄', 穩定:'😊', 生氣:'😠', 哭鬧:'😢' };

export default function SchoolHistory() {
  const qc = useQueryClient();
  const [studentId, setStudentId] = useState('');
  const [expanded,  setExpanded]  = useState(null);
  const [deleteId,  setDeleteId]  = useState(null);

  const { data: students = [] } = useQuery({
    queryKey: ['students'],
    queryFn: () => api.get('/students').then(r => r.data),
  });

  const currentId = studentId || students[0]?.id;

  const { data, isLoading } = useQuery({
    queryKey: ['logs', currentId],
    queryFn: () => api.get('/logs', { params: { studentId: currentId, limit: 50 } }).then(r => r.data),
    enabled: !!currentId,
  });

  const { mutate: deleteLog } = useMutation({
    mutationFn: id => api.delete(`/logs/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['logs'] }); setDeleteId(null); }
  });

  const logs = data?.logs || [];

  return (
    <div className="page-container">
      <h1 className="page-title">📚 歷史紀錄</h1>

      {students.length > 1 && (
        <div className="filter-scroll" style={{ marginBottom: 16 }}>
          {students.map(s => (
            <button key={s.id}
              className={`filter-chip ${(currentId === s.id || (!studentId && students[0]?.id === s.id)) ? 'active' : ''}`}
              onClick={() => setStudentId(s.id)}>{s.name}</button>
          ))}
        </div>
      )}

      {isLoading && <div className="loading">載入中...</div>}

      {!isLoading && logs.length === 0 && (
        <div className="empty-card">
          <div className="empty-icon">📭</div>
          <p className="empty-title">還沒有紀錄</p>
        </div>
      )}

      {logs.map(log => (
        <div key={log.id} className="card" style={{ marginBottom: 10 }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', cursor: 'pointer' }}
            onClick={() => setExpanded(expanded === log.id ? null : log.id)}>
            <div>
              <div style={{ fontWeight: 700, fontSize: 15 }}>
                {log.date?.slice(0, 10)}
                {' '}
                {(log.moods || []).map(m => MOOD_EMOJI[m] || '').join('')}
              </div>
              <div style={{ fontSize: 12, color: 'var(--gray-500)', marginTop: 3 }}>
                {log.dropOffTime && `托送 ${log.dropOffTime}`}
                {log.dropOffTime && log.pickUpTime && ' · '}
                {log.pickUpTime && `接送 ${log.pickUpTime}`}
                {(log.symptoms || []).length > 0 && (
                  <span style={{ color: 'var(--danger)', marginLeft: 8 }}>
                    ⚕ {log.symptoms.join('、')}
                  </span>
                )}
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {log.tasks?.length > 0 && (
                <span className="task-badge">{log.tasks.filter(t => !t.isCompleted).length} 待辦</span>
              )}
              <span style={{ color: 'var(--gray-400)', fontSize: 18 }}>
                {expanded === log.id ? '▲' : '▼'}
              </span>
            </div>
          </div>

          {expanded === log.id && (
            <div style={{ marginTop: 12, borderTop: '1px solid var(--gray-200)', paddingTop: 12 }}>
              {/* 體溫 */}
              {(log.temperatures || []).length > 0 && (
                <div style={{ display: 'flex', gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
                  {log.temperatures.map((t, i) => (
                    <span key={i} className={`temp-badge ${t.value >= 37.5 ? 'temp-high' : 'temp-ok'}`}>
                      🌡 {t.time} {t.value}°C
                    </span>
                  ))}
                </div>
              )}
              {/* 睡眠 */}
              {(log.sleepSessions || []).length > 0 && (
                <div style={{ marginBottom: 10 }}>
                  <div className="section-label">睡眠</div>
                  {log.sleepSessions.map((s, i) => (
                    <span key={i} className="chip chip-blue" style={{ marginRight: 6 }}>
                      {s.start}~{s.end} {s.quality}
                    </span>
                  ))}
                </div>
              )}
              {/* 老師的話 */}
              {log.teacherNote && (
                <div className="teacher-note" style={{ marginBottom: 10 }}>
                  <div style={{ fontSize: 11, color: 'var(--gray-400)', marginBottom: 4 }}>老師的話</div>
                  <div style={{ fontSize: 13, lineHeight: 1.6 }}>{log.teacherNote}</div>
                </div>
              )}
              {/* 家長回覆 */}
              {log.parentReply && (
                <div style={{ marginBottom: 10, padding: '8px 12px', background: 'var(--primary-light)', borderRadius: 8 }}>
                  <div style={{ fontSize: 11, color: 'var(--primary)', marginBottom: 4 }}>家長回覆</div>
                  <div style={{ fontSize: 13 }}>{log.parentReply}</div>
                </div>
              )}
              {/* 待辦 */}
              {(log.tasks || []).length > 0 && (
                <div>
                  <div className="section-label">待辦事項</div>
                  {log.tasks.map(t => (
                    <div key={t.id} style={{ fontSize: 13, padding: '3px 0',
                      textDecoration: t.isCompleted ? 'line-through' : 'none',
                      color: t.isCompleted ? 'var(--gray-400)' : 'inherit' }}>
                      {t.isCompleted ? '✓' : '○'} {t.content}
                    </div>
                  ))}
                </div>
              )}
              {/* 原始圖 */}
              {log.imageUrl && (
                <details style={{ marginTop: 10 }}>
                  <summary style={{ fontSize: 12, color: 'var(--gray-500)', cursor: 'pointer' }}>查看原始圖片</summary>
                  <img src={log.imageUrl} alt="聯絡簿" style={{ width: '100%', marginTop: 8, borderRadius: 8 }} />
                </details>
              )}
              <button className="btn btn-danger-ghost btn-sm"
                style={{ marginTop: 10, width: '100%' }}
                onClick={() => setDeleteId(log.id)}>
                🗑 刪除此紀錄
              </button>
            </div>
          )}
        </div>
      ))}

      {/* 刪除確認 */}
      {deleteId && (
        <div className="modal-overlay" onClick={() => setDeleteId(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-title">⚠️ 刪除紀錄</div>
            <p className="modal-body">確定要刪除此日的聯絡簿紀錄？此操作無法復原。</p>
            <div className="modal-actions">
              <button className="btn btn-ghost" onClick={() => setDeleteId(null)}>取消</button>
              <button className="btn btn-danger" onClick={() => deleteLog(deleteId)}>確認刪除</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
