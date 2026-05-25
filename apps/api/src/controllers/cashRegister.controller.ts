import { Response } from 'express';
import { prisma } from '../utils/prisma';
import { AuthRequest } from '../types';

// GET /api/cash-register/current — Caja actual abierta
export async function getCurrentRegister(_req: AuthRequest, res: Response): Promise<void> {
  const register = await prisma.cashRegister.findFirst({
    where: { status: 'OPEN' },
    include: { openedBy: { select: { name: true } } },
    orderBy: { openedAt: 'desc' },
  });
  res.json(register);
}

// POST /api/cash-register/open — Apertura de caja
export async function openRegister(req: AuthRequest, res: Response): Promise<void> {
  const existing = await prisma.cashRegister.findFirst({ where: { status: 'OPEN' } });
  if (existing) {
    res.status(400).json({ error: 'Ya existe una caja abierta. Ciérrela primero.' });
    return;
  }

  const { openingAmount, notes } = req.body;
  const register = await prisma.cashRegister.create({
    data: {
      openedById: req.user!.userId,
      openingAmount,
      notes,
    },
    include: { openedBy: { select: { name: true } } },
  });
  res.status(201).json(register);
}

// POST /api/cash-register/:id/close — Cierre de caja
export async function closeRegister(req: AuthRequest, res: Response): Promise<void> {
  const register = await prisma.cashRegister.findUnique({ where: { id: req.params.id } });
  if (!register || register.status === 'CLOSED') {
    res.status(404).json({ error: 'Caja no encontrada o ya cerrada' });
    return;
  }

  // Calcular total esperado: apertura + ventas en efectivo del día
  const cashSales = await prisma.order.aggregate({
    where: {
      cashRegisterId: register.id,
      paymentMethod: 'CASH',
      paymentStatus: 'PAID',
    },
    _sum: { total: true },
  });

  const expectedAmount = Number(register.openingAmount) + Number(cashSales._sum.total ?? 0);
  const { closingAmount, notes } = req.body;
  const difference = Number(closingAmount) - expectedAmount;

  const closed = await prisma.cashRegister.update({
    where: { id: req.params.id },
    data: {
      closingAmount,
      expectedAmount,
      difference,
      notes,
      status: 'CLOSED',
      closedAt: new Date(),
    },
  });
  res.json(closed);
}

// GET /api/cash-register/:id/summary — Resumen de caja
export async function getRegisterSummary(req: AuthRequest, res: Response): Promise<void> {
  const register = await prisma.cashRegister.findUnique({
    where: { id: req.params.id },
    include: { openedBy: { select: { name: true } } },
  });
  if (!register) {
    res.status(404).json({ error: 'Caja no encontrada' });
    return;
  }

  const ordersByMethod = await prisma.order.groupBy({
    by: ['paymentMethod'],
    where: { cashRegisterId: register.id, paymentStatus: 'PAID' },
    _sum: { total: true },
    _count: true,
  });

  res.json({ register, ordersByMethod });
}
