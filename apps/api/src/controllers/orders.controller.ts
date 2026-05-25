import { Response } from 'express';
import { OrderStatus, PaymentMethod, Prisma } from '@prisma/client';
import { prisma } from '../utils/prisma';
import { generateOrderNumber } from '../utils/orderNumber';
import { AuthRequest } from '../types';

const IVA = parseFloat(process.env.IVA_RATE || '0.12');

// POST /api/orders — Recepción de vehículo
export async function createOrder(req: AuthRequest, res: Response): Promise<void> {
  const { vehicle, serviceIds, employeeIds, notes } = req.body;

  // Upsert vehicle by plate
  const dbVehicle = await prisma.vehicle.upsert({
    where: { id: vehicle.plate },
    update: {
      type: vehicle.type,
      brand: vehicle.brand,
      color: vehicle.color,
      ownerName: vehicle.ownerName,
      ownerPhone: vehicle.ownerPhone,
    },
    create: {
      id: vehicle.plate,
      plate: vehicle.plate,
      type: vehicle.type,
      brand: vehicle.brand,
      color: vehicle.color,
      ownerName: vehicle.ownerName,
      ownerPhone: vehicle.ownerPhone,
    },
  });

  // Obtener precios de servicios
  const prices = await prisma.servicePrice.findMany({
    where: {
      serviceId: { in: serviceIds },
      vehicleType: dbVehicle.type,
      isActive: true,
    },
    include: { service: true },
  });

  if (prices.length !== serviceIds.length) {
    res.status(400).json({ error: 'Uno o más servicios no tienen precio para este tipo de vehículo' });
    return;
  }

  let subtotal = new Prisma.Decimal(0);
  let taxAmount = new Prisma.Decimal(0);
  let total = new Prisma.Decimal(0);

  const items = prices.map((p) => {
    const tax = p.priceWithTax.sub(p.priceNoTax);
    subtotal = subtotal.add(p.priceNoTax);
    taxAmount = taxAmount.add(tax);
    total = total.add(p.priceWithTax);
    return {
      serviceId: p.serviceId,
      quantity: 1,
      unitPrice: p.priceNoTax,
      taxAmount: tax,
      total: p.priceWithTax,
    };
  });

  const orderNumber = await generateOrderNumber();

  const order = await prisma.order.create({
    data: {
      orderNumber,
      vehicleId: dbVehicle.id,
      status: OrderStatus.IN_QUEUE,
      subtotal,
      taxAmount,
      total,
      notes,
      createdById: req.user!.userId,
      items: { create: items },
      employees: employeeIds?.length
        ? {
            create: employeeIds.map((empId: string) => ({
              employeeId: empId,
            })),
          }
        : undefined,
    },
    include: {
      vehicle: true,
      items: { include: { service: true } },
      employees: { include: { employee: { select: { id: true, name: true } } } },
    },
  });

  res.status(201).json(order);
}

// GET /api/orders — Listar órdenes (con filtros)
export async function listOrders(req: AuthRequest, res: Response): Promise<void> {
  const { status, date, page = '1', limit = '20' } = req.query as Record<string, string>;

  const skip = (parseInt(page) - 1) * parseInt(limit);

  const where: Prisma.OrderWhereInput = {};

  if (status) where.status = status as OrderStatus;

  if (date) {
    const start = new Date(date);
    const end = new Date(date);
    end.setDate(end.getDate() + 1);
    where.createdAt = { gte: start, lt: end };
  }

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      skip,
      take: parseInt(limit),
      orderBy: { createdAt: 'desc' },
      include: {
        vehicle: true,
        items: { include: { service: { select: { name: true } } } },
        employees: { include: { employee: { select: { id: true, name: true } } } },
        createdBy: { select: { id: true, name: true } },
      },
    }),
    prisma.order.count({ where }),
  ]);

  res.json({ data: orders, total, page: parseInt(page), limit: parseInt(limit) });
}

// GET /api/orders/:id
export async function getOrder(req: AuthRequest, res: Response): Promise<void> {
  const order = await prisma.order.findUnique({
    where: { id: req.params.id },
    include: {
      vehicle: true,
      items: { include: { service: true } },
      employees: { include: { employee: { select: { id: true, name: true, phone: true } } } },
      createdBy: { select: { id: true, name: true } },
    },
  });

  if (!order) {
    res.status(404).json({ error: 'Orden no encontrada' });
    return;
  }
  res.json(order);
}

// PATCH /api/orders/:id/status — Empleado cambia estado
export async function updateOrderStatus(req: AuthRequest, res: Response): Promise<void> {
  const { status } = req.body;
  const validTransitions: Record<string, OrderStatus[]> = {
    IN_QUEUE: ['WASHING', 'CANCELLED'],
    WASHING: ['READY', 'CANCELLED'],
    READY: ['DELIVERED'],
    DELIVERED: [],
    CANCELLED: [],
  };

  const order = await prisma.order.findUnique({ where: { id: req.params.id } });
  if (!order) {
    res.status(404).json({ error: 'Orden no encontrada' });
    return;
  }

  if (!validTransitions[order.status]?.includes(status)) {
    res.status(400).json({
      error: `Transición inválida: ${order.status} → ${status}`,
    });
    return;
  }

  const updateData: Partial<typeof order> = { status };
  if (status === 'WASHING') (updateData as any).startedAt = new Date();
  if (status === 'READY') (updateData as any).completedAt = new Date();
  if (status === 'DELIVERED') (updateData as any).deliveredAt = new Date();

  const updated = await prisma.order.update({
    where: { id: req.params.id },
    data: updateData,
    include: { vehicle: true, items: { include: { service: true } } },
  });

  res.json(updated);
}

// POST /api/orders/:id/pay — Registrar pago
export async function payOrder(req: AuthRequest, res: Response): Promise<void> {
  const { paymentMethod, amountPaid, bankReference, cardLastFour, cashRegisterId } = req.body;

  const order = await prisma.order.findUnique({ where: { id: req.params.id } });
  if (!order) {
    res.status(404).json({ error: 'Orden no encontrada' });
    return;
  }

  const paid = new Prisma.Decimal(amountPaid);
  const change = paid.greaterThanOrEqualTo(order.total)
    ? paid.sub(order.total)
    : new Prisma.Decimal(0);

  const updated = await prisma.order.update({
    where: { id: req.params.id },
    data: {
      paymentMethod: paymentMethod as PaymentMethod,
      paymentStatus: 'PAID',
      amountPaid: paid,
      change,
      bankReference,
      cardLastFour,
      cashRegisterId,
    },
  });

  // Calcular y crear comisiones automáticamente
  await createCommissionsForOrder(order.id);

  res.json(updated);
}

async function createCommissionsForOrder(orderId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { employees: true },
  });
  if (!order || order.employees.length === 0) return;

  const configs = await prisma.commissionConfig.findMany({
    where: { isActive: true },
  });

  for (const emp of order.employees) {
    const config =
      configs.find((c) => c.employeeId === emp.employeeId) ||
      configs.find((c) => c.employeeId === null);

    if (!config) continue;

    let amount = new Prisma.Decimal(0);
    if (config.type === 'FIXED_PER_VEHICLE' && config.fixedAmount) {
      amount = config.fixedAmount;
    } else if (config.type === 'PERCENTAGE' && config.percentage) {
      amount = order.total.mul(config.percentage).div(100);
    }

    if (amount.greaterThan(0)) {
      await prisma.commission.create({
        data: {
          orderId,
          employeeId: emp.employeeId,
          amount,
          type: config.type,
        },
      });
    }
  }
}
