// src/pages/school/SchoolDashboard.jsx — 聯絡簿今日概況
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { api } from '../../context/AuthContext';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
function useStudents() {
  return useQuery({
    queryKey: ['students'],
    queryFn: () => api.get('/students').then(r => r.data),
  });
}

function useTasks(studentId) {
  return useQuery({
    queryKey: ['tasks', studentId, 'pending'],
    queryFn: () => api.get('/tasks', { params: { studentId, completed: false } }).then(r => r.data),
    enabled: !!studentId,
  });
}

function useRecentLog(studentId) {
  return useQuery({
    queryKey: ['logs', studentId, 'recent'],
    queryFn: () => api.get('/logs', { params: { studentId, limit: 1 } }).then(r => r.data.logs[0] || null),
    enabled: !!studentId,
  });
}

const MOOD_EMOJI = { 愉悅: '😄', 穩定: '😊', 生氣: '😠', 哭鬧: '😢' };
const CATEGORY_COLOR = { 作業: 'chip-red', 帶回物品: 'chip-blue', 簽名: 'chip-green', 一般: 'chip-gray' };

export default function SchoolDashboard() {
  const navigate = useNavigate();
  const { data: students = [], isLoading } = useStudents();
  const [activeStudentId, setActiveStudentId] = useState(null);

  const currentId = activeStudentId || students[0]?.id;
  const { data: tasks  = [] } = useTasks(currentId);
  const { data: recentLog }   = useRecentLog(currentId);
  const { mutate: toggleTask } = useToggleTask();

  function useToggleTask() {
   
    const qc = useQueryClient();
    
    return useMutation({
      mutationFn: id => api.patch(`/tasks/${id}/toggle`).then(r => r.data),
      onSuccess: () => qc.invalidateQueries({ queryKey: ['tasks'] }),
    });
  }

  if (isLoading) return <div className="loading">載入中...</div>;

  if (students.length === 0) return (
    <div className="page-container">
      <h1 className="page-title">📓 家庭聯絡簿</h1>
      <div className="empty-card">
        <div className="empty-icon">👶</div>
        <p className="empty-title">還沒有孩子資料</p>
        <p className="empty-sub">先新增孩子的基本資料，開始記錄每天的狀況</p>
        <button className="btn btn-primary" onClick={() => navigate('/school/settings')}>
          ➕ 新增孩子
        </button>
      </div>
    </div>
  );

  const student = students.find(s => s.id === currentId) || students[0];

  return (
    <div className="page-container">
      <h1 className="page-title">📓 家庭聯絡簿</h1>

      {/* 孩子切換器 */}
      {students.length > 1 && (
        <div className="filter-scroll" style={{ marginBottom: 16 }}>
          {students.map(s => (
            <button key={s.id}
              className={`filter-chip ${(currentId === s.id) ? 'active' : ''}`}
              onClick={() => setActiveStudentId(s.id)}>
              {s.name}
            </button>
          ))}
        </div>
      )}

      {/* 孩子資訊卡 */}
      <div className="card" style={{ marginBottom: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div className="student-avatar">{student.name[0]}</div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 16 }}>{student.name}</div>
              <div style={{ fontSize: 12, color: 'var(--gray-500)' }}>
                {student.schoolName}{student.gradeClass ? ` · ${student.gradeClass}` : ''}
              </div>
            </div>
          </div>
          <button className="btn btn-primary btn-sm" onClick={() => navigate('/school/new-entry')}>
            📷 新增今日
          </button>
        </div>
      </div>

      {/* 最近一筆記錄 */}
      {recentLog && (
        <div className="card" style={{ marginBottom: 12 }}>
          <div className="section-label">最新紀錄 · {recentLog.date?.slice(0, 10)}</div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
            {(recentLog.moods || []).map(m => (
              <span key={m} style={{ fontSize: 20 }}>{MOOD_EMOJI[m] || m}</span>
            ))}
            {(recentLog.symptoms || []).length > 0 && (
              <span className="chip chip-red" style={{ fontSize: 11 }}>
                ⚕ {recentLog.symptoms.join('、')}
              </span>
            )}
          </div>
          {recentLog.teacherNote && (
            <div className="teacher-note">
              <div style={{ fontSize: 11, color: 'var(--gray-400)', marginBottom: 4 }}>老師的話</div>
              <div style={{ fontSize: 13, lineHeight: 1.6 }}>{recentLog.teacherNote}</div>
            </div>
          )}
          {(recentLog.temperatures || []).length > 0 && (
            <div style={{ marginTop: 10, display: 'flex', gap: 12 }}>
              {recentLog.temperatures.map((t, i) => (
                <div key={i} className={`temp-badge ${t.value >= 37.5 ? 'temp-high' : 'temp-ok'}`}>
                  🌡 {t.time} · {t.value}°C
                </div>
              ))}
            </div>
          )}
          <button className="btn btn-ghost btn-sm" style={{ marginTop: 10, width: '100%' }}
            onClick={() => navigate(`/school/history`)}>
            查看完整紀錄 →
          </button>
        </div>
      )}

      {/* 未完成待辦 */}
      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <div className="section-label" style={{ marginBottom: 0 }}>
            📋 待辦事項 {tasks.length > 0 && <span className="task-badge">{tasks.length}</span>}
          </div>
        </div>
        {tasks.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '16px 0', color: 'var(--gray-400)', fontSize: 13 }}>
            🎉 目前沒有待辦事項
          </div>
        ) : (
          tasks.slice(0, 5).map(task => (
            <div key={task.id} className="task-row" onClick={() => toggleTask(task.id)}>
              <div className={`task-check ${task.isCompleted ? 'done' : ''}`}>
                {task.isCompleted ? '✓' : ''}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13, textDecoration: task.isCompleted ? 'line-through' : 'none',
                  color: task.isCompleted ? 'var(--gray-400)' : 'inherit' }}>
                  {task.content}
                </div>
                <div style={{ fontSize: 11, color: 'var(--gray-400)', marginTop: 2 }}>
                  {task.log?.date?.slice(0, 10)}
                </div>
              </div>
              <span className={`chip ${CATEGORY_COLOR[task.category] || 'chip-gray'}`} style={{ fontSize: 10 }}>
                {task.category}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
