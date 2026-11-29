import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { User } from '../modules/users/user.model.js';

const DEFAULT_ADMIN_EMAIL = 'admin@rifq.edu';
const DEFAULT_ADMIN_PASSWORD = 'Admin@123456';

export const seedAdmin = async () => {
  const email = (process.env.SEED_ADMIN_EMAIL || DEFAULT_ADMIN_EMAIL).trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD || DEFAULT_ADMIN_PASSWORD;

  await connectDB();

  try {
    const existingAdmin = await User.findOne({
      $or: [{ email }, { role: 'ADMIN' }],
    }).lean();

    if (existingAdmin) {
      console.info(
        `[Seed:Admin] Admin account already exists (${existingAdmin.email}, id: ${existingAdmin._id}). Skipping creation.`
      );
      return { created: false, user: existingAdmin };
    }

    const passwordHash = await bcrypt.hash(password, env.BCRYPT_SALT_ROUNDS);
    const createdAdmin = await User.create({
      email,
      passwordHash,
      role: 'ADMIN',
      branchId: null,
      academyId: null,
      status: 'ACTIVE',
      failedLoginAttempts: 0,
      lockUntil: null,
    });

    console.info(
      `[Seed:Admin] Admin account created successfully (${createdAdmin.email}, id: ${createdAdmin._id}).`
    );
    return { created: true, user: createdAdmin };
  } finally {
    await disconnectDB();
  }
};

const isDirectExecution =
  process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/'));

if (isDirectExecution) {
  seedAdmin()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[Seed:Admin] Failed to seed admin account:', err.message);
      process.exit(1);
    });
}
