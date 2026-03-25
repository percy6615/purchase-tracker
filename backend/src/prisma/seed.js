// src/prisma/seed.js — 示範資料種子
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 開始建立示範資料...');

  // 建立預設使用者
  const hash = await bcrypt.hash('password123', 12);
  const user = await prisma.user.upsert({
    where:  { username: 'demo' },
    update: {},
    create: { username: 'demo', passwordHash: hash },
  });

  // 建立商品
  const itemsData = [
    { name: '舒潔衛生紙 110抽', category: '日用品' },
    { name: '沙拉油 2L',        category: '食品' },
    { name: '白蘭洗碗精 800ml', category: '清潔用品' },
    { name: '礦泉水 24瓶',      category: '飲料' },
    { name: '牙膏 150g',        category: '個人保養' },
    { name: '統一泡麵 5入',     category: '食品' },
  ];

  const items = await Promise.all(
    itemsData.map(d => prisma.item.upsert({
      where:  { id: itemsData.indexOf(d) + 1 },
      update: {},
      create: d,
    }).catch(() => prisma.item.create({ data: d }))
    )
  );

  // 建立購買紀錄
  await prisma.purchase.createMany({
    data: [
      { itemId: items[0].id, userId: user.id, price: 89,  quantity: 2, store: '全聯',   purchaseDate: new Date('2025-02-10'), isDepleted: false },
      { itemId: items[1].id, userId: user.id, price: 149, quantity: 1, store: '家樂福', purchaseDate: new Date('2025-01-28'), isDepleted: false },
      { itemId: items[2].id, userId: user.id, price: 65,  quantity: 3, store: '全聯',   purchaseDate: new Date('2025-01-20'), isDepleted: true  },
      { itemId: items[3].id, userId: user.id, price: 210, quantity: 1, store: 'Costco', purchaseDate: new Date('2025-02-15'), isDepleted: false },
      { itemId: items[4].id, userId: user.id, price: 45,  quantity: 2, store: '全聯',   purchaseDate: new Date('2025-02-08'), isDepleted: false },
      { itemId: items[5].id, userId: user.id, price: 79,  quantity: 2, store: '711',    purchaseDate: new Date('2025-02-18'), isDepleted: false },
    ],
    skipDuplicates: true,
  });

  console.log('✅ 示範資料建立完成！');
  console.log('   帳號: demo  / 密碼: password123');
}

main().catch(e => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
