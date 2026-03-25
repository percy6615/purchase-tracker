// src/routes/purchases.js
const router = require('express').Router();
const { body, validationResult } = require('express-validator');
const { PrismaClient } = require('@prisma/client');
const auth = require('../middleware/auth');

const prisma = new PrismaClient();

// POST /api/purchases — 新增購買紀錄（主要功能）
router.post('/', auth,
  body('itemId').optional().isInt(),
  body('itemName').optional().notEmpty().trim(),
  body('category').optional().trim(),
  body('price').isFloat({ min: 0 }),
  body('quantity').isInt({ min: 1 }),
  body('store').notEmpty().trim(),
  body('purchaseDate').isISO8601(),
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    try {
      let { itemId, itemName, category, price, quantity, store, purchaseDate, note } = req.body;
      const userId = req.user.id;

      // 如果沒有 itemId，自動建立或找到匹配的物品
      if (!itemId && itemName) {
        let item = await prisma.item.findFirst({
          where: { name: { equals: itemName, mode: 'insensitive' } },
        });
        if (!item) {
          item = await prisma.item.create({
            data: { name: itemName, category: category || '其他' },
          });
        }
        itemId = item.id;
      }

      const purchase = await prisma.purchase.create({
        data: {
          itemId,
          userId,
          price: +price,
          quantity: +quantity,
          store,
          purchaseDate: new Date(purchaseDate),
          note,
        },
        include: { item: true },
      });

      res.status(201).json(purchase);
    } catch (e) { next(e); }
  }
);

// GET /api/purchases — 取得購買紀錄（支援篩選）
router.get('/', auth, async (req, res, next) => {
  try {
    const { page = 1, limit = 20, store, isDepleted, from, to } = req.query;
    const where = { userId: req.user.id };
    if (store) where.store = store;
    if (isDepleted !== undefined) where.isDepleted = isDepleted === 'true';
    if (from || to) {
      where.purchaseDate = {};
      if (from) where.purchaseDate.gte = new Date(from);
      if (to)   where.purchaseDate.lte = new Date(to);
    }

    const [purchases, total] = await Promise.all([
      prisma.purchase.findMany({
        where,
        skip: (+page - 1) * +limit,
        take: +limit,
        orderBy: { purchaseDate: 'desc' },
        include: { item: { select: { name: true, category: true } } },
      }),
      prisma.purchase.count({ where }),
    ]);

    res.json({ purchases, total, page: +page, totalPages: Math.ceil(total / limit) });
  } catch (e) { next(e); }
});

// PATCH /api/purchases/:id/deplete — 標記已用完 ⭐ 核心功能
router.patch('/:id/deplete', auth, async (req, res, next) => {
  try {
    const purchase = await prisma.purchase.findUnique({ where: { id: +req.params.id } });
    if (!purchase) return res.status(404).json({ error: '找不到此紀錄' });
    if (purchase.userId !== req.user.id) return res.status(403).json({ error: '無權限' });

    const updated = await prisma.purchase.update({
      where: { id: +req.params.id },
      data: { isDepleted: true },
      include: { item: true },
    });
    res.json(updated);
  } catch (e) { next(e); }
});

// PATCH /api/purchases/item/:itemId/deplete-all — 標記該物品所有未用完紀錄
router.patch('/item/:itemId/deplete-all', auth, async (req, res, next) => {
  try {
    const result = await prisma.purchase.updateMany({
      where: { itemId: +req.params.itemId, userId: req.user.id, isDepleted: false },
      data: { isDepleted: true },
    });
    res.json({ updated: result.count, message: `已標記 ${result.count} 筆為已用完` });
  } catch (e) { next(e); }
});

// DELETE /api/purchases/:id — 刪除購買紀錄
router.delete('/:id', auth, async (req, res, next) => {
  try {
    const purchase = await prisma.purchase.findUnique({ where: { id: +req.params.id } });
    if (!purchase) return res.status(404).json({ error: '找不到此紀錄' });
    if (purchase.userId !== req.user.id) return res.status(403).json({ error: '無權限' });
    await prisma.purchase.delete({ where: { id: +req.params.id } });
    res.status(204).end();
  } catch (e) { next(e); }
});

module.exports = router;
