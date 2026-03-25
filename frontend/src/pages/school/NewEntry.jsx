// src/pages/school/NewEntry.jsx — 拍照 + OCR 自動填表 + 手動確認
import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../context/AuthContext';

const ACTIVITIES = ['玩具/教具','圖卡/認字','體能','音樂/兒歌','生活常規','其他'];
const MOODS      = ['愉悅','穩定','生氣','哭鬧'];
const SYMPTOMS   = ['打噴嚏','咳嗽','發燒','腹瀉','尿布疹','紅斑','嘔吐','流鼻涕','鼻塞'];
const SLEEP_Q    = ['安穩','普通','不安穩'];
const TASK_CATS  = ['一般','作業','帶回物品','簽名'];

const today = new Date().toISOString().split('T')[0];

function emptyForm() {
  return {
    date: today, dropOffTime: '', pickUpTime: '',
    milkFeedings: [], snacks: [], sleepSessions: [],
    activities: [], bowelMovements: [], moods: [], symptoms: [],
    temperatures: [], teacherNote: '', parentReply: '',
    tasks: [], imageBase64: null,
  };
}

export default function NewEntry() {
  const navigate  = useNavigate();
  const qc        = useQueryClient();
  const fileRef   = useRef(null);

  const [step,         setStep]        = useState('photo');  // photo | review | form
  const [form,         setForm]        = useState(emptyForm());
  const [studentId,    setStudentId]   = useState('');
  const [ocrLoading,   setOcrLoading]  = useState(false);
  const [ocrError,     setOcrError]    = useState('');
  const [preview,      setPreview]     = useState(null);
  const [newTask,      setNewTask]     = useState('');
  const [newTaskCat,   setNewTaskCat]  = useState('一般');

  const { data: students = [] } = useQuery({
    queryKey: ['students'],
    queryFn: () => api.get('/students').then(r => r.data),
  });

  const { mutate: saveLog, isPending: saving } = useMutation({
    mutationFn: data => api.post('/logs', data).then(r => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['logs'] });
      qc.invalidateQueries({ queryKey: ['tasks'] });
      navigate('/school');
    },
  });

  // ── 圖片壓縮並轉 base64 ─────────────────────────────────────────
  const handleImage = async (file) => {
    const reader = new FileReader();
    reader.onload = async (e) => {
      const base64 = e.target.result;
      setPreview(base64);
      setForm(f => ({ ...f, imageBase64: base64 }));
      setStep('review');
    };
    reader.readAsDataURL(file);
  };

  // ── 呼叫 OCR API ────────────────────────────────────────────────
  const runOcr = async () => {
    setOcrLoading(true); setOcrError('');
    try {
      const { data } = await api.post('/ocr/analyze', {
        imageBase64: form.imageBase64,
        mediaType:   'image/jpeg',
      });
      if (data.success && data.structured) {
        const s = data.structured;
        setForm(f => ({
          ...f,
          date:          s.date          || f.date,
          dropOffTime:   s.dropOffTime   || '',
          pickUpTime:    s.pickUpTime    || '',
          milkFeedings:  s.milkFeedings  || [],
          snacks:        s.snacks        || [],
          sleepSessions: s.sleepSessions || [],
          activities:    s.activities    || [],
          bowelMovements: s.bowelMovements || [],
          moods:         s.moods         || [],
          symptoms:      s.symptoms      || [],
          temperatures:  s.temperatures  || [],
          teacherNote:   s.teacherNote   || '',
          parentReply:   s.parentReply   || '',
          tasks:         (s.tasks        || []).map(t => ({ ...t, id: Math.random() })),
          ocrRawText:    s.ocrRawText    || '',
        }));
        setStep('form');
      } else {
        setOcrError(data.error || '辨識失敗，請手動填寫');
        setStep('form');
      }
    } catch {
      setOcrError('OCR 服務錯誤，請手動填寫');
      setStep('form');
    } finally { setOcrLoading(false); }
  };

  // ── 多選 toggle ─────────────────────────────────────────────────
  const toggle = (field, val) => setForm(f => ({
    ...f,
    [field]: f[field].includes(val) ? f[field].filter(v => v !== val) : [...f[field], val]
  }));

  // ── 新增待辦 ────────────────────────────────────────────────────
  const addTask = () => {
    if (!newTask.trim()) return;
    setForm(f => ({
      ...f,
      tasks: [...f.tasks, { id: Math.random(), content: newTask.trim(), category: newTaskCat }]
    }));
    setNewTask('');
  };

  const handleSubmit = () => {
    if (!studentId) { alert('請選擇孩子'); return; }
    saveLog({
      ...form,
      studentId,
      imageUrl: form.imageBase64,
      tasks: form.tasks.map(({ id, ...t }) => t),
    });
  };

  // ─────────────── UI ──────────────────────────────────────────────

  if (step === 'photo') return (
    <div className="page-container">
      <h1 className="page-title">📷 新增今日紀錄</h1>

      <div className="card" style={{ marginBottom: 12 }}>
        <div className="form-row">
          <label className="form-label">選擇孩子</label>
          <select className="form-input" value={studentId} onChange={e => setStudentId(e.target.value)}>
            <option value="">請選擇...</option>
            {students.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
      </div>

      <div className="scan-hero">
        <div className="scan-icon">📔</div>
        <p className="scan-hint">拍下聯絡簿，AI 自動辨識填表</p>
        <input ref={fileRef} type="file" accept="image/*" capture="environment"
          style={{ display: 'none' }} onChange={e => e.target.files[0] && handleImage(e.target.files[0])} />
        <button className="btn btn-primary btn-full scan-btn" onClick={() => fileRef.current.click()}>
          📷 拍照 / 選取圖片
        </button>
      </div>

      <div className="divider"><span>或</span></div>

      <button className="btn btn-ghost btn-full" onClick={() => setStep('form')}>
        ✏️ 直接手動填寫
      </button>
    </div>
  );

  if (step === 'review') return (
    <div className="page-container">
      <h1 className="page-title">確認圖片</h1>
      {preview && <img src={preview} alt="聯絡簿" style={{ width:'100%', borderRadius: 10, marginBottom: 16 }} />}
      {ocrError && (
        <div className="alert alert-warning" style={{ marginBottom: 12 }}>
          <span className="alert-icon">⚠️</span>
          <div><div className="alert-title">{ocrError}</div></div>
        </div>
      )}
      <div style={{ display: 'flex', gap: 10 }}>
        <button className="btn btn-ghost" style={{ flex: 1 }} onClick={() => setStep('photo')}>← 重拍</button>
        <button className="btn btn-primary" style={{ flex: 1 }} onClick={runOcr} disabled={ocrLoading}>
          {ocrLoading ? '🤖 AI 辨識中...' : '🤖 自動辨識填表'}
        </button>
      </div>
      <button className="btn btn-ghost btn-full" style={{ marginTop: 8 }} onClick={() => setStep('form')}>
        跳過，直接手動填寫
      </button>
    </div>
  );

  // step === 'form'
  return (
    <div className="page-container">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <h1 className="page-title" style={{ marginBottom: 0 }}>📝 確認 / 填寫</h1>
        <button className="btn btn-ghost btn-sm" onClick={() => setStep('photo')}>← 重拍</button>
      </div>

      {ocrError && (
        <div className="alert alert-warning" style={{ marginBottom: 12 }}>
          <span className="alert-icon">⚠️</span><div><div className="alert-title">{ocrError}</div></div>
        </div>
      )}

      <div className="card">
        {/* 孩子 & 日期 */}
        <div className="form-grid-2">
          <div className="form-row">
            <label className="form-label">孩子</label>
            <select className="form-input" value={studentId} onChange={e => setStudentId(e.target.value)}>
              <option value="">請選擇</option>
              {students.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div className="form-row">
            <label className="form-label">日期</label>
            <input className="form-input" type="date" value={form.date}
              onChange={e => setForm(f => ({ ...f, date: e.target.value }))} />
          </div>
        </div>

        {/* 托送時間 */}
        <div className="form-grid-2">
          <div className="form-row">
            <label className="form-label">托送時間</label>
            <input className="form-input" type="time" value={form.dropOffTime}
              onChange={e => setForm(f => ({ ...f, dropOffTime: e.target.value }))} />
          </div>
          <div className="form-row">
            <label className="form-label">接送時間</label>
            <input className="form-input" type="time" value={form.pickUpTime}
              onChange={e => setForm(f => ({ ...f, pickUpTime: e.target.value }))} />
          </div>
        </div>

        {/* 體溫 */}
        <div className="form-row">
          <label className="form-label">體溫記錄</label>
          {form.temperatures.map((t, i) => (
            <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 6 }}>
              <input className="form-input" type="time" style={{ flex: 1 }} value={t.time}
                onChange={e => {
                  const arr = [...form.temperatures];
                  arr[i] = { ...arr[i], time: e.target.value };
                  setForm(f => ({ ...f, temperatures: arr }));
                }} />
              <input className="form-input" type="number" step="0.1" style={{ flex: 1 }} value={t.value}
                placeholder="°C"
                onChange={e => {
                  const arr = [...form.temperatures];
                  arr[i] = { ...arr[i], value: parseFloat(e.target.value) };
                  setForm(f => ({ ...f, temperatures: arr }));
                }} />
              <button className="btn btn-danger-ghost btn-sm"
                onClick={() => setForm(f => ({ ...f, temperatures: f.temperatures.filter((_, j) => j !== i) }))}>✕</button>
            </div>
          ))}
          <button className="btn btn-ghost btn-sm" onClick={() =>
            setForm(f => ({ ...f, temperatures: [...f.temperatures, { time: '', value: '' }] }))}>
            + 新增體溫
          </button>
        </div>

        {/* 情緒 */}
        <div className="form-row">
          <label className="form-label">情緒狀態</label>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {MOODS.map(m => (
              <button key={m} type="button"
                className={`filter-chip ${form.moods.includes(m) ? 'active' : ''}`}
                onClick={() => toggle('moods', m)}>{m}</button>
            ))}
          </div>
        </div>

        {/* 症狀 */}
        <div className="form-row">
          <label className="form-label">症狀</label>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {SYMPTOMS.map(s => (
              <button key={s} type="button"
                className={`filter-chip ${form.symptoms.includes(s) ? 'active-red' : ''}`}
                onClick={() => toggle('symptoms', s)}>{s}</button>
            ))}
          </div>
        </div>

        {/* 活動 */}
        <div className="form-row">
          <label className="form-label">今日活動</label>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {ACTIVITIES.map(a => (
              <button key={a} type="button"
                className={`filter-chip ${form.activities.includes(a) ? 'active' : ''}`}
                onClick={() => toggle('activities', a)}>{a}</button>
            ))}
          </div>
        </div>

        {/* 睡眠 */}
        <div className="form-row">
          <label className="form-label">睡眠狀況</label>
          {form.sleepSessions.map((s, i) => (
            <div key={i} style={{ display: 'flex', gap: 6, marginBottom: 6, alignItems: 'center' }}>
              <input className="form-input" type="time" style={{ flex: 1 }} value={s.start}
                onChange={e => { const a=[...form.sleepSessions]; a[i]={...a[i],start:e.target.value}; setForm(f=>({...f,sleepSessions:a})); }} />
              <span style={{ color: 'var(--gray-400)' }}>~</span>
              <input className="form-input" type="time" style={{ flex: 1 }} value={s.end}
                onChange={e => { const a=[...form.sleepSessions]; a[i]={...a[i],end:e.target.value}; setForm(f=>({...f,sleepSessions:a})); }} />
              <select className="form-input" style={{ flex: 1 }} value={s.quality}
                onChange={e => { const a=[...form.sleepSessions]; a[i]={...a[i],quality:e.target.value}; setForm(f=>({...f,sleepSessions:a})); }}>
                {SLEEP_Q.map(q => <option key={q}>{q}</option>)}
              </select>
              <button className="btn btn-danger-ghost btn-sm"
                onClick={() => setForm(f=>({...f,sleepSessions:f.sleepSessions.filter((_,j)=>j!==i)}))}>✕</button>
            </div>
          ))}
          <button className="btn btn-ghost btn-sm" onClick={() =>
            setForm(f=>({...f,sleepSessions:[...f.sleepSessions,{start:'',end:'',quality:'安穩'}]}))}>
            + 新增睡眠
          </button>
        </div>

        {/* 老師的話 */}
        <div className="form-row">
          <label className="form-label">老師的話</label>
          <textarea className="form-input" rows={3} value={form.teacherNote}
            placeholder="老師手寫的評語..."
            onChange={e => setForm(f => ({ ...f, teacherNote: e.target.value }))} />
        </div>

        {/* 家長回覆 */}
        <div className="form-row">
          <label className="form-label">家長回覆</label>
          <textarea className="form-input" rows={2} value={form.parentReply}
            placeholder="家長的回覆..."
            onChange={e => setForm(f => ({ ...f, parentReply: e.target.value }))} />
        </div>

        {/* 待辦事項 */}
        <div className="form-row">
          <label className="form-label">待辦 / 備忘</label>
          {form.tasks.map((t, i) => (
            <div key={t.id || i} style={{ display: 'flex', gap: 6, marginBottom: 6, alignItems: 'center' }}>
              <span className={`chip ${t.category === '作業' ? 'chip-red' : t.category === '帶回物品' ? 'chip-blue' : t.category === '簽名' ? 'chip-green' : 'chip-gray'}`}
                style={{ fontSize: 10, whiteSpace: 'nowrap' }}>{t.category}</span>
              <span style={{ flex: 1, fontSize: 13 }}>{t.content}</span>
              <button className="btn btn-danger-ghost btn-sm"
                onClick={() => setForm(f => ({ ...f, tasks: f.tasks.filter((_, j) => j !== i) }))}>✕</button>
            </div>
          ))}
          <div style={{ display: 'flex', gap: 8 }}>
            <select className="form-input" style={{ width: 90, padding: '8px 6px' }}
              value={newTaskCat} onChange={e => setNewTaskCat(e.target.value)}>
              {TASK_CATS.map(c => <option key={c}>{c}</option>)}
            </select>
            <input className="form-input" type="text" style={{ flex: 1 }}
              placeholder="新增待辦..." value={newTask}
              onChange={e => setNewTask(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && addTask()} />
            <button className="btn btn-ghost" onClick={addTask}>+</button>
          </div>
        </div>

        <button className="btn btn-primary btn-full" onClick={handleSubmit} disabled={saving}>
          {saving ? '儲存中...' : '💾 儲存今日紀錄'}
        </button>
      </div>
    </div>
  );
}
