import { z } from "zod";
import { QrisFormatError, inspectQris } from "@/lib/qris";
import { MAX_GROUP_MEMBERS, MAX_MEMBER_NAME, uniqueNames } from "@/lib/saved-presets";
import { REMINDER_TONES, type ReminderTone } from "@/lib/wa-reminder";

const text = (label: string, max: number) =>
  z
    .string()
    .trim()
    .min(1, `${label} wajib diisi.`)
    .max(max, `${label} maksimal ${max} karakter.`);

const accountSchema = z.object({
  type: z.enum(["BANK", "EWALLET"]),
  label: text("Nama bank atau e-wallet", 64),
  accountNumber: text("Nomor rekening", 64),
  accountName: text("Atas nama", 120),
  isDefault: z.boolean().default(false),
});

const qrisSchema = z.object({
  type: z.literal("QRIS"),
  label: text("Nama QRIS", 64),
  qrisPayload: z
    .string()
    .trim()
    .max(1024, "Kode QRIS terlalu panjang.")
    .superRefine((payload, ctx) => {
      try {
        if (!inspectQris(payload).isStatic) {
          ctx.addIssue({
            code: "custom",
            message: "Ini QRIS dinamis dengan nominal tetap. Simpan QRIS statis yang biasa kamu pakai menerima transfer.",
          });
        }
      } catch (error) {
        if (!(error instanceof QrisFormatError)) throw error;
        ctx.addIssue({ code: "custom", message: error.message });
      }
    }),
  isDefault: z.boolean().default(false),
});

export const createPaymentMethodSchema = z.discriminatedUnion("type", [accountSchema, qrisSchema]);
export type CreatePaymentMethodInput = z.infer<typeof createPaymentMethodSchema>;

/** Only "make this the default" is editable; to change the details, delete and add again. */
export const updatePaymentMethodSchema = z.object({ isDefault: z.literal(true) });

const members = z
  .array(z.string().max(MAX_MEMBER_NAME, `Nama anggota maksimal ${MAX_MEMBER_NAME} karakter.`))
  .max(MAX_GROUP_MEMBERS * 2)
  .transform(uniqueNames)
  .refine((names) => names.length <= MAX_GROUP_MEMBERS, `Maksimal ${MAX_GROUP_MEMBERS} anggota per grup.`);

export const createGroupSchema = z.object({
  name: text("Nama grup", 80),
  members: members.default([]),
});
export type CreateGroupInput = z.infer<typeof createGroupSchema>;

export const updateGroupSchema = z
  .object({ name: text("Nama grup", 80).optional(), members: members.optional() })
  .refine((patch) => patch.name !== undefined || patch.members !== undefined, "Tidak ada perubahan yang dikirim.");
export type UpdateGroupInput = z.infer<typeof updateGroupSchema>;

const toneValues = REMINDER_TONES.map((tone) => tone.value) as [ReminderTone, ...ReminderTone[]];

export const updateSettingsSchema = z.object({ reminderTone: z.enum(toneValues) });
