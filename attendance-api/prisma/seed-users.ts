import { config } from 'dotenv';
config();

import { PrismaClient, UserRole } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'crypto';

const prisma = new PrismaClient();

async function main() {
  console.log('Clearing existing users...');
  await prisma.authLog.deleteMany({});
  await prisma.user.deleteMany({});

  const generatePassword = () => crypto.randomBytes(8).toString('hex');

  const adminPass = generatePassword();
  const hrPass = generatePassword();
  const supervisorPass = generatePassword();

  const adminHash = await bcrypt.hash(adminPass, 10);
  const hrHash = await bcrypt.hash(hrPass, 10);
  const supervisorHash = await bcrypt.hash(supervisorPass, 10);

  console.log('Seeding users...');

  await prisma.user.create({
    data: {
      username: 'admin',
      email: 'admin@university.edu',
      passwordHash: adminHash,
      role: UserRole.ADMIN,
    },
  });

  await prisma.user.create({
    data: {
      username: 'hr',
      email: 'hr@university.edu',
      passwordHash: hrHash,
      role: UserRole.HR,
    },
  });

  await prisma.user.create({
    data: {
      username: 'supervisor',
      email: 'supervisor@university.edu',
      passwordHash: supervisorHash,
      role: UserRole.SUPERVISOR,
    },
  });

  console.log('\n=============================================');
  console.log('SEED COMPLETE - PLEASE SAVE THESE CREDENTIALS');
  console.log('=============================================');
  console.log(`[ADMIN]      Username: admin       Password: ${adminPass}`);
  console.log(`[HR]         Username: hr          Password: ${hrPass}`);
  console.log(`[SUPERVISOR] Username: supervisor  Password: ${supervisorPass}`);
  console.log('=============================================\n');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
