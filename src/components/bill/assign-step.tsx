"use client";

import { useState, type Dispatch } from "react";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { useToast } from "@/components/ui/toast";
import {
  MAX_PARTICIPANTS,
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
import { membersToAdd, type SavedGroup, type ScanPresets } from "@/lib/saved-presets";
import { AssignItemList } from "./assign-item-list";
import { GroupPresets } from "./group-presets";
import { ParticipantBar } from "./participant-bar";
import { ParticipantTotals } from "./participant-totals";
import { PaymentForm } from "./payment-form";

interface AssignStepProps {
  draft: BillDraft;
  dispatch: Dispatch<DraftAction>;
  /** Saved groups and payment methods; null when they failed to load (see presetsError). */
  presets: ScanPresets | null;
  presetsError: string | null;
  onBack: () => void;
  onPublished: (slug: string, hostToken: string) => void;
}

export function AssignStep({ draft, dispatch, presets, presetsError, onBack, onPublished }: AssignStepProps) {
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

  const addGroup = (group: SavedGroup) => {
    const room = MAX_PARTICIPANTS - draft.participants.length;
    const names = membersToAdd(
      draft.participants.map((p) => p.name),
      group.members,
      room
    );
    if (names.length === 0) {
      toast(room <= 0 ? `Sudah ${MAX_PARTICIPANTS} peserta, batas satu tagihan.` : `Semua anggota ${group.name} sudah ada.`);
      return;
    }
    const ids = names.map(() => createDraftId());
    names.forEach((name, index) => dispatch({ type: "addParticipant", id: ids[index], name }));
    if (!selected) setSelectedId(ids[0]);
    toast(`${names.length} orang dari ${group.name} ditambahkan`);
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
    // Desktop: choosing who ate what on the left; shares, transfer details and publishing on the right.
    <div className="space-y-4 lg:grid lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-6 lg:space-y-0">
      <div className="space-y-4">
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

        {presets && <GroupPresets groups={presets.groups} onPick={addGroup} />}

        {presetsError && (
          <Notice tone="info" title="Rekening dan grup tersimpan belum termuat">
            {presetsError} Kamu tetap bisa mengisi semuanya manual di halaman ini.
          </Notice>
        )}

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
      </div>

      <div className="space-y-4">
        <ParticipantTotals participants={draft.participants} summary={summary} />

        <PaymentForm payment={draft.payment} dispatch={dispatch} saved={presets?.payments ?? null} />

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
      </div>
    </div>
  );
}
