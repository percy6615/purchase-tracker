// src/routes/tasks.js — 待辦事項管理
const router = require('express').Router();
const { PrismaClient } = require('@prisma/client');
const auth = require('../middleware/auth');
const prisma = new PrismaClient();

// GET /api/tasks?studentId=&completed=false — 取得待辦清單
router.get('/', auth, async (req, res, next) => {
  try {
    const { studentId, completed } = req.query;
    const where = {
      log: { student: { userId: req.user.id } }
    };
    if (studentId)          where.log = { studentId: +studentId, student: { userId: req.user.id } };
    if (completed !== undefined) where.isCompleted = completed === 'true';

    const tasks = await prisma.task.findMany({
      where,
      orderBy: [{ isCompleted: 'asc' }, { createdAt: 'desc' }],
      include: {
        log: {
          select: { date: true, student: { select: { name: true } } }
        }
      }
    });
    res.json(tasks);
  } catch (e) { next(e); }
});

// PATCH /api/tasks/:id/toggle — 切換完成狀態
router.patch('/:id/toggle', auth, async (req, res, next) => {
  try {
    const task = await prisma.task.findFirst({
      where: { id: +req.params.id, log: { student: { userId: req.user.id } } }
    });
    if (!task) return res.status(404).json({ error: '找不到此待辦' });
    const updated = await prisma.task.update({
      where: { id: +req.params.id },
      data:  { isCompleted: !task.isCompleted }
    });
    res.json(updated);
  } catch (e) { next(e); }
});

// POST /api/tasks — 新增待辦（給現有 log）
router.post('/', auth, async (req, res, next) => {
  try {
    const { logId, content, category, dueDate } = req.body;
    const log = await prisma.dailyLog.findFirst({
      where: { id: +logId, student: { userId: req.user.id } }
    });
    if (!log) return res.status(403).json({ error: '無權限' });
    const task = await prisma.task.create({
      data: { logId: +logId, content, category: category || '一般',
        dueDate: dueDate ? new Date(dueDate) : null }
    });
    res.status(201).json(task);
  } catch (e) { next(e); }
});

// DELETE /api/tasks/:id
router.delete('/:id', auth, async (req, res, next) => {
  try {
    await prisma.task.deleteMany({
      where: { id: +req.params.id, log: { student: { userId: req.user.id } } }
    });
    res.status(204).end();
  } catch (e) { next(e); }
});

module.exports = router;
