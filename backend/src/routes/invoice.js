// src/routes/invoice.js — 財政部電子發票 API 代理
const router  = require('express').Router();
const crypto  = require('crypto');
const axios   = require('axios');
const qs      = require('qs');
const { PrismaClient } = require('@prisma/client');
const auth    = require('../middleware/auth');

const prisma  = new PrismaClient();

const INVOICE_API = 'https://api.einvoice.nat.gov.tw/PB2CAPIVAN/invServ/InvServ';
const APP_ID  = process.env.INVOICE_APP_ID  || '';
const API_KEY = process.env.INVOICE_API_KEY || '';

// ── HMAC-SHA1 簽章（財政部規格）──────────────────────────────────────
function makeSignature(str) {
  return crypto.createHmac('sha1', API_KEY)
    .update(str)
    .digest('base64');
}

function nowTimeStamp() {
  return Math.floor(Date.now() / 1000).toString();
}

// ── GET /api/invoice/check — 驗證載具是否有效 ────────────────────────
router.post('/check', auth, async (req, res, next) => {
  try {
    const { cardNo, cardEncrypt } = req.body;
    if (!cardNo || !cardEncrypt)
      return res.status(400).json({ error: '請提供載具條碼與驗證碼' });
    if (!APP_ID || !API_KEY)
      return res.status(503).json({ error: '伺服器尚未設定電子發票 API 金鑰，請聯繫管理員' });

    const timeStamp = nowTimeStamp();
    const uuid      = crypto.randomUUID().replace(/-/g, '').slice(0, 20);
    const signature = makeSignature(`${APP_ID}${cardNo}${cardEncrypt}${timeStamp}`);

    const params = qs.stringify({
      version:     0.5,
      action:      'carrierVerify',
      serial:      uuid,
      cardType:    '3J0002',
      cardNo,
      cardEncrypt,
      timeStamp,
      appID:       APP_ID,
      uuid,
      signature,
    });

    const { data } = await axios.post(INVOICE_API, params, {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      timeout: 10000,
    });

    if (data.code !== 200) return res.status(400).json({ error: data.msg || '驗證失敗' });
    res.json({ valid: true });
  } catch (e) { next(e); }
});

// ── POST /api/invoice/list — 查詢載具發票清單 ────────────────────────
router.post('/list', auth, async (req, res, next) => {
  try {
    const { cardNo, cardEncrypt, startDate, endDate } = req.body;
    if (!cardNo || !cardEncrypt)
      return res.status(400).json({ error: '請提供載具條碼與驗證碼' });
    if (!APP_ID || !API_KEY)
      return res.status(503).json({ error: '伺服器尚未設定電子發票 API 金鑰，請聯繫管理員' });

    const timeStamp = nowTimeStamp();
    const uuid      = crypto.randomUUID().replace(/-/g, '').slice(0, 20);
    const signature = makeSignature(`${APP_ID}${cardNo}${cardEncrypt}${timeStamp}`);

    const params = qs.stringify({
      version:       0.5,
      action:        'carrierInvChk',
      serial:        uuid,
      cardType:      '3J0002',
      cardNo,
      cardEncrypt,
      startDate:     startDate || getPastDate(30),
      endDate:       endDate   || getToday(),
      onlyWinningInv: 'N',
      numPerPage:    30,
      pageNo:        1,
      timeStamp,
      appID:         APP_ID,
      uuid,
      signature,
    });

    const { data } = await axios.post(INVOICE_API, params, {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      timeout: 10000,
    });

    if (data.code !== 200) return res.status(400).json({ error: data.msg || '查詢失敗' });
    res.json({ invoices: data.details || [] });
  } catch (e) { next(e); }
});

// ── POST /api/invoice/detail — 查詢單張發票明細 ──────────────────────
router.post('/detail', auth, async (req, res, next) => {
  try {
    const { cardNo, cardEncrypt, invNum, invDate } = req.body;
    if (!APP_ID || !API_KEY)
      return res.status(503).json({ error: '伺服器尚未設定電子發票 API 金鑰，請聯繫管理員' });

    const timeStamp = nowTimeStamp();
    const uuid      = crypto.randomUUID().replace(/-/g, '').slice(0, 20);
    const signature = makeSignature(`${APP_ID}${cardNo}${cardEncrypt}${timeStamp}`);

    const params = qs.stringify({
      version:     0.5,
      action:      'carrierInvDetail',
      serial:      uuid,
      cardType:    '3J0002',
      cardNo,
      cardEncrypt,
      invNum,
      invDate,
      timeStamp,
      appID:       APP_ID,
      uuid,
      signature,
    });

    const { data } = await axios.post(INVOICE_API, params, {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      timeout: 10000,
    });

    if (data.code !== 200) return res.status(400).json({ error: data.msg || '查詢明細失敗' });
    res.json({ details: data.details || [] });
  } catch (e) { next(e); }
});

// ── POST /api/invoice/import — 批次匯入發票明細為購買紀錄 ─────────────
router.post('/import', auth, async (req, res, next) => {
  try {
    const { items: invoiceItems, store, purchaseDate } = req.body;
    if (!Array.isArray(invoiceItems) || invoiceItems.length === 0)
      return res.status(400).json({ error: '沒有可匯入的品項' });

    const userId  = req.user.id;
    const results = [];

    for (const invItem of invoiceItems) {
      const { name, unitPrice, quantity, category = '其他' } = invItem;
      if (!name || !unitPrice) continue;

      // 找或建商品
      let item = await prisma.item.findFirst({
        where: { name: { equals: name.trim(), mode: 'insensitive' } },
      });
      if (!item) {
        item = await prisma.item.create({ data: { name: name.trim(), category } });
      }

      // 建購買紀錄
      const purchase = await prisma.purchase.create({
        data: {
          itemId:       item.id,
          userId,
          price:        parseFloat(unitPrice) || 0,
          quantity:     parseInt(quantity)    || 1,
          store:        store || '電子發票',
          purchaseDate: new Date(purchaseDate || Date.now()),
          note:         '由電子發票載具自動匯入',
        },
        include: { item: true },
      });
      results.push(purchase);
    }

    res.status(201).json({ imported: results.length, purchases: results });
  } catch (e) { next(e); }
});

// ── 工具函式 ─────────────────────────────────────────────────────────
function getToday() {
  const d = new Date();
  return `${d.getFullYear()}/${String(d.getMonth()+1).padStart(2,'0')}/${String(d.getDate()).padStart(2,'0')}`;
}
function getPastDate(days) {
  const d = new Date(Date.now() - days * 86400000);
  return `${d.getFullYear()}/${String(d.getMonth()+1).padStart(2,'0')}/${String(d.getDate()).padStart(2,'0')}`;
}

module.exports = router;
