import { Response } from 'express';
import bcrypt from 'bcryptjs';
import { prisma } from '../utils/prisma';
import { AuthRequest } from '../types';

export async function listUsers(_req: AuthRequest, res: Response): Promise<void> {
  const users = await prisma.user.findMany({
    select: { id: true, name: true, email: true, role: true, phone: true, isActive: true, createdAt: true },
    orderBy: { name: 'asc' },
  });
  res.json(users);
}

export async function createUser(req: AuthRequest, res: Response): Promise<void> {
  const { name, email, password, role, phone, pin } = req.body;

  const exists = await prisma.user.findUnique({ where: { email } });
  if (exists) {
    res.status(409).json({ error: 'El correo ya está registrado' });
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await prisma.user.create({
    data: { name, email, passwordHash, role, phone, pin },
    select: { id: true, name: true, email: true, role: true, phone: true },
  });
  res.status(201).json(user);
}

export async function updateUser(req: AuthRequest, res: Response): Promise<void> {
  const { name, phone, pin, isActive, role } = req.body;
  const user = await prisma.user.update({
    where: { id: req.params.id },
    data: { name, phone, pin, isActive, role },
    select: { id: true, name: true, email: true, role: true, phone: true, isActive: true },
  });
  res.json(user);
}

export async function resetPassword(req: AuthRequest, res: Response): Promise<void> {
  const { newPassword } = req.body;
  const passwordHash = await bcrypt.hash(newPassword, 12);
  await prisma.user.update({
    where: { id: req.params.id },
    data: { passwordHash },
  });
  res.json({ message: 'Contraseña actualizada' });
}
