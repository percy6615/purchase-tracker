// src/routes/auth.js
const router  = require('express').Router();
const bcrypt  = require('bcryptjs');
const jwt     = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

// POST /api/auth/register
router.post('/register',
  body('username').notEmpty().withMessage('帳號不能為空').trim(),
  body('password').isLength({ min: 6 }).withMessage('密碼至少 6 碼'),
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    try {
      const { username, password } = req.body;
      const exists = await prisma.user.findUnique({ where: { username } });
      if (exists) return res.status(409).json({ error: '帳號已存在' });

      const passwordHash = await bcrypt.hash(password, 12);
      const user = await prisma.user.create({ data: { username, passwordHash } });
      const token = jwt.sign({ id: user.id, username }, process.env.JWT_SECRET, { expiresIn: '30d' });
      res.status(201).json({ token, user: { id: user.id, username } });
    } catch (e) { next(e); }
  }
);

// POST /api/auth/login
router.post('/login',
  body('username').notEmpty(),
  body('password').notEmpty(),
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    try {
      const { username, password } = req.body;
      const user = await prisma.user.findUnique({ where: { username } });
      if (!user) return res.status(401).json({ error: '帳號或密碼錯誤' });

      const ok = await bcrypt.compare(password, user.passwordHash);
      if (!ok) return res.status(401).json({ error: '帳號或密碼錯誤' });

      const token = jwt.sign({ id: user.id, username }, process.env.JWT_SECRET, { expiresIn: '30d' });
      res.json({ token, user: { id: user.id, username } });
    } catch (e) { next(e); }
  }
);

module.exports = router;
