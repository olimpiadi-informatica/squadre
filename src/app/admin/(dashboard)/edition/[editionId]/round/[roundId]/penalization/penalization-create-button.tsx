"use client";

import { useRouter } from "next/navigation";
import { useRef } from "react";

import {
  Button,
  CheckboxField,
  Form,
  FormButton,
  SelectField,
  SubmitButton,
  TextAreaField,
} from "@olinfo/react-components";
import { Plus } from "lucide-react";

import { Modal } from "~/components/modal";
import type { PenalizationLevel, PenalizationType } from "~/lib/db/schema";
import type { RoundTeamOption } from "~/lib/penalization";

import { createRoundPenalization } from "./actions";

type ManualPenalizationType = Exclude<PenalizationType, "proctoring">;

const typeOptions: Record<ManualPenalizationType, string> = {
  plagiarism: "Copiatura",
  ai: "Uso di strumenti AI",
  other: "Codice d'onore",
};

const levelOptions: Record<PenalizationLevel, string> = {
  yellow: "Giallo",
  red: "Rosso",
};

type PenalizationFormValues = {
  team: string;
  type: ManualPenalizationType;
  level: PenalizationLevel;
  appealAllowed: boolean;
  description: string;
};

export function PenalizationCreateButton({
  editionId,
  roundId,
  teams,
}: {
  editionId: string;
  roundId: string;
  teams: RoundTeamOption[];
}) {
  const modalRef = useRef<HTMLDialogElement>(null);
  const router = useRouter();

  const teamOptions = Object.fromEntries(
    [...teams]
      .sort((a, b) => a.slug.localeCompare(b.slug, undefined, { numeric: true }))
      .map((team) => [
        team.slug,
        `${team.slug} — ${team.name} (${team.instituteName}, ${team.instituteCity})`,
      ]),
  );

  async function handleSubmit(values: PenalizationFormValues) {
    await createRoundPenalization(editionId, roundId, values.team, {
      type: values.type,
      level: values.level,
      appealAllowed: values.level === "yellow" && values.appealAllowed,
      description: values.description,
    });

    modalRef.current?.close();
    router.refresh();
  }

  return (
    <>
      <span
        title={teams.length === 0 ? "Nessuna squadra nel round" : undefined}
        className="inline-flex">
        <Button
          className="btn-primary"
          icon={Plus}
          onClick={() => modalRef.current?.showModal()}
          disabled={teams.length === 0}>
          Aggiungi
        </Button>
      </span>
      <Modal ref={modalRef} title="Aggiungi penalizzazione">
        <p className="mb-2">
          Crea una penalizzazione manuale (non di proctoring) per una squadra del round.
        </p>
        <Form
          defaultValue={{
            team: "",
            type: "other",
            level: "yellow",
            appealAllowed: false,
            description: "",
          }}
          onSubmit={handleSubmit}
          className="!max-w-none">
          {(state) => (
            <>
              <SelectField
                field="team"
                label="Squadra"
                options={teamOptions}
                placeholder="Seleziona una squadra"
              />
              <SelectField field="type" label="Tipo" options={typeOptions} />
              <SelectField field="level" label="Livello" options={levelOptions} />
              {state.level === "red" ? (
                <p className="mb-1 text-sm opacity-70">
                  Le penalizzazioni di livello rosso non sono appellabili.
                </p>
              ) : state.type === "other" ? (
                <p className="mb-1 text-sm opacity-70">
                  Le penalizzazioni per il codice d'onore non sono appellabili.
                </p>
              ) : (
                <CheckboxField field="appealAllowed" label="Appellabile" optional />
              )}
              <TextAreaField
                field="description"
                label="Descrizione"
                rows={4}
                validate={(value) => (value.trim() ? undefined : "Inserisci una descrizione.")}
              />
              <div className="flex justify-end gap-2">
                <FormButton className="btn-info" onClick={() => modalRef.current?.close()}>
                  Annulla
                </FormButton>
                <SubmitButton className="btn-success">Aggiungi</SubmitButton>
              </div>
            </>
          )}
        </Form>
      </Modal>
    </>
  );
}
