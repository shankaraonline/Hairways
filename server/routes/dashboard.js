import { Router } from 'express';
import { requireAdmin } from '../middleware/auth.js';
import { getStore } from '../config/store.js';
import { getServerToday } from '../utils/helpers.js';

const router = Router();

function addDays(dateStr, delta) {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

function listDates(from, to) {
  const out = [];
  let cur = from;
  let guard = 0;
  while (cur <= to && guard < 40) {
    out.push(cur);
    cur = addDays(cur, 1);
    guard += 1;
  }
  return out;
}

router.get('/', requireAdmin, (req, res) => {
  const today = getServerToday();
  const from = String(req.query.from || today);
  const to = String(req.query.to || today);

  const store = getStore();
  const employees = store.employees.filter((e) => e.active !== false);
  const entries = store.entries.filter((e) => e.date >= from && e.date <= to);

  // Previous day / period comparison
  const isSingleDay = from === to;
  const prevFrom = isSingleDay ? addDays(from, -1) : addDays(from, -7);
  const prevTo = isSingleDay ? addDays(to, -1) : addDays(to, -7);
  const prevEntries = store.entries.filter((e) => e.date >= prevFrom && e.date <= prevTo);

  const prevBill = prevEntries.reduce((s, e) => s + e.billAmount, 0);
  const prevCustomers = prevEntries.length;

  // Daily series for Bill Amount Graph (if single day, show last 7 days ending on `to`)
  const chartFrom = isSingleDay ? addDays(to, -6) : from;
  const chartDates = listDates(chartFrom, to);
  const dailyTotals = {};
  for (const d of chartDates) {
    dailyTotals[d] = { date: d, billAmount: 0, netRevenue: 0, customers: 0 };
  }

  for (const e of store.entries) {
    if (dailyTotals[e.date]) {
      dailyTotals[e.date].billAmount += e.billAmount;
      dailyTotals[e.date].netRevenue += e.billAmount - e.incentiveAmount;
      dailyTotals[e.date].customers += 1;
    }
  }
  const billSeries = chartDates.map((d) => dailyTotals[d]);

  // Employee & Service aggregations
  const empMap = {};
  for (const emp of employees) {
    empMap[String(emp._id)] = {
      employeeId: String(emp._id),
      name: emp.name,
      customers: 0,
      billAmount: 0,
      incentiveAmount: 0,
      netRevenue: 0,
    };
  }

  const serviceMap = {};
  let totalBill = 0;
  let totalIncentive = 0;

  for (const e of entries) {
    const empId = String(e.employee);
    const rev = e.billAmount - e.incentiveAmount;
    totalBill += e.billAmount;
    totalIncentive += e.incentiveAmount;

    if (!empMap[empId]) {
      empMap[empId] = {
        employeeId: empId,
        name: e.employeeName,
        customers: 0,
        billAmount: 0,
        incentiveAmount: 0,
        netRevenue: 0,
      };
    }
    empMap[empId].customers += 1;
    empMap[empId].billAmount += e.billAmount;
    empMap[empId].incentiveAmount += e.incentiveAmount;
    empMap[empId].netRevenue += rev;

    const svcName = e.service || 'Other';
    if (!serviceMap[svcName]) {
      serviceMap[svcName] = {
        service: svcName,
        customers: 0,
        billAmount: 0,
        incentiveAmount: 0,
        netRevenue: 0,
      };
    }
    serviceMap[svcName].customers += 1;
    serviceMap[svcName].billAmount += e.billAmount;
    serviceMap[svcName].incentiveAmount += e.incentiveAmount;
    serviceMap[svcName].netRevenue += rev;
  }

  const employeeStats = Object.values(empMap).sort((a, b) => b.billAmount - a.billAmount);
  const serviceStats = Object.values(serviceMap).sort(
    (a, b) => b.customers - a.customers || b.billAmount - a.billAmount
  );

  const topEmployees = employeeStats.filter((e) => e.customers > 0).slice(0, 3);
  const topService = serviceStats[0] || null;

  res.json({
    from,
    to,
    summary: {
      totalBill,
      totalCustomers: entries.length,
      totalIncentive,
      netRevenue: totalBill - totalIncentive,
      prevBill,
      prevCustomers,
      billDiff: totalBill - prevBill,
    },
    billSeries,
    topEmployees,
    topService,
    employeeStats,
    serviceStats,
  });
});

export default router;
