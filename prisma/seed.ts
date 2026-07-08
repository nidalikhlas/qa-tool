import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // 1. Check if admin already exists to prevent crashing on multiple runs
  const existingAdmin = await prisma.user.findFirst({
    where: { displayName: 'Admin' }
  });

  if (!existingAdmin) {
    // 2. Create Admin User
    const adminPassword = await bcrypt.hash('admin123', 10);
    const admin = await prisma.user.create({
      data: {
        displayName: 'Admin',
        passwordHash: adminPassword,
        role: 'ADMIN',
      },
    });

    // 3. Create a default Welcome Channel
    await prisma.channel.create({
      data: {
        name: 'welcome',
        description: 'Welcome to the QA Platform!',
        createdBy: admin.id,
      }
    });

    console.log('✅ Seed successful! Admin user created (Username: Admin, Password: admin123)');
  } else {
    console.log('⚠️ Seed skipped: Admin user already exists.');
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
