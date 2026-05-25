import { Response } from 'express';
import { VehicleType } from '@prisma/client';
import { prisma } from '../utils/prisma';
import { AuthRequest } from '../types';

const IVA = parseFloat(process.env.IVA_RATE || '0.12');

export async function listServices(_req: AuthRequest, res: Response): Promise<void> {
  const services = await prisma.service.findMany({
    where: { isActive: true },
    include: {
      prices: { where: { isActive: true }, orderBy: { vehicleType: 'asc' } },
    },
    orderBy: { name: 'asc' },
  });
  res.json(services);
}

export async function createService(req: AuthRequest, res: Response): Promise<void> {
  const { name, description, prices } = req.body;

  const service = await prisma.service.create({
    data: {
      name,
      description,
      prices: prices
        ? {
            create: prices.map((p: { vehicleType: VehicleType; priceWithTax: number }) => ({
              vehicleType: p.vehicleType,
              priceNoTax: p.priceWithTax / (1 + IVA),
              priceWithTax: p.priceWithTax,
            })),
          }
        : undefined,
    },
    include: { prices: true },
  });
  res.status(201).json(service);
}

export async function updateService(req: AuthRequest, res: Response): Promise<void> {
  const { name, description, isActive } = req.body;
  const service = await prisma.service.update({
    where: { id: req.params.id },
    data: { name, description, isActive },
  });
  res.json(service);
}

export async function upsertServicePrice(req: AuthRequest, res: Response): Promise<void> {
  const { serviceId } = req.params;
  const { vehicleType, priceWithTax } = req.body;

  const price = await prisma.servicePrice.upsert({
    where: { serviceId_vehicleType: { serviceId, vehicleType } },
    update: {
      priceWithTax,
      priceNoTax: priceWithTax / (1 + IVA),
      isActive: true,
    },
    create: {
      serviceId,
      vehicleType,
      priceWithTax,
      priceNoTax: priceWithTax / (1 + IVA),
    },
  });
  res.json(price);
}

export async function deleteService(req: AuthRequest, res: Response): Promise<void> {
  await prisma.service.update({
    where: { id: req.params.id },
    data: { isActive: false },
  });
  res.status(204).send();
}
