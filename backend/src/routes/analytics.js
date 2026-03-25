// src/routes/analytics.js
const router = require('express').Router();
const { PrismaClient } = require('@prisma/client');
const auth = require('../middleware/auth');

const prisma = new PrismaClient();

// GET /api/analytics/summary — 儀表板總覽
router.get('/summary', auth, async (req, res, next) => {
  try {
    const userId = req.user.id;

    // 總支出
    const spendAgg = await prisma.purchase.aggregate({
      where: { userId },
      _sum: { price: true },
    });

    // 目前庫存（未用完的不重複物品）
    const activeItems = await prisma.purchase.groupBy({
      by: ['itemId'],
      where: { userId, isDepleted: false },
    });

    // 本月支出
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthSpend = await prisma.purchase.aggregate({
      where: { userId, purchaseDate: { gte: monthStart } },
      _sum: { price: true },
    });

    // 各分類支出（JOIN items 取 category）
    const allPurchases = await prisma.purchase.findMany({
      where: { userId },
      include: { item: { select: { category: true } } },
    });
    const categoryMap = {};
    allPurchases.forEach(p => {
      const cat = p.item.category;
      categoryMap[cat] = (categoryMap[cat] || 0) + p.price * p.quantity;
    });

    // 最常購買地點 Top 3
    const storeGroups = await prisma.purchase.groupBy({
      by: ['store'],
      where: { userId },
      _count: { store: true },
      orderBy: { _count: { store: 'desc' } },
      take: 3,
    });

    // 近 5 筆購買
    const recentPurchases = await prisma.purchase.findMany({
      where: { userId },
      orderBy: { purchaseDate: 'desc' },
      take: 5,
      include: { item: { select: { name: true, category: true } } },
    });

    res.json({
      totalSpend:      spendAgg._sum.price || 0,
      monthSpend:      monthSpend._sum.price || 0,
      activeItemCount: activeItems.length,
      categorySpend:   categoryMap,
      topStores:       storeGroups.map(s => ({ store: s.store, count: s._count.store })),
      recentPurchases,
    });
  } catch (e) { next(e); }
});

// GET /api/analytics/inventory — 庫存狀態清單
router.get('/inventory', auth, async (req, res, next) => {
  try {
    const userId = req.user.id;
    const active = await prisma.purchase.findMany({
      where: { userId, isDepleted: false },
      include: { item: true },
      orderBy: { purchaseDate: 'desc' },
    });

    // 按物品分組
    const grouped = {};
    active.forEach(p => {
      if (!grouped[p.itemId]) {
        grouped[p.itemId] = { item: p.item, purchases: [], totalQuantity: 0 };
      }
      grouped[p.itemId].purchases.push(p);
      grouped[p.itemId].totalQuantity += p.quantity;
    });

    res.json(Object.values(grouped));
  } catch (e) { next(e); }
});

module.exports = router;
