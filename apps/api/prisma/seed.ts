import { PrismaClient, UserRole, VehicleType } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const IVA_RATE = 0.12;

function withTax(base: number): number {
  return Math.round(base * (1 + IVA_RATE) * 100) / 100;
}

async function main() {
  console.log('🌱 Iniciando seed de base de datos Chocba...');

  // Admin
  const adminHash = await bcrypt.hash('admin123', 12);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@chocba.gt' },
    update: {},
    create: {
      name: 'Administrador',
      email: 'admin@chocba.gt',
      passwordHash: adminHash,
      role: UserRole.ADMIN,
      phone: '5555-0001',
      pin: '1234',
    },
  });

  // Empleados
  const empHash = await bcrypt.hash('empleado123', 12);
  const emp1 = await prisma.user.upsert({
    where: { email: 'juan@chocba.gt' },
    update: {},
    create: {
      name: 'Juan Pérez',
      email: 'juan@chocba.gt',
      passwordHash: empHash,
      role: UserRole.EMPLOYEE,
      phone: '5555-0002',
      pin: '2222',
    },
  });

  const emp2 = await prisma.user.upsert({
    where: { email: 'carlos@chocba.gt' },
    update: {},
    create: {
      name: 'Carlos Morales',
      email: 'carlos@chocba.gt',
      passwordHash: empHash,
      role: UserRole.EMPLOYEE,
      phone: '5555-0003',
      pin: '3333',
    },
  });

  console.log('✅ Usuarios creados:', admin.name, emp1.name, emp2.name);

  // Catálogo de servicios
  const services = [
    { name: 'Lavado Express', description: 'Lavado exterior rápido' },
    { name: 'Lavado Completo', description: 'Exterior + interior + aspirado' },
    { name: 'Lavado de Motor', description: 'Limpieza de motor con desengrasante' },
    { name: 'Detallado Interior', description: 'Limpieza profunda de interior' },
    { name: 'Pulido y Encerado', description: 'Pulido de pintura y encerado' },
    { name: 'Lavado de Tapicería', description: 'Lavado de asientos y alfombras' },
  ];

  // Precios base (sin IVA) por tipo de vehículo
  const priceMatrix: Record<string, Partial<Record<VehicleType, number>>> = {
    'Lavado Express': {
      SEDAN: 35.71, CAMIONETA_SUV: 44.64, PICKUP: 44.64, MOTO: 17.86, MICROBUS: 62.50, CAMION: 80.36,
    },
    'Lavado Completo': {
      SEDAN: 53.57, CAMIONETA_SUV: 71.43, PICKUP: 71.43, MOTO: 26.79, MICROBUS: 98.21, CAMION: 133.93,
    },
    'Lavado de Motor': {
      SEDAN: 62.50, CAMIONETA_SUV: 80.36, PICKUP: 80.36, MOTO: 35.71, MICROBUS: 107.14, CAMION: 160.71,
    },
    'Detallado Interior': {
      SEDAN: 107.14, CAMIONETA_SUV: 133.93, PICKUP: 133.93, MOTO: 44.64, MICROBUS: 178.57, CAMION: 223.21,
    },
    'Pulido y Encerado': {
      SEDAN: 160.71, CAMIONETA_SUV: 214.29, PICKUP: 214.29, MOTO: 89.29, MICROBUS: 267.86, CAMION: 357.14,
    },
    'Lavado de Tapicería': {
      SEDAN: 89.29, CAMIONETA_SUV: 107.14, PICKUP: 107.14, MOTO: 44.64, MICROBUS: 133.93, CAMION: 160.71,
    },
  };

  for (const svcData of services) {
    const service = await prisma.service.upsert({
      where: { id: svcData.name },
      update: {},
      create: {
        id: svcData.name,
        name: svcData.name,
        description: svcData.description,
      },
    });

    const vehicleTypes = Object.keys(VehicleType) as VehicleType[];
    for (const vt of vehicleTypes) {
      const basePrice = priceMatrix[svcData.name]?.[vt];
      if (!basePrice) continue;

      await prisma.servicePrice.upsert({
        where: { serviceId_vehicleType: { serviceId: service.id, vehicleType: vt } },
        update: {},
        create: {
          serviceId: service.id,
          vehicleType: vt,
          priceNoTax: basePrice,
          priceWithTax: withTax(basePrice),
        },
      });
    }
  }

  console.log('✅ Catálogo de servicios y precios creado');
  console.log('');
  console.log('📋 Credenciales de acceso:');
  console.log('   Admin: admin@chocba.gt / admin123');
  console.log('   Empleado: juan@chocba.gt / empleado123');
  console.log('');
  console.log('🚀 Seed completado con éxito');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
