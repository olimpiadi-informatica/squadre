"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { Button } from "@olinfo/react-components";

import { Modal } from "~/components/modal";

import { deleteRoundPenalization } from "./actions";

export function PenalizationDeleteButton({
  editionId,
  roundId,
  penalizationId,
  teams,
  sentAt,
}: {
  editionId: string;
  roundId: string;
  penalizationId: number;
  teams: string;
  sentAt: Date | null;
}) {
  const router = useRouter();
  const modalRef = useRef<HTMLDialogElement>(null);
  const [pending, setPending] = useState(false);

  async function handleConfirm() {
    setPending(true);
    try {
      await deleteRoundPenalization(editionId, roundId, penalizationId);
      modalRef.current?.close();
      router.refresh();
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <Button className="btn-error btn-xs" onClick={() => modalRef.current?.showModal()}>
        Cancella
      </Button>
      <Modal ref={modalRef} title="Cancella penalizzazione">
        <p>
          Sei sicuro di voler cancellare la penalizzazione dei team <strong>{teams}</strong>?
          L'operazione non può essere annullata.
        </p>
        {sentAt !== null && (
          <p className="mt-2 text-sm text-warning">
            La penalizzazione è già stata inviata all'istituto: la cancellazione la rimuove anche
            dallo storico dei ricorsi.
          </p>
        )}
        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <Button
            className="btn-ghost btn-sm"
            onClick={() => modalRef.current?.close()}
            disabled={pending}>
            Annulla
          </Button>
          <Button className="btn-error btn-sm" onClick={handleConfirm} disabled={pending}>
            Cancella
          </Button>
        </div>
      </Modal>
    </>
  );
}
