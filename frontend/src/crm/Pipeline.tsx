import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  pointerWithin,
  rectIntersection,
  type CollisionDetection,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { useState } from "react";
import { Link } from "react-router-dom";
import { api, type Deal } from "../core/api";
import { compactMoney, money } from "../core/format";
import { useLoad } from "../core/ui";
import { HealthFlags } from "./HealthFlags";
import { STAGE_COLOR, STAGES } from "./stages";

/** Drop where the pointer is; fall back to overlap for keyboard dragging. */
const dropTarget: CollisionDetection = (args) => {
  const underPointer = pointerWithin(args);
  return underPointer.length > 0 ? underPointer : rectIntersection(args);
};

function DealCard({ deal, onMove }: { deal: Deal; onMove: (deal: Deal, stage: string) => void }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: deal.id, data: deal });
  const style = transform
    ? { transform: `translate(${transform.x}px, ${transform.y}px)`, zIndex: 10, position: "relative" as const }
    : undefined;
  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`deal-card${isDragging ? " dragging" : ""}`}
      data-testid={`deal-${deal.id}`}
      {...listeners}
      {...attributes}
    >
      <div style={{ fontWeight: 600 }}>
        <Link to={`/deals/${deal.id}`} onPointerDown={(e) => e.stopPropagation()}>
          {deal.title}
        </Link>
      </div>
      <div className="muted">{deal.organization_name ?? "No organization"}</div>
      <div className="num" style={{ marginTop: 6 }}>
        {money(deal.value)}
      </div>
      <HealthFlags flags={deal.flags} />
      <select
        aria-label={`Move ${deal.title} to stage`}
        value={deal.stage}
        onPointerDown={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.stopPropagation()}
        onChange={(e) => onMove(deal, e.target.value)}
      >
        {STAGES.map((s) => (
          <option key={s}>{s}</option>
        ))}
      </select>
    </div>
  );
}

function Column({
  stage,
  deals,
  onMove,
}: {
  stage: string;
  deals: Deal[];
  onMove: (deal: Deal, stage: string) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: stage });
  const total = deals.reduce((sum, d) => sum + d.value, 0);
  return (
    <section
      ref={setNodeRef}
      className={`column${isOver ? " over" : ""}`}
      aria-label={`${stage} column`}
      data-testid={`column-${stage}`}
    >
      <div className="column-head" style={{ background: STAGE_COLOR[stage] }}>
        <b>{stage}</b>
        <span className="num" data-testid={`total-${stage}`}>
          {deals.length} · {compactMoney(total)}
        </span>
      </div>
      {deals.map((d) => (
        <DealCard key={d.id} deal={d} onMove={onMove} />
      ))}
    </section>
  );
}

export default function Pipeline() {
  const [version, setVersion] = useState(0);
  const { data, error } = useLoad<Deal[]>("/pipeline", version);
  const [moved, setMoved] = useState<Record<number, string>>({});
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor),
  );
  const deals = (data ?? []).map((d) => (moved[d.id] ? { ...d, stage: moved[d.id] } : d));

  const [moveError, setMoveError] = useState<string | null>(null);

  async function move(deal: Deal, stage: string) {
    if (deal.stage === stage) return;
    setMoveError(null);
    setMoved((m) => ({ ...m, [deal.id]: stage }));
    try {
      await api(`/deals/${deal.id}`, { method: "PATCH", body: { stage } });
    } catch (err) {
      setMoveError(`Could not move ${deal.title}: ${(err as Error).message}`);
    }
    setMoved({});
    setVersion((v) => v + 1);
  }
  function onDragEnd(event: DragEndEvent) {
    const deal = event.active.data.current as Deal | undefined;
    if (deal && event.over) move(deal, String(event.over.id));
  }
  return (
    <>
      <div className="page-head">
        <h1>Pipeline</h1>
        <span className="muted">Drag a deal to change its stage, or use the stage menu on the card.</span>
      </div>
      {(error ?? moveError) && (
        <div className="form-error" role="alert">
          {error ?? moveError}
        </div>
      )}
      <DndContext sensors={sensors} collisionDetection={dropTarget} onDragEnd={onDragEnd}>
        <div className="board">
          {STAGES.map((stage) => (
            <Column key={stage} stage={stage} deals={deals.filter((d) => d.stage === stage)} onMove={move} />
          ))}
        </div>
      </DndContext>
    </>
  );
}
