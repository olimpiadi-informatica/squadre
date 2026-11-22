import Link from "next/link";
import { notFound } from "next/navigation";

import { Card, CardActions, CardBody } from "@olinfo/react-components";

import { verifyAdmin } from "~/lib/admin";
import { getEditionAdmin } from "~/lib/edition";
import { listRoundPenalization, listRoundTeamsForPenalization } from "~/lib/penalization";
import { getRoundAdmin } from "~/lib/round";

import { PenalizationCreateButton } from "./penalization-create-button";
import { PenalizationTable } from "./penalization-table";
import { UploadPlagiarismButton } from "./upload-plagiarism-button";
import { UploadProctoringButton } from "./upload-proctoring-button";

export default async function AdminRoundPenalizationPage({
  params,
}: PageProps<"/admin/edition/[editionId]/round/[roundId]/penalization">) {
  await verifyAdmin();

  const { editionId, roundId } = await params;
  const [edition, round, penalization, teams] = await Promise.all([
    getEditionAdmin(editionId),
    getRoundAdmin(editionId, roundId),
    listRoundPenalization(editionId, roundId),
    listRoundTeamsForPenalization(editionId, roundId),
  ]);
  if (!edition || !round) notFound();

  const stats = {
    total: penalization.length,
    plagiarism: penalization.filter((penalization) => penalization.type === "plagiarism").length,
    proctoring: penalization.filter((penalization) => penalization.type === "proctoring").length,
    red: penalization.filter((penalization) => penalization.level === "red").length,
    yellow: penalization.filter((penalization) => penalization.level === "yellow").length,
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="breadcrumbs text-sm mb-4">
        <ul>
          <li>
            <Link href="/admin">Tutte le edizioni</Link>
          </li>
          <li>
            <Link href={`/admin/edition/${editionId}`}>{edition.name}</Link>
          </li>
          <li>
            <Link href={`/admin/edition/${editionId}/round/${roundId}`}>{round.title}</Link>
          </li>
          <li>Penalizzazioni</li>
        </ul>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardBody title="Penalizzazioni">
            <div className="grid gap-4 mt-5 md:grid-cols-5">
              <Stat label="Totale" value={stats.total} />
              <Stat label="Copiature" value={stats.plagiarism} />
              <Stat label="Proctoring" value={stats.proctoring} />
              <Stat label="Livello giallo" value={stats.yellow} />
              <Stat label="Livello rosso" value={stats.red} />
            </div>

            <CardActions>
              <PenalizationCreateButton editionId={editionId} roundId={roundId} teams={teams} />
              <UploadPlagiarismButton editionId={editionId} roundId={roundId} />
              <UploadProctoringButton editionId={editionId} roundId={roundId} />
            </CardActions>
          </CardBody>
        </Card>
      </div>

      {penalization.length === 0 ? (
        <Card>
          <CardBody title="Penalizzazioni">
            <p>Nessuna penalizzazione presente per questo round.</p>
          </CardBody>
        </Card>
      ) : (
        <PenalizationTable penalization={penalization} editionId={editionId} roundId={roundId} />
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="text-sm opacity-70">{label}</div>
      <div className="text-3xl font-semibold">{value}</div>
    </div>
  );
}
