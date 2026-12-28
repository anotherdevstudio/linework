import { Copy, MoreHorizontal, Plus, Trash2 } from "lucide-react";
import { useMemo } from "react";
import { actions } from "../drawings/actions";
import { useLinework } from "../drawings/store";
import { toSvg } from "../export/svg";
import type { Take } from "../format/schema";
import { played } from "../line/timing";
import { MadeBy } from "./parts/MadeBy";
import { Popover } from "./parts/Popover";

export function Drawings() {
  const takes = useLinework((s) => s.takes);
  const current = useLinework((s) => s.current);
  return (
    <aside className="drawings" aria-label="Drawings">
      <button
        type="button"
        className="new"
        aria-pressed={current === null}
        aria-label="New drawing"
        title="New drawing (N)"
        onClick={actions.blank}
      >
        <Plus aria-hidden size={18} />
        <span>New drawing</span>
      </button>
      <ul>
        {takes.toReversed().map((take) => (
          <Item key={take.id} take={take} open={take.id === current} />
        ))}
      </ul>
      <MadeBy />
    </aside>
  );
}

const thumbnail = (take: Take) =>
  `data:image/svg+xml,${encodeURIComponent(toSvg(take, { play: "still" }))}`;

function Item({ take, open }: { take: Take; open: boolean }) {
  const image = useMemo(() => thumbnail(take), [take]);
  return (
    <li data-on={open || undefined}>
      <button
        type="button"
        className="item"
        aria-pressed={open}
        onClick={() => actions.open(take.id)}
      >
        <img src={image} alt="" draggable={false} />
        <span className="item-text">
          <span>{take.name}</span>
          <small>{(played(take).duration / 1000).toFixed(1)} s</small>
        </span>
      </button>
      <Popover
        label={`Actions for ${take.name}`}
        className="dots"
        button={<MoreHorizontal aria-hidden size={16} />}
      >
        {(close) => {
          const run = (action: (id: string) => void) => () => {
            action(take.id);
            close();
          };
          return (
            <div className="menu">
              <button type="button" onClick={run(actions.duplicate)}>
                <Copy aria-hidden size={15} />
                Duplicate
              </button>
              <button type="button" onClick={run(actions.remove)}>
                <Trash2 aria-hidden size={15} />
                Delete
              </button>
            </div>
          );
        }}
      </Popover>
    </li>
  );
}
