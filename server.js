const express = require('express');
const cors = require('cors');
const { PrismaClient } = require('@prisma/client');
require('dotenv').config();

const app = express();
const prisma = new PrismaClient();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// --- PATIENTS ---
app.get('/api/patients', async (req, res) => {
  try {
    const patients = await prisma.patient.findMany({
      include: { visits: true }
    });
    res.json(patients);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/patients', async (req, res) => {
  try {
    const patient = await prisma.patient.create({
      data: req.body
    });
    res.json(patient);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/patients/:id', async (req, res) => {
  try {
    const patient = await prisma.patient.findUnique({
      where: { id: req.params.id },
      include: { visits: { orderBy: { date: 'desc' } } }
    });
    res.json(patient);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- VISITS ---
app.get('/api/visits', async (req, res) => {
  try {
    const visits = await prisma.visit.findMany({
      orderBy: { date: 'desc' }
    });
    res.json(visits);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/visits', async (req, res) => {
  try {
    const visit = await prisma.visit.create({
      data: req.body
    });
    // Update patient stats
    await prisma.patient.update({
      where: { id: req.body.patientId },
      data: {
        visitCount: { increment: 1 },
        lastVisit: new Date(),
        symptom: req.body.complaint
      }
    });
    res.json(visit);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- TRANSACTIONS ---
app.get('/api/transactions', async (req, res) => {
  try {
    const transactions = await prisma.transaction.findMany({
      orderBy: { date: 'desc' }
    });
    res.json(transactions);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/transactions', async (req, res) => {
  try {
    const transaction = await prisma.transaction.create({
      data: req.body
    });
    res.json(transaction);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- INVENTORY ---
app.get('/api/inventory', async (req, res) => {
  try {
    const inventory = await prisma.inventory.findMany();
    res.json(inventory);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/inventory', async (req, res) => {
  try {
    const item = await prisma.inventory.create({
      data: req.body
    });
    res.json(item);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- DASHBOARD STATS ---
app.get('/api/stats', async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [todayVisits, totalPatients] = await Promise.all([
      prisma.visit.findMany({
        where: { date: { gte: today } }
      }),
      prisma.patient.count()
    ]);

    res.json({
      todayTotal: todayVisits.length,
      todayNew: todayVisits.filter(v => v.type === 'New').length,
      todayFollowup: todayVisits.filter(v => v.type === 'Follow-up').length,
      todayOldNew: todayVisits.filter(v => v.type === 'Old+New Problem').length,
      totalPatients
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
