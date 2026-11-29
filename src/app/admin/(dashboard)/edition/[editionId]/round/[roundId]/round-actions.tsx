"use client";

import Link from "next/link";
import { type ReactNode, useEffect, useState } from "react";

import { Button } from "@olinfo/react-components";
import clsx from "clsx";
import {
  BookKey,
  FileKey,
  FileText,
  ListChecks,
  Mail,
  MailWarning,
  MonitorPlay,
  ShieldAlert,
} from "lucide-react";

import type { RoundAdminItem } from "~/lib/round";

import { getMirrorCredentials, getRoundCredentials } from "./actions";
import { ResultsModalButton } from "./results-modal-button";

export function RoundActions({ round }: { round: RoundAdminItem }) {
  const [supportsDirectoryPicker, setSupportsDirectoryPicker] = useState<boolean | null>(null);
  const [isWritingCredentials, setIsWritingCredentials] = useState(false);

  useEffect(() => {
    setSupportsDirectoryPicker("showDirectoryPicker" in window);
  }, []);

  async function handleWriteCredentials() {
    setIsWritingCredentials(true);

    try {
      await writeCredentials(round);
    } finally {
      setIsWritingCredentials(false);
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-3">
      <ActionGroup title="Preparazione round">
        <ActionItem title="Task">
          <Link
            href={`/admin/edition/${round.editionId}/round/${round.slug}/task`}
            className="btn btn-primary">
            <ListChecks className="size-5" />
            Gestisci task
          </Link>
        </ActionItem>
        <ActionItem title="Utenti">
          <div
            className={clsx(supportsDirectoryPicker === false && "tooltip")}
            data-tip="È necessario un browser Chromium-based">
            <Button
              onClick={handleWriteCredentials}
              className="btn-primary"
              disabled={supportsDirectoryPicker === false || isWritingCredentials}>
              <FileKey className="size-5" />
              {round.slug === "final" ? "Crea regular.yaml" : "Crea regular.yaml e debutant.yaml"}
            </Button>
          </div>
        </ActionItem>
        {round.slug === "final" && (
          <ActionItem title="Foglietti">
            <Link
              href={`/admin/api/foglietti.pdf?editionId=${encodeURIComponent(round.editionId)}&roundId=${encodeURIComponent(round.slug)}`}
              className="btn btn-primary">
              <BookKey className="size-5" />
              Salva foglietti
            </Link>
          </ActionItem>
        )}
        {round.slug !== "final" && (
          <ActionItem title="Email credenziali">
            <Link
              href={`/admin/edition/${round.editionId}/round/${round.slug}/email`}
              className="btn btn-primary">
              <Mail className="size-5" />
              Gestisci email credenziali
            </Link>
          </ActionItem>
        )}
      </ActionGroup>

      <ActionGroup title="Risultati">
        <ActionItem title="Risultati">
          <ResultsModalButton round={round} />
        </ActionItem>
        <ActionItem title="Statistiche">
          <Link
            href={`/admin/edition/${round.editionId}/round/${round.slug}/statistiche`}
            className="btn btn-primary">
            <FileText className="size-5" />
            Visualizza statistiche
          </Link>
        </ActionItem>
      </ActionGroup>

      <ActionGroup title="Penalizzazioni">
        <ActionItem title="Proctoring">
          <Link
            href={`/admin/edition/${round.editionId}/round/${round.slug}/proctoring`}
            className="btn btn-primary">
            <MonitorPlay className="size-5" />
            Controlli internet e registrazioni
          </Link>
        </ActionItem>
        <ActionItem title="Penalizzazioni">
          <Link
            href={`/admin/edition/${round.editionId}/round/${round.slug}/penalization`}
            className="btn btn-primary">
            <ShieldAlert className="size-5" />
            Gestisci penalizzazioni
          </Link>
        </ActionItem>
        <ActionItem title="Email penalizzazioni">
          <Link
            href={`/admin/edition/${round.editionId}/round/${round.slug}/penalization-email`}
            className="btn btn-primary">
            <MailWarning className="size-5" />
            Gestisci email penalizzazioni
          </Link>
        </ActionItem>
      </ActionGroup>
    </div>
  );
}

function ActionGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-2 text-2xl font-bold">{title}</h2>
      <ul className="steps steps-vertical">{children}</ul>
    </section>
  );
}

function ActionItem({ title, children }: { title: string; children: ReactNode }) {
  return (
    <li className="step step-primary">
      <div className="flex flex-col items-start gap-2 my-4">
        <div className="text-left text-xl font-semibold">{title}</div>
        {children}
      </div>
    </li>
  );
}

async function writeCredentials(round: RoundAdminItem) {
  let dirHandle: FileSystemDirectoryHandle;
  try {
    dirHandle = await window.showDirectoryPicker();
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") return;
    throw err;
  }

  const [regularYaml, mirrorRegularYaml, debutantYaml, mirrorDebutantYaml] = await Promise.all([
    getRoundCredentials(round.editionId, round.slug, false),
    getMirrorCredentials(round.editionId, round.slug, false),
    round.slug === "final"
      ? Promise.resolve(null)
      : getRoundCredentials(round.editionId, round.slug, true),
    round.slug === "final"
      ? Promise.resolve(null)
      : getMirrorCredentials(round.editionId, round.slug, true),
  ]);

  await deleteFileIfExists(dirHandle, "contest.yaml");
  await writeTextFile(dirHandle, "regular.yaml", regularYaml);
  await writeTextFile(dirHandle, "mirror-regular.yaml", mirrorRegularYaml);

  if (debutantYaml !== null) {
    await writeTextFile(dirHandle, "debutant.yaml", debutantYaml);
  }

  if (mirrorDebutantYaml !== null) {
    await writeTextFile(dirHandle, "mirror-debutant.yaml", mirrorDebutantYaml);
  }
}

async function deleteFileIfExists(dirHandle: FileSystemDirectoryHandle, fileName: string) {
  try {
    await dirHandle.removeEntry(fileName);
  } catch (err) {
    if (err instanceof DOMException && err.name === "NotFoundError") return;
    throw err;
  }
}

async function writeTextFile(
  dirHandle: FileSystemDirectoryHandle,
  fileName: string,
  content: string,
) {
  const fileHandle = await dirHandle.getFileHandle(fileName, { create: true });
  const writable = await fileHandle.createWritable();
  await writable.write(content);
  await writable.close();
}
