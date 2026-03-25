// src/routes/students.js — 孩子資料管理
const router = require('express').Router();
const { body, validationResult } = require('express-validator');
const { PrismaClient } = require('@prisma/client');
const auth = require('../middleware/auth');
const prisma = new PrismaClient();

// GET /api/students — 取得目前使用者的所有孩子
router.get('/', auth, async (req, res, next) => {
  try {
    const students = await prisma.student.findMany({
      where: { userId: req.user.id },
      include: {
        _count: { select: { dailyLogs: true } },
        dailyLogs: { orderBy: { date: 'desc' }, take: 1 }
      },
      orderBy: { createdAt: 'asc' }
    });
    res.json(students);
  } catch (e) { next(e); }
});

// GET /api/students/:id — 單一孩子詳情
router.get('/:id', auth, async (req, res, next) => {
  try {
    const student = await prisma.student.findFirst({
      where: { id: +req.params.id, userId: req.user.id }
    });
    if (!student) return res.status(404).json({ error: '找不到此孩子資料' });
    res.json(student);
  } catch (e) { next(e); }
});

// POST /api/students — 新增孩子
router.post('/', auth,
  body('name').notEmpty().trim().withMessage('請輸入孩子姓名'),
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    try {
      const { name, schoolName, gradeClass, birthDate, avatar } = req.body;
      const student = await prisma.student.create({
        data: { userId: req.user.id, name, schoolName, gradeClass,
          birthDate: birthDate ? new Date(birthDate) : null, avatar }
      });
      res.status(201).json(student);
    } catch (e) { next(e); }
  }
);

// PUT /api/students/:id — 更新孩子資料
router.put('/:id', auth, async (req, res, next) => {
  try {
    const { name, schoolName, gradeClass, birthDate, avatar } = req.body;
    const student = await prisma.student.updateMany({
      where: { id: +req.params.id, userId: req.user.id },
      data: { name, schoolName, gradeClass,
        birthDate: birthDate ? new Date(birthDate) : null, avatar }
    });
    res.json(student);
  } catch (e) { next(e); }
});

// DELETE /api/students/:id
router.delete('/:id', auth, async (req, res, next) => {
  try {
    await prisma.student.deleteMany({ where: { id: +req.params.id, userId: req.user.id } });
    res.status(204).end();
  } catch (e) { next(e); }
});

module.exports = router;
