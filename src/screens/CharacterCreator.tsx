import { useState } from "react";
import {
  BASE_IDS,
  BASE_LABELS,
  FACE_ITEMS,
  HEADWEAR_IDS,
  HEADWEAR_LABELS,
  OUTFIT_IDS,
  OUTFIT_LABELS,
  TABS,
  type CharacterSpec,
  type CreatorTab,
} from "../../shared/catalog";
import { isSelected, randomSpec, tileSpec, applyItem } from "../../shared/select";
import { CharacterView } from "../character/CharacterView";

export function CharacterCreator({
  spec,
  onChange,
  onDone,
}: {
  spec: CharacterSpec;
  onChange: (spec: CharacterSpec) => void;
  onDone: () => void;
}) {
  const [tab, setTab] = useState<CreatorTab>("base");
  const items = itemsFor(tab);

  return (
    <div className="creator">
      <div className="preview" data-testid="creator-preview">
        <CharacterView spec={spec} bob />
        <button type="button" className="random" data-testid="random-button" onClick={() => onChange(randomSpec())}>
          <Dice />
          Random
        </button>
      </div>
      <div className="tabs" role="tablist">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            data-testid={`tab-${item.id}`}
            className={tab === item.id ? "tab on" : "tab"}
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>
      {tab === "face" && <p className="hint">Glasses, a mustache, and grills can go together. One of each.</p>}
      <div className="grid-scroll">
        <div className="grid" role="list">
          {items.map((item) => {
            const selected = isSelected(spec, tab, item.id);
            return (
              <button
                key={item.id}
                type="button"
                role="listitem"
                className={selected ? "tile on" : "tile"}
                aria-pressed={selected}
                data-item={item.id}
                onClick={() => onChange(applyItem(spec, tab, item.id))}
              >
                <span className="thumb">
                  <CharacterView spec={tileSpec(spec, tab, item.id)} />
                </span>
                <span className="label">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>
      <div className="footer">
        <button type="button" className="done" data-testid="done-button" onClick={onDone}>
          Done
        </button>
      </div>
    </div>
  );
}

function itemsFor(tab: CreatorTab): { id: string; label: string }[] {
  if (tab === "base") return BASE_IDS.map((id) => ({ id, label: BASE_LABELS[id] }));
  if (tab === "headwear") return HEADWEAR_IDS.map((id) => ({ id, label: HEADWEAR_LABELS[id] }));
  if (tab === "outfit") return OUTFIT_IDS.map((id) => ({ id, label: OUTFIT_LABELS[id] }));
  return FACE_ITEMS;
}

function Dice() {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className="dice">
      <rect x="3" y="3" width="26" height="26" rx="6" fill="#fffdf8" stroke="#1c1424" strokeWidth="2.5" />
      <circle cx="11" cy="11" r="2" fill="#1c1424" />
      <circle cx="21" cy="11" r="2" fill="#1c1424" />
      <circle cx="16" cy="16" r="2" fill="#1c1424" />
      <circle cx="11" cy="21" r="2" fill="#1c1424" />
      <circle cx="21" cy="21" r="2" fill="#1c1424" />
    </svg>
  );
}
