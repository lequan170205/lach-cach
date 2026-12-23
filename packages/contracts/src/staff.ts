import { z } from 'zod';

/** An admin may do everything staff may, and more. */
export const STAFF_ROLES = ['staff', 'admin'] as const;

export const staffSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  role: z.enum(STAFF_ROLES),
});

export const logInSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email().max(200)),
  password: z.string().min(1).max(200),
});

export const sessionSchema = z.object({
  /** Shown once. The API stores only its hash. */
  token: z.string(),
  expiresAt: z.iso.datetime(),
  staff: staffSchema,
});

/** Exist only where the demo data was seeded. */
export const DEMO_EMAILS = {
  admin: 'admin@lachcach.example',
  staff: 'nhanvien@lachcach.example',
} as const satisfies Record<(typeof STAFF_ROLES)[number], string>;

export type StaffRole = (typeof STAFF_ROLES)[number];
export type Staff = z.infer<typeof staffSchema>;
export type LogIn = z.infer<typeof logInSchema>;
export type Session = z.infer<typeof sessionSchema>;
