import { config } from 'dotenv';
config();

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const devices = [
    {
      deviceName: 'MAIN_GATE',
      apiKey: 'DEVICE_SECRET_MAIN_001',
      location: 'University Main Gate',
    },
    {
      deviceName: 'ADMIN_BUILDING',
      apiKey: 'DEVICE_SECRET_ADMIN_002',
      location: 'Administration Building',
    },
    {
      deviceName: 'FACULTY_BLOCK_A',
      apiKey: 'DEVICE_SECRET_FACULTY_003',
      location: 'Faculty Block A Entrance',
    },
  ];

  for (const device of devices) {
    await prisma.device.upsert({
      where: { apiKey: device.apiKey },
      update: {},
      create: device,
    });
  }

  const employees = [
    { employeeNumber: 'EMP001', firstName: 'Mohamed', lastName: 'Ahmed', department: 'Computer Engineering', email: 'mohamed@university.edu', rfidUid: '50D24545A', isActive: true },
    { employeeNumber: 'EMP002', firstName: 'Sarah', lastName: 'Ali', department: 'Information Systems', email: 'sarah@university.edu', rfidUid: 'A1B2C3D4', isActive: true },
    { employeeNumber: 'EMP003', firstName: 'Omar', lastName: 'Khaled', department: 'Computer Science', email: 'omar@university.edu', rfidUid: 'E5F6G7H8', isActive: false },
    { employeeNumber: 'EMP004', firstName: 'Laila', lastName: 'Hassan', department: 'Artificial Intelligence', email: 'laila@university.edu', rfidUid: 'J9K0L1M2', isActive: true },
    { employeeNumber: 'EMP005', firstName: 'Youssef', lastName: 'Tariq', department: 'Computer Engineering', email: 'youssef@university.edu', rfidUid: 'N3O4P5Q6', isActive: true },
    { employeeNumber: 'EMP006', firstName: 'Fatima', lastName: 'Zahra', department: 'Information Systems', email: 'fatima@university.edu', rfidUid: 'R7S8T9U0', isActive: true },
    { employeeNumber: 'EMP007', firstName: 'Hassan', lastName: 'Mahmoud', department: 'Computer Science', email: 'hassan@university.edu', rfidUid: 'V1W2X3Y4', isActive: false },
    { employeeNumber: 'EMP008', firstName: 'Nour', lastName: 'Ibrahim', department: 'Artificial Intelligence', email: 'nour@university.edu', rfidUid: 'Z5A6B7C8', isActive: true },
    { employeeNumber: 'EMP009', firstName: 'Kareem', lastName: 'Mostafa', department: 'Computer Engineering', email: 'kareem@university.edu', rfidUid: 'D9E0F1G2', isActive: true },
    { employeeNumber: 'EMP010', firstName: 'Salma', lastName: 'Adel', department: 'Information Systems', email: 'salma@university.edu', rfidUid: 'H3I4J5K6', isActive: true },
  ];

  for (const emp of employees) {
    await prisma.employee.upsert({
      where: { employeeNumber: emp.employeeNumber },
      update: { rfidUid: emp.rfidUid, isActive: emp.isActive },
      create: emp,
    });
  }

  console.log('Seed completed.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
