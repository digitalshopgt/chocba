import { Response } from 'express';
import { prisma } from '../utils/prisma';
import { AuthRequest } from '../types';

// GET /api/commissions — Reporte de comisiones por período
export async function getCommissionsReport(req: AuthRequest, res: Response): Promise<void> {
  const { from, to, employeeId } = req.query as Record<string, string>;

  const dateFrom = from ? new Date(from) : (() => {
    const d = new Date(); d.setDate(1); return d;
  })();
  const dateTo = to ? new Date(to) : new Date();

  const where: any = {
    createdAt: { gte: dateFrom, lte: dateTo },
  };
  if (employeeId) where.employeeId = employeeId;

  // Comisiones agrupadas por empleado
  const commissions = await prisma.commission.groupBy({
    by: ['employeeId', 'isPaid'],
    where,
    _sum: { amount: true },
    _count: true,
  });

  // Detalle por empleado
  const employeeIds = [...new Set(commissions.map((c) => c.employeeId))];
  const employees = await prisma.user.findMany({
    where: { id: { in: employeeIds } },
    select: { id: true, name: true, email: true, phone: true },
  });
  const empMap = Object.fromEntries(employees.map((e) => [e.id, e]));

  // Contar vehículos lavados por empleado en el período
  const vehicleCount = await prisma.orderEmployee.groupBy({
    by: ['employeeId'],
    where: {
      order: { createdAt: { gte: dateFrom, lte: dateTo }, paymentStatus: 'PAID' },
      ...(employeeId ? { employeeId } : {}),
    },
    _count: { orderId: true },
  });
  const vehicleMap = Object.fromEntries(vehicleCount.map((v) => [v.employeeId, v._count.orderId]));

  const report = employeeIds.map((empId) => {
    const empCommissions = commissions.filter((c) => c.employeeId === empId);
    const pendingAmount = empCommissions.find((c) => !c.isPaid)?._sum.amount ?? 0;
    const paidAmount = empCommissions.find((c) => c.isPaid)?._sum.amount ?? 0;
    return {
      employee: empMap[empId],
      vehiclesWashed: vehicleMap[empId] ?? 0,
      pendingCommission: pendingAmount,
      paidCommission: paidAmount,
      totalCommission: Number(pendingAmount) + Number(paidAmount),
    };
  });

  res.json({ period: { from: dateFrom, to: dateTo }, report });
}

// PATCH /api/commissions/mark-paid — Marcar comisiones como pagadas
export async function markCommissionsPaid(req: AuthRequest, res: Response): Promise<void> {
  const { employeeId, from, to } = req.body;

  await prisma.commission.updateMany({
    where: {
      employeeId,
      isPaid: false,
      createdAt: {
        gte: new Date(from),
        lte: new Date(to),
      },
    },
    data: { isPaid: true, paidAt: new Date() },
  });

  res.json({ message: 'Comisiones marcadas como pagadas' });
}

// GET/POST /api/commissions/config — Configuración de comisiones
export async function getCommissionConfig(_req: AuthRequest, res: Response): Promise<void> {
  const configs = await prisma.commissionConfig.findMany({
    where: { isActive: true },
    orderBy: { createdAt: 'desc' },
  });
  res.json(configs);
}

export async function upsertCommissionConfig(req: AuthRequest, res: Response): Promise<void> {
  const { employeeId, type, fixedAmount, percentage, vehicleType } = req.body;

  // Desactivar config previa para este empleado
  await prisma.commissionConfig.updateMany({
    where: { employeeId: employeeId ?? null, isActive: true },
    data: { isActive: false },
  });

  const config = await prisma.commissionConfig.create({
    data: { employeeId, type, fixedAmount, percentage, vehicleType },
  });
  res.status(201).json(config);
}
