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
import { AssignSheet } from "./assign-sheet";
import { GroupPresets } from "./group-presets";
import { ParticipantBar } from "./participant-bar";
import { ParticipantTotals } from "./participant-totals";
import { PaymentForm } from "./payment-form";
import { PublishConfirm } from "./publish-confirm";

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
  const [openItemId, setOpenItemId] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);

  const summary = summarizeDraft(draft);
  const openItem = draft.items.find((item) => item.id === openItemId) ?? null;
  const problems = publishProblems(draft);
  const friends = draft.participants.filter((p) => !p.isHost);
  const friendIds = new Set(friends.map((p) => p.id));
  const owed = summary.participants
    .filter((result) => friendIds.has(result.participantId))
    .reduce((sum, result) => sum + result.finalTotal, 0);
  const unassignedCount = unassignedItems(draft).length;

  const openItemSheet = (itemId: string) => {
    if (draft.participants.length === 0) {
      toast("Tambahkan nama peserta dulu.");
      return;
    }
    setOpenItemId(itemId);
  };

  const addParticipant = (name: string, isHost: boolean) => {
    if (draft.participants.length >= MAX_PARTICIPANTS) {
      toast(`Sudah ${MAX_PARTICIPANTS} peserta, batas satu tagihan.`);
      return;
    }
    dispatch({ type: "addParticipant", id: createDraftId(), name, isHost });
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
    names.forEach((name) => dispatch({ type: "addParticipant", id: createDraftId(), name }));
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
      setConfirming(false);
    }
  }

  return (
    // Desktop: choosing who ate what on the left; shares, transfer details and publishing on the right.
    <div className="space-y-4 lg:grid lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-6 lg:space-y-0">
      <div className="space-y-4">
        <div className="space-y-1">
          <h1 className="text-xl font-extrabold tracking-[-0.02em]">Siapa pesan apa?</h1>
          <p className="text-sm text-ink-soft">
            Ketuk menu, lalu centang siapa saja yang memesannya. Menu yang dipilih lebih dari satu orang dibagi
            rata (÷2, ÷3, dan seterusnya).
          </p>
        </div>

        <ParticipantBar
          participants={draft.participants}
          onAdd={addParticipant}
          onRemove={(id) => dispatch({ type: "removeParticipant", id })}
        />

        {presets && <GroupPresets groups={presets.groups} onPick={addGroup} />}

        {presetsError && (
          <Notice tone="info" title="Rekening dan grup tersimpan belum termuat">
            {presetsError} Kamu tetap bisa mengisi semuanya manual di halaman ini.
          </Notice>
        )}

        <h2 className="border-t-2 border-dashed border-ink/30 pt-4 text-sm font-extrabold">Menu</h2>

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
          onOpen={openItemSheet}
        />

        <AssignSheet
          item={openItem}
          participants={draft.participants}
          selectedIds={openItem ? (draft.assignments[openItem.id] ?? []) : []}
          onChange={(participantIds) => {
            if (openItem) dispatch({ type: "setItemAssignees", itemId: openItem.id, participantIds });
          }}
          onClose={() => setOpenItemId(null)}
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
            disabled={problems.length > 0 || publishing}
            onClick={() => setConfirming(true)}
          >
            Terbitkan link tagihan
          </Button>
          <Button variant="muted" block disabled={publishing} onClick={onBack}>
            Kembali ke koreksi struk
          </Button>
        </div>

        <PublishConfirm
          open={confirming}
          payment={draft.payment}
          owed={owed}
          friendCount={friends.length}
          publishing={publishing}
          onConfirm={() => void publish()}
          onClose={() => setConfirming(false)}
        />
      </div>
    </div>
  );
}
