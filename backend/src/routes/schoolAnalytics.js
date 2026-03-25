// src/routes/schoolAnalytics.js — 聯絡簿統計分析
const router = require('express').Router();
const { PrismaClient } = require('@prisma/client');
const auth = require('../middleware/auth');
const prisma = new PrismaClient();

// GET /api/school-analytics/summary?studentId=&days=30
router.get('/summary', auth, async (req, res, next) => {
  try {
    const { studentId, days = 30 } = req.query;
    const since = new Date(Date.now() - +days * 86400000);

    const student = await prisma.student.findFirst({
      where: { id: +studentId, userId: req.user.id }
    });
    if (!student) return res.status(403).json({ error: '無權限' });

    const logs = await prisma.dailyLog.findMany({
      where: { studentId: +studentId, date: { gte: since } },
      include: { tasks: true },
      orderBy: { date: 'asc' }
    });

    // 體溫趨勢
    const tempTrend = logs
      .filter(l => l.temperatures && Array.isArray(l.temperatures) && l.temperatures.length > 0)
      .map(l => ({
        date:  l.date.toISOString().slice(0, 10),
        temps: l.temperatures
      }));

    // 情緒統計
    const moodCount = {};
    logs.forEach(l => (l.moods || []).forEach(m => { moodCount[m] = (moodCount[m] || 0) + 1; }));

    // 症狀統計
    const symptomCount = {};
    logs.forEach(l => (l.symptoms || []).forEach(s => { symptomCount[s] = (symptomCount[s] || 0) + 1; }));

    // 活動統計
    const activityCount = {};
    logs.forEach(l => (l.activities || []).forEach(a => { activityCount[a] = (activityCount[a] || 0) + 1; }));

    // 待辦完成率
    const allTasks  = logs.flatMap(l => l.tasks);
    const doneCount = allTasks.filter(t => t.isCompleted).length;

    // 最近睡眠品質
    const sleepQuality = logs
      .filter(l => l.sleepSessions && Array.isArray(l.sleepSessions) && l.sleepSessions.length > 0)
      .slice(-7)
      .map(l => ({
        date:    l.date.toISOString().slice(0, 10),
        quality: l.sleepSessions[0]?.quality || '未填'
      }));

    res.json({
      totalLogs: logs.length,
      tempTrend,
      moodCount,
      symptomCount,
      activityCount,
      taskCompletion: { total: allTasks.length, done: doneCount },
      sleepQuality,
      recentLogs: logs.slice(-5).reverse().map(l => ({
        id:          l.id,
        date:        l.date.toISOString().slice(0, 10),
        moods:       l.moods,
        symptoms:    l.symptoms,
        teacherNote: l.teacherNote,
        taskCount:   l.tasks.length
      }))
    });
  } catch (e) { next(e); }
});

module.exports = router;
