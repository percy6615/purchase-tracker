// src/pages/school/SchoolSettings.jsx — 新增 / 管理孩子資料
import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../context/AuthContext';

export default function SchoolSettings() {
  const qc = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name:'', schoolName:'', gradeClass:'', birthDate:'' });
  const [error, setError] = useState('');

  const { data: students = [] } = useQuery({
    queryKey: ['students'],
    queryFn:  () => api.get('/students').then(r => r.data),
  });

  const { mutate: addStudent, isPending } = useMutation({
    mutationFn: data => api.post('/students', data).then(r => r.data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['students'] }); setShowForm(false); setForm({ name:'', schoolName:'', gradeClass:'', birthDate:'' }); },
    onError: e => setError(e.response?.data?.error || '新增失敗'),
  });

  const { mutate: deleteStudent } = useMutation({
    mutationFn: id => api.delete(`/students/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['students'] }),
  });

  return (
    <div className="page-container">
      <h1 className="page-title">⚙️ 孩子管理</h1>

      {students.map(s => (
        <div key={s.id} className="card" style={{ marginBottom: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div className="student-avatar">{s.name[0]}</div>
              <div>
                <div style={{ fontWeight: 700 }}>{s.name}</div>
                <div style={{ fontSize: 12, color: 'var(--gray-500)' }}>
                  {s.schoolName}{s.gradeClass ? ` · ${s.gradeClass}` : ''}
                </div>
                <div style={{ fontSize: 11, color: 'var(--gray-400)' }}>
                  共 {s._count?.dailyLogs || 0} 筆記錄
                </div>
              </div>
            </div>
            <button className="btn btn-danger-ghost btn-sm" onClick={() => {
              if (window.confirm(`確定刪除「${s.name}」及所有聯絡簿紀錄？`)) deleteStudent(s.id);
            }}>🗑</button>
          </div>
        </div>
      ))}

      {showForm ? (
        <div className="card">
          <div className="modal-title" style={{ marginBottom: 16 }}>新增孩子</div>
          {error && <div className="form-error">{error}</div>}
          <div className="form-row">
            <label className="form-label">姓名 *</label>
            <input className="form-input" value={form.name} onChange={e => setForm(f=>({...f,name:e.target.value}))} placeholder="孩子的名字" />
          </div>
          <div className="form-row">
            <label className="form-label">學校名稱</label>
            <input className="form-input" value={form.schoolName} onChange={e => setForm(f=>({...f,schoolName:e.target.value}))} placeholder="例如：陽光幼兒園" />
          </div>
          <div className="form-row">
            <label className="form-label">班級</label>
            <input className="form-input" value={form.gradeClass} onChange={e => setForm(f=>({...f,gradeClass:e.target.value}))} placeholder="例如：草莓班" />
          </div>
          <div className="form-row">
            <label className="form-label">生日</label>
            <input className="form-input" type="date" value={form.birthDate} onChange={e => setForm(f=>({...f,birthDate:e.target.value}))} />
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button className="btn btn-ghost" style={{ flex: 1 }} onClick={() => setShowForm(false)}>取消</button>
            <button className="btn btn-primary" style={{ flex: 1 }} onClick={() => addStudent(form)} disabled={isPending}>
              {isPending ? '新增中...' : '✓ 新增'}
            </button>
          </div>
        </div>
      ) : (
        <button className="btn btn-primary btn-full" onClick={() => setShowForm(true)}>
          ➕ 新增孩子
        </button>
      )}
    </div>
  );
}
