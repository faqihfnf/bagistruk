"use client";

import { useState, type Dispatch } from "react";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { useToast } from "@/components/ui/toast";
import {
  createDraftId,
  publishProblems,
  summarizeDraft,
  toCreateBillPayload,
  unassignedItems,
  type BillDraft,
  type DraftAction,
} from "@/lib/bill-draft";
import { errorMessage } from "@/lib/client/api";
import { createBill } from "@/lib/client/endpoints";
import { AssignItemList } from "./assign-item-list";
import { ParticipantBar } from "./participant-bar";
import { PaymentForm } from "./payment-form";

interface AssignStepProps {
  draft: BillDraft;
  dispatch: Dispatch<DraftAction>;
  onBack: () => void;
  onPublished: (slug: string, hostToken: string) => void;
}

export function AssignStep({ draft, dispatch, onBack, onPublished }: AssignStepProps) {
  const toast = useToast();
  const [selectedId, setSelectedId] = useState<string | null>(draft.participants[0]?.id ?? null);
  const [publishing, setPublishing] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);

  const selected = draft.participants.find((p) => p.id === selectedId) ?? null;
  const summary = summarizeDraft(draft);
  const selectedTotal = selected
    ? (summary.participants.find((p) => p.participantId === selected.id)?.finalTotal ?? 0)
    : null;
  const problems = publishProblems(draft);
  const unassignedCount = unassignedItems(draft).length;

  const toggle = (itemId: string) => {
    if (!selected) {
      toast(draft.participants.length === 0 ? "Tambahkan nama peserta dulu." : "Pilih nama orang dulu.");
      return;
    }
    dispatch({ type: "toggleAssignment", itemId, participantId: selected.id });
  };

  async function publish() {
    setPublishing(true);
    setPublishError(null);
    try {
      const { slug, hostToken } = await createBill(toCreateBillPayload(draft));
      onPublished(slug, hostToken);
    } catch (error) {
      console.error("Menerbitkan tagihan gagal.", error);
      setPublishError(errorMessage(error));
      setPublishing(false);
    }
  }

  return (
    <main className="flex-1 space-y-4 px-4 pb-5">
      <ParticipantBar
        participants={draft.participants}
        selectedId={selected?.id ?? null}
        selectedTotal={selectedTotal}
        onSelect={setSelectedId}
        onAdd={(name) => {
          const id = createDraftId();
          dispatch({ type: "addParticipant", id, name });
          setSelectedId(id);
        }}
        onRemove={(id) => {
          dispatch({ type: "removeParticipant", id });
          setSelectedId(draft.participants.find((p) => p.id !== id)?.id ?? null);
        }}
      />

      <div className="space-y-1">
        <h1 className="text-xl font-extrabold tracking-[-0.02em]">Siapa pesan apa?</h1>
        <p className="text-sm text-ink-soft">
          Menu yang dipilih lebih dari satu orang dibagi rata (÷2, ÷3, dan seterusnya).
        </p>
      </div>

      {draft.participants.length === 0 ? (
        <Notice tone="info" title="Belum ada peserta">
          Tambahkan nama semua yang ikut makan, termasuk dirimu kalau ikut patungan.
        </Notice>
      ) : (
        <Button size="sm" block onClick={() => dispatch({ type: "shareAllItemsEqually" })}>
          Bagi rata semua menu ke {draft.participants.length} orang
        </Button>
      )}

      <AssignItemList
        items={draft.items}
        participants={draft.participants}
        assignments={draft.assignments}
        selectedId={selected?.id ?? null}
        onToggle={toggle}
      />

      {unassignedCount > 0 && draft.participants.length > 0 && (
        <p role="status" className="rounded-xl border-2 border-ink bg-unpaid px-3 py-2 text-sm font-bold">
          Masih ada {unassignedCount} menu yang belum dipilih siapa pun.
        </p>
      )}

      <PaymentForm payment={draft.payment} dispatch={dispatch} />

      {problems.length > 0 && (
        <Notice tone="info" title="Sebelum menerbitkan link">
          <ul className="list-disc space-y-0.5 pl-4">
            {problems.map((problem) => (
              <li key={problem}>{problem}</li>
            ))}
          </ul>
        </Notice>
      )}

      {publishError && (
        <Notice
          tone="error"
          title="Link belum terbit"
          action={
            <Button size="sm" variant="dark" onClick={() => void publish()}>
              Coba lagi
            </Button>
          }
        >
          {publishError} Datamu tetap tersimpan di halaman ini.
        </Notice>
      )}

      <div className="space-y-2">
        <Button
          variant="primary"
          block
          disabled={problems.length > 0}
          loading={publishing}
          loadingLabel="Menerbitkan link..."
          onClick={() => void publish()}
        >
          Terbitkan link tagihan
        </Button>
        <Button variant="muted" block disabled={publishing} onClick={onBack}>
          Kembali ke koreksi struk
        </Button>
      </div>
    </main>
  );
}
