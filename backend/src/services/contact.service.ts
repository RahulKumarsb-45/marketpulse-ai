import crypto from 'node:crypto';
import { ContactInquiryType } from '@prisma/client';
import { z } from 'zod';
import { BadRequestError } from '../lib/errors';
import { prisma } from '../lib/prisma';

export const contactSubmissionSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(100),
  email: z.string().trim().email('Please enter a valid email address').max(160),
  subject: z.string().trim().min(3, 'Subject must be at least 3 characters').max(150),
  inquiryType: z.nativeEnum(ContactInquiryType),
  message: z
    .string()
    .trim()
    .min(10, 'Message must be at least 10 characters')
    .max(3000, 'Message cannot exceed 3,000 characters'),
  /** Honeypot field — must stay empty */
  website: z.string().max(100).optional(),
});

export type ContactSubmissionInput = z.infer<typeof contactSubmissionSchema>;

export async function createContactSubmission(
  input: ContactSubmissionInput,
  clientIp?: string,
) {
  if (input.website && input.website.trim().length > 0) {
    throw new BadRequestError('Spam protection triggered. Submission rejected.');
  }

  const ipHash = clientIp
    ? crypto.createHash('sha256').update(clientIp).digest('hex')
    : null;

  const submission = await prisma.contactSubmission.create({
    data: {
      fullName: input.fullName,
      email: input.email.toLowerCase(),
      subject: input.subject,
      inquiryType: input.inquiryType,
      message: input.message,
      ipHash,
      status: 'RECEIVED',
    },
    select: {
      id: true,
      status: true,
      createdAt: true,
    },
  });

  return {
    ...submission,
    message:
      'Your inquiry has been recorded. Note: automated email delivery is not configured on this server; submissions are stored securely in the database.',
  };
}
