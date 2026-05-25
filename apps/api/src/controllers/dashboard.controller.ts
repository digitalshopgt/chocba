import { Response } from 'express';
import { Prisma } from '@prisma/client';
import { prisma } from '../utils/prisma';
import { AuthRequest } from '../types';

function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function endOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
}

// GET /api/dashboard/summary — Resumen para el dashboard
export async function getDashboardSummary(req: AuthRequest, res: Response): Promise<void> {
  const today = new Date();
  const todayStart = startOfDay(today);
  const todayEnd = endOfDay(today);

  // Semana actual (lunes a hoy)
  const weekStart = new Date(today);
  weekStart.setDate(today.getDate() - today.getDay() + 1);
  startOfDay(weekStart);

  // Mes actual
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);

  const paidFilter: Prisma.OrderWhereInput = { paymentStatus: 'PAID' };

  const [
    todaySales,
    weekSales,
    monthSales,
    todayCount,
    queueCount,
    washingCount,
    readyCount,
    topServices,
    recentOrders,
  ] = await Promise.all([
    // Ingresos del día
    prisma.order.aggregate({
      where: { ...paidFilter, createdAt: { gte: todayStart, lte: todayEnd } },
      _sum: { total: true },
      _count: true,
    }),
    // Ingresos de la semana
    prisma.order.aggregate({
      where: { ...paidFilter, createdAt: { gte: weekStart } },
      _sum: { total: true },
      _count: true,
    }),
    // Ingresos del mes
    prisma.order.aggregate({
      where: { ...paidFilter, createdAt: { gte: monthStart } },
      _sum: { total: true },
      _count: true,
    }),
    // Vehículos atendidos hoy
    prisma.order.count({
      where: { createdAt: { gte: todayStart, lte: todayEnd } },
    }),
    // Estado actual
    prisma.order.count({ where: { status: 'IN_QUEUE' } }),
    prisma.order.count({ where: { status: 'WASHING' } }),
    prisma.order.count({ where: { status: 'READY' } }),
    // Top servicios del mes
    prisma.orderItem.groupBy({
      by: ['serviceId'],
      where: { order: { createdAt: { gte: monthStart }, paymentStatus: 'PAID' } },
      _count: { serviceId: true },
      _sum: { total: true },
      orderBy: { _count: { serviceId: 'desc' } },
      take: 5,
    }),
    // Últimas órdenes
    prisma.order.findMany({
      take: 10,
      orderBy: { createdAt: 'desc' },
      include: {
        vehicle: { select: { plate: true, type: true, brand: true, color: true } },
        items: { include: { service: { select: { name: true } } } },
        employees: { include: { employee: { select: { name: true } } } },
      },
    }),
  ]);

  // Resolver nombres de servicios en top servicios
  const serviceIds = topServices.map((s) => s.serviceId);
  const serviceNames = await prisma.service.findMany({
    where: { id: { in: serviceIds } },
    select: { id: true, name: true },
  });
  const nameMap = Object.fromEntries(serviceNames.map((s) => [s.id, s.name]));

  res.json({
    sales: {
      today: { total: todaySales._sum.total ?? 0, count: todaySales._count },
      week: { total: weekSales._sum.total ?? 0, count: weekSales._count },
      month: { total: monthSales._sum.total ?? 0, count: monthSales._count },
    },
    live: {
      inQueue: queueCount,
      washing: washingCount,
      ready: readyCount,
      totalToday: todayCount,
    },
    topServices: topServices.map((s) => ({
      serviceName: nameMap[s.serviceId] ?? s.serviceId,
      count: s._count.serviceId,
      revenue: s._sum.total ?? 0,
    })),
    recentOrders,
  });
}

// GET /api/dashboard/sales — Ventas por período con desglose diario
export async function getSalesReport(req: AuthRequest, res: Response): Promise<void> {
  const { from, to } = req.query as { from?: string; to?: string };

  const dateFrom = from ? new Date(from) : (() => {
    const d = new Date(); d.setDate(1); return d;
  })();
  const dateTo = to ? new Date(to) : new Date();

  const orders = await prisma.order.findMany({
    where: {
      paymentStatus: 'PAID',
      createdAt: { gte: startOfDay(dateFrom), lte: endOfDay(dateTo) },
    },
    select: {
      createdAt: true,
      subtotal: true,
      taxAmount: true,
      total: true,
      paymentMethod: true,
    },
    orderBy: { createdAt: 'asc' },
  });

  // Agrupar por día
  const byDay: Record<string, { subtotal: number; tax: number; total: number; count: number }> = {};
  const byPaymentMethod: Record<string, number> = {};

  for (const o of orders) {
    const day = o.createdAt.toISOString().split('T')[0];
    if (!byDay[day]) byDay[day] = { subtotal: 0, tax: 0, total: 0, count: 0 };
    byDay[day].subtotal += Number(o.subtotal);
    byDay[day].tax += Number(o.taxAmount);
    byDay[day].total += Number(o.total);
    byDay[day].count++;

    const method = o.paymentMethod ?? 'UNKNOWN';
    byPaymentMethod[method] = (byPaymentMethod[method] ?? 0) + Number(o.total);
  }

  res.json({
    period: { from: dateFrom, to: dateTo },
    dailyBreakdown: Object.entries(byDay).map(([date, data]) => ({ date, ...data })),
    byPaymentMethod,
    totals: {
      subtotal: orders.reduce((s, o) => s + Number(o.subtotal), 0),
      tax: orders.reduce((s, o) => s + Number(o.taxAmount), 0),
      total: orders.reduce((s, o) => s + Number(o.total), 0),
      count: orders.length,
    },
  });
}
