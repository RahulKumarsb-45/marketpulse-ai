import bcrypt from 'bcryptjs';
import { ConflictError, UnauthorizedError } from '../lib/errors';
import { prisma } from '../lib/prisma';
import { ensureUserSubscription } from './subscription.service';

const BCRYPT_ROUNDS = 12;

export async function registerUser(input: {
  name: string;
  email: string;
  password: string;
}) {
  const existing = await prisma.user.findUnique({
    where: { email: input.email },
    select: { id: true },
  });

  if (existing) {
    throw new ConflictError('An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);

  const user = await prisma.user.create({
    data: {
      name: input.name,
      email: input.email,
      passwordHash,
    },
    select: {
      id: true,
      name: true,
      email: true,
      tokenVersion: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  await ensureUserSubscription(user.id);

  return user;
}

export async function loginUser(input: { email: string; password: string }) {
  const user = await prisma.user.findUnique({
    where: { email: input.email },
    select: {
      id: true,
      name: true,
      email: true,
      passwordHash: true,
      tokenVersion: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!user) {
    throw new UnauthorizedError('Invalid email or password');
  }

  const valid = await bcrypt.compare(input.password, user.passwordHash);
  if (!valid) {
    throw new UnauthorizedError('Invalid email or password');
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    tokenVersion: user.tokenVersion,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export async function getUserProfile(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!user) {
    throw new UnauthorizedError('User not found');
  }

  await ensureUserSubscription(user.id);

  return user;
}

export async function updateUserAccount(
  userId: string,
  input: { name?: string; currentPassword?: string; newPassword?: string },
) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, passwordHash: true },
  });

  if (!user) {
    throw new UnauthorizedError('User not found');
  }

  const updateData: {
    name?: string;
    passwordHash?: string;
    tokenVersion?: { increment: number };
  } = {};

  if (input.name !== undefined) {
    updateData.name = input.name;
  }

  if (input.newPassword) {
    const valid = await bcrypt.compare(input.currentPassword || '', user.passwordHash);
    if (!valid) {
      throw new UnauthorizedError('Current password is incorrect');
    }
    updateData.passwordHash = await bcrypt.hash(input.newPassword, BCRYPT_ROUNDS);
    updateData.tokenVersion = { increment: 1 };
  }

  return prisma.user.update({
    where: { id: userId },
    data: updateData,
    select: {
      id: true,
      name: true,
      email: true,
      tokenVersion: true,
      createdAt: true,
      updatedAt: true,
    },
  });
}
