import { z } from "zod";
import { MAX_PARTICIPANTS } from "@/lib/bill-draft";
import { isValidQrisPayload } from "@/lib/qris";
import { isObjectKeyFor, type UploadPurpose } from "@/lib/uploads";

const MAX_RUPIAH = 1_000_000_000;

const rupiah = z
  .number()
  .int("Nominal harus Rupiah bulat.")
  .min(0, "Nominal tidak boleh negatif.")
  .max(MAX_RUPIAH, "Nominal terlalu besar.");

const clientId = z.string().min(1).max(64);

const objectKey = (purpose: UploadPurpose) =>
  z.string().refine((key) => isObjectKeyFor(purpose, key), "Kunci file tidak dikenal.");

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((value) => (value === "" ? null : value))
    .nullable()
    .default(null);

export const createBillSchema = z
  .object({
    title: z.string().trim().max(160).default(""),
    merchantName: optionalText(160),
    receiptImageKey: objectKey("receipt").nullable().default(null),
    receiptGrandTotal: rupiah,
    items: z
      .array(
        z.object({
          clientId,
          name: z.string().trim().min(1, "Nama menu wajib diisi.").max(200),
          qty: z.number().int().min(1).max(999),
          lineTotal: rupiah,
          confidence: z.enum(["HIGH", "LOW"]).default("HIGH"),
        })
      )
      .min(1, "Minimal satu menu.")
      .max(200),
    adjustments: z
      .array(
        z.object({
          type: z.enum(["FEE", "DISCOUNT"]),
          label: z.string().trim().min(1, "Nama biaya/diskon wajib diisi.").max(120),
          amount: rupiah,
          allocation: z.enum(["PROPORTIONAL", "EQUAL"]),
        })
      )
      .max(50)
      .default([]),
    participants: z
      .array(
        z.object({
          clientId,
          name: z.string().trim().min(1, "Nama peserta wajib diisi.").max(80),
          avatarColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
          isHost: z.boolean().default(false),
        })
      )
      .min(1, "Minimal satu peserta.")
      .max(MAX_PARTICIPANTS)
      .refine((people) => people.filter((p) => p.isHost).length <= 1, "Hanya satu peserta yang bisa ditandai sebagai yang bayar.")
      .refine((people) => people.some((p) => !p.isHost), "Tambahkan minimal satu teman selain yang bayar."),
    assignments: z
      .array(
        z.object({
          itemClientId: clientId,
          participantClientId: clientId,
          shareWeight: z.number().int().min(1).max(20).default(1),
        })
      )
      .max(5000),
    payment: z.object({
      methodLabel: optionalText(64),
      accountNumber: optionalText(64),
      accountName: optionalText(120),
      qrisPayload: z
        .string()
        .trim()
        .max(1024)
        .refine(isValidQrisPayload, "Kode QRIS tidak valid atau checksum-nya rusak.")
        .nullable()
        .default(null),
      qrisImageKey: objectKey("qris").nullable().default(null),
    }),
  })
  .superRefine((input, ctx) => {
    const itemIds = new Set(input.items.map((item) => item.clientId));
    const participantIds = new Set(input.participants.map((p) => p.clientId));

    if (itemIds.size !== input.items.length) {
      ctx.addIssue({ code: "custom", path: ["items"], message: "ID menu ganda." });
    }
    if (participantIds.size !== input.participants.length) {
      ctx.addIssue({ code: "custom", path: ["participants"], message: "ID peserta ganda." });
    }

    const pairs = new Set<string>();
    for (const [index, a] of input.assignments.entries()) {
      if (!itemIds.has(a.itemClientId) || !participantIds.has(a.participantClientId)) {
        ctx.addIssue({
          code: "custom",
          path: ["assignments", index],
          message: "Pembagian merujuk menu atau peserta yang tidak ada.",
        });
      }
      const pair = `${a.itemClientId}:${a.participantClientId}`;
      if (pairs.has(pair)) {
        ctx.addIssue({ code: "custom", path: ["assignments", index], message: "Pembagian ganda." });
      }
      pairs.add(pair);
    }

    const assignedItems = new Set(input.assignments.map((a) => a.itemClientId));
    const unassigned = input.items.filter((item) => !assignedItems.has(item.clientId));
    if (unassigned.length > 0) {
      ctx.addIssue({
        code: "custom",
        path: ["assignments"],
        message: `${unassigned.length} menu belum dipilih siapa pun: ${unassigned
          .slice(0, 3)
          .map((item) => item.name)
          .join(", ")}.`,
      });
    }

    const { methodLabel, accountNumber, accountName, qrisPayload, qrisImageKey } = input.payment;
    const hasAccount = Boolean(methodLabel && accountNumber && accountName);
    const hasQris = Boolean(qrisPayload || qrisImageKey);
    if (!hasAccount && !hasQris) {
      ctx.addIssue({
        code: "custom",
        path: ["payment"],
        message: "Isi bank/e-wallet, nomor rekening, dan atas nama, atau unggah QRIS.",
      });
    }
  });

export type CreateBillInput = z.output<typeof createBillSchema>;

export const claimPaymentSchema = z.object({
  proofImageKey: objectKey("proof").nullable().default(null),
});

export const updateStatusSchema = z.object({
  status: z.enum(["UNPAID", "PENDING", "PAID"]),
});
