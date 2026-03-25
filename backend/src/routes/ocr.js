// src/routes/ocr.js — 使用 Claude Vision 辨識手寫聯絡簿
const router    = require('express').Router();
const Anthropic = require('@anthropic-ai/sdk');
const auth      = require('../middleware/auth');

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const SYSTEM_PROMPT = `你是一個專門辨識台灣幼兒園「家庭聯絡簿」的 AI 助手。
請從圖片中擷取所有手寫內容，並以嚴格的 JSON 格式回傳，不要有任何多餘文字。

JSON 格式如下（若欄位為空則填 null）：
{
  "date": "YYYY-MM-DD",
  "dropOffTime": "HH:MM",
  "pickUpTime": "HH:MM",
  "milkFeedings": [{"time": "HH:MM", "amount": 數字cc}],
  "snacks": [{"time": "HH:MM", "item": "品項名稱"}],
  "sleepSessions": [{"start": "HH:MM", "end": "HH:MM", "quality": "安穩/普通/不安穩"}],
  "activities": ["玩具/教具", "圖卡/認字", "體能", "音樂/兒歌", "生活常規", "其他"],
  "bowelMovements": [{"time": "HH:MM", "type": "正常/偏硬/稀"}],
  "moods": ["愉悅", "穩定", "生氣", "哭鬧"],
  "symptoms": ["打噴嚏", "咳嗽", "發燒", "腹瀉", "尿布疹", "紅斑", "嘔吐", "流鼻涕", "鼻塞"],
  "temperatures": [{"time": "HH:MM", "value": 數字}],
  "teacherNote": "老師手寫的評語內容",
  "parentReply": "家長手寫的回覆內容",
  "tasks": [
    {"content": "待辦事項內容", "category": "作業/帶回物品/簽名/一般"}
  ],
  "supplies": {"diapers": 數字或null, "wipes": 數字或null, "formula": 數字或null},
  "ocrRawText": "圖片中所有辨識到的原始文字"
}

重要規則：
1. activities、moods、symptoms 只填圖片中有打勾或圈選的項目
2. 日期民國年需轉換為西元年（民國114年 = 西元2025年）
3. 時間格式統一為 HH:MM
4. 數字欄位回傳數字型別，不要字串
5. 若整張圖片品質太差無法辨識，teacherNote 填入「影像品質不佳，請手動輸入」`;

// POST /api/ocr/analyze — 分析聯絡簿圖片
router.post('/analyze', auth, async (req, res, next) => {
  try {
    const { imageBase64, mediaType = 'image/jpeg' } = req.body;
    if (!imageBase64) return res.status(400).json({ error: '請提供圖片資料' });
    if (!process.env.ANTHROPIC_API_KEY)
      return res.status(503).json({ error: '尚未設定 ANTHROPIC_API_KEY，請聯繫管理員' });

    // 移除 data:image/xxx;base64, 前綴（若有）
    const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, '');

    const message = await client.messages.create({
      model:      'claude-sonnet-4-5',
      max_tokens: 2048,
      system:     SYSTEM_PROMPT,
      messages: [{
        role:    'user',
        content: [
          {
            type:   'image',
            source: { type: 'base64', media_type: mediaType, data: base64Data }
          },
          {
            type: 'text',
            text: '請辨識這張家庭聯絡簿，以 JSON 格式回傳所有欄位內容。只回傳 JSON，不要有其他說明文字。'
          }
        ]
      }]
    });

    const rawText = message.content[0]?.text || '';

    // 解析 JSON（去除可能的 markdown code block）
    let parsed;
    try {
      const cleaned = rawText.replace(/```json\n?|\n?```/g, '').trim();
      parsed = JSON.parse(cleaned);
    } catch {
      // JSON 解析失敗時仍回傳原始文字，讓前端顯示
      return res.json({
        success:    false,
        rawText,
        error:      '自動解析失敗，請手動填寫',
        structured: null
      });
    }

    res.json({ success: true, structured: parsed, rawText });
  } catch (e) { next(e); }
});

module.exports = router;
