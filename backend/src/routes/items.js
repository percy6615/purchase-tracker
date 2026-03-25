// src/routes/items.js
const router = require('express').Router();
const { body, query, validationResult } = require('express-validator');
const { PrismaClient } = require('@prisma/client');
const auth = require('../middleware/auth');

const prisma = new PrismaClient();

// GET /api/items/search?q=關鍵字
router.get('/search',
  query('q').notEmpty().withMessage('請輸入搜尋關鍵字'),
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    try {
      const q = req.query.q.trim();
      const items = await prisma.item.findMany({
        where: {
          OR: [
            { name: { contains: q, mode: 'insensitive' } },
            { category: { contains: q, mode: 'insensitive' } },
            { barcode: { equals: q } },
          ],
        },
        include: {
          purchases: {
            where: { isDepleted: false },
            orderBy: { purchaseDate: 'desc' },
          },
        },
        take: 10,
      });
      const result = items.map(item => ({
        ...item,
        activeStockCount:   item.purchases.reduce((sum, p) => sum + p.quantity, 0),
        latestPurchase:     item.purchases[0] || null,
        totalPurchaseCount: item.purchases.length,
      }));
      res.json(result);
    } catch (e) { next(e); }
  }
);

// GET /api/items/barcode/:barcode — 條碼精確查詢（掃描用）
router.get('/barcode/:barcode', async (req, res, next) => {
  try {
    const barcode = req.params.barcode.trim();
    const item = await prisma.item.findFirst({
      where: { barcode },
      include: {
        purchases: {
          where: { isDepleted: false },
          orderBy: { purchaseDate: 'desc' },
        },
      },
    });
    if (!item) {
      // 回傳 404 讓前端知道需要手動輸入
      return res.status(404).json({ found: false, barcode, message: '此條碼尚無紀錄' });
    }
    res.json({
      found: true,
      item: {
        ...item,
        activeStockCount: item.purchases.reduce((sum, p) => sum + p.quantity, 0),
        latestPurchase:   item.purchases[0] || null,
      },
    });
  } catch (e) { next(e); }
});

// GET /api/items
router.get('/', auth, async (req, res, next) => {
  try {
    const { page = 1, limit = 20, category } = req.query;
    const where = category ? { category } : {};
    const [items, total] = await Promise.all([
      prisma.item.findMany({
        where,
        skip: (+page - 1) * +limit,
        take: +limit,
        orderBy: { name: 'asc' },
        include: { _count: { select: { purchases: true } } },
      }),
      prisma.item.count({ where }),
    ]);
    res.json({ items, total, page: +page, totalPages: Math.ceil(total / limit) });
  } catch (e) { next(e); }
});

// GET /api/items/:id
router.get('/:id', async (req, res, next) => {
  try {
    const item = await prisma.item.findUnique({
      where: { id: +req.params.id },
      include: { purchases: { orderBy: { purchaseDate: 'desc' }, take: 20 } },
    });
    if (!item) return res.status(404).json({ error: '找不到此商品' });
    res.json(item);
  } catch (e) { next(e); }
});

// POST /api/items
router.post('/', auth,
  body('name').notEmpty().trim(),
  body('category').notEmpty().trim(),
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    try {
      const { name, category, barcode } = req.body;
      const item = await prisma.item.create({ data: { name, category, barcode } });
      res.status(201).json(item);
    } catch (e) { next(e); }
  }
);

// PUT /api/items/:id
router.put('/:id', auth, async (req, res, next) => {
  try {
    const { name, category, barcode } = req.body;
    const item = await prisma.item.update({
      where: { id: +req.params.id },
      data: { name, category, barcode },
    });
    res.json(item);
  } catch (e) { next(e); }
});

// DELETE /api/items/:id
router.delete('/:id', auth, async (req, res, next) => {
  try {
    const item = await prisma.item.findUnique({ where: { id: +req.params.id } });
    if (!item) return res.status(404).json({ error: '找不到此商品' });
    await prisma.purchase.deleteMany({ where: { itemId: +req.params.id } });
    await prisma.item.delete({ where: { id: +req.params.id } });
    res.status(204).end();
  } catch (e) { next(e); }
});
// GET /api/items/barcode/:code — 條碼查詢（掃描後呼叫）
router.get('/barcode/:code', async (req, res, next) => {
  try {
    const barcode = req.params.code.trim();
    const item = await prisma.item.findFirst({
      where: { barcode: { equals: barcode } },
      include: {
        purchases: {
          where:   { isDepleted: false },
          orderBy: { purchaseDate: 'desc' },
        },
      },
    });

    if (!item) {
      return res.status(404).json({
        found:   false,
        barcode,
        message: '資料庫中沒有此條碼，請手動輸入商品資訊',
      });
    }

    res.json({
      found:            true,
      item,
      activeStockCount: item.purchases.reduce((s, p) => s + p.quantity, 0),
      latestPurchase:   item.purchases[0] || null,
    });
  } catch (e) { next(e); }
});

module.exports = router;