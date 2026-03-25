// src/routes/logs.js — 每日聯絡簿 CRUD
const router = require('express').Router();
const { PrismaClient } = require('@prisma/client');
const auth = require('../middleware/auth');
const prisma = new PrismaClient();

// GET /api/logs?studentId=&page=&limit= — 取得紀錄清單
router.get('/', auth, async (req, res, next) => {
  try {
    const { studentId, page = 1, limit = 20 } = req.query;
    // 驗證此 student 屬於目前使用者
    if (studentId) {
      const owned = await prisma.student.findFirst({
        where: { id: +studentId, userId: req.user.id }
      });
      if (!owned) return res.status(403).json({ error: '無權限' });
    }

    const where = studentId ? { studentId: +studentId } : {
      student: { userId: req.user.id }
    };

    const [logs, total] = await Promise.all([
      prisma.dailyLog.findMany({
        where,
        skip: (+page - 1) * +limit,
        take: +limit,
        orderBy: { date: 'desc' },
        include: {
          student: { select: { name: true, gradeClass: true } },
          tasks: true,
        }
      }),
      prisma.dailyLog.count({ where })
    ]);

    res.json({ logs, total, page: +page, totalPages: Math.ceil(total / limit) });
  } catch (e) { next(e); }
});

// GET /api/logs/:id — 單筆詳情
router.get('/:id', auth, async (req, res, next) => {
  try {
    const log = await prisma.dailyLog.findFirst({
      where: { id: +req.params.id, student: { userId: req.user.id } },
      include: { student: true, tasks: { orderBy: { createdAt: 'asc' } } }
    });
    if (!log) return res.status(404).json({ error: '找不到此紀錄' });
    res.json(log);
  } catch (e) { next(e); }
});

// POST /api/logs — 新增每日紀錄
router.post('/', auth, async (req, res, next) => {
  try {
    const {
      studentId, date,
      dropOffTime, pickUpTime,
      milkFeedings, snacks, sleepSessions,
      activities, bowelMovements, moods, symptoms, temperatures,
      teacherNote, parentReply,
      imageUrl, ocrRawText,
      tasks: taskList = []
    } = req.body;

    // 驗證 student 屬於使用者
    const student = await prisma.student.findFirst({
      where: { id: +studentId, userId: req.user.id }
    });
    if (!student) return res.status(403).json({ error: '無權限' });

    const log = await prisma.dailyLog.create({
      data: {
        studentId: +studentId,
        date: new Date(date),
        dropOffTime, pickUpTime,
        milkFeedings, snacks, sleepSessions,
        activities:    activities    || [],
        bowelMovements, moods: moods || [],
        symptoms:      symptoms      || [],
        temperatures,
        teacherNote, parentReply,
        imageUrl, ocrRawText,
        tasks: {
          create: taskList.map(t => ({
            content:  t.content,
            category: t.category || '一般',
            dueDate:  t.dueDate ? new Date(t.dueDate) : null,
          }))
        }
      },
      include: { tasks: true, student: { select: { name: true } } }
    });

    res.status(201).json(log);
  } catch (e) { next(e); }
});

// PUT /api/logs/:id — 更新紀錄（手動修正 OCR 結果）
router.put('/:id', auth, async (req, res, next) => {
  try {
    const allowed = await prisma.dailyLog.findFirst({
      where: { id: +req.params.id, student: { userId: req.user.id } }
    });
    if (!allowed) return res.status(403).json({ error: '無權限' });

    const {
      dropOffTime, pickUpTime, milkFeedings, snacks, sleepSessions,
      activities, bowelMovements, moods, symptoms, temperatures,
      teacherNote, parentReply
    } = req.body;

    const log = await prisma.dailyLog.update({
      where: { id: +req.params.id },
      data: {
        dropOffTime, pickUpTime, milkFeedings, snacks, sleepSessions,
        activities, bowelMovements, moods, symptoms, temperatures,
        teacherNote, parentReply
      },
      include: { tasks: true }
    });
    res.json(log);
  } catch (e) { next(e); }
});

// DELETE /api/logs/:id
router.delete('/:id', auth, async (req, res, next) => {
  try {
    const allowed = await prisma.dailyLog.findFirst({
      where: { id: +req.params.id, student: { userId: req.user.id } }
    });
    if (!allowed) return res.status(403).json({ error: '無權限' });
    await prisma.dailyLog.delete({ where: { id: +req.params.id } });
    res.status(204).end();
  } catch (e) { next(e); }
});

module.exports = router;
