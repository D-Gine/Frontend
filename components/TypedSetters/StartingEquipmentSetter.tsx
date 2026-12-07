"use client";

// Guided starting equipment: the fixed items of the class and of the
// background are given, every "(a) or (b)" choice of the class is a selection
// and every "any <category> item" is a list filtered on that category.
// The rules come from restrictions.guide (database), the value stays
// {"items": [{"item": <id>, "count": n}]}.

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import Dropdown from "../DropDown/Dropdown";
import { useEnumOptions } from "./enum_options";
import { getPath } from "./dependent_choices";
import { TypedSetter } from "./typed_setter.type";
import { useTypeValidation } from "./use_type_validation";
import "./setters.css";

type Req = ["item" | "pick", string, number];
type Group = Req[][]; // options of one choice, each option = list of requirements

interface Guide {
  class_template: string;
  class_path?: string;
  background_template: string;
  item_tags: string[];
  classes: Record<string, { fixed: Record<string, number>; groups: Group[] }>;
  backgrounds: Record<string, { fixed: Record<string, number>; picks: string[] }>;
  categories: Record<string, string[]>;
}

type Stock = Record<string, number>;
type Picks = Record<string, string | undefined>; // "group.slot" -> item id

// one slot per unit of a "pick" requirement
function slotsOf(option: Req[]) {
  const slots: string[] = [];
  option.forEach((req) => {
    if (req[0] === "pick") for (let i = 0; i < req[2]; i++) slots.push(req[1]);
  });
  return slots;
}

const readable = (slug: string) => {
  const text = slug.replace(/-/g, " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
};

// Finds the choices that explain an existing value (when the step is reopened).
function infer(
  groups: Group[],
  fixed: Stock,
  categories: Guide["categories"],
  current: { item: string; count?: number }[],
) {
  const stock: Stock = {};
  current.forEach((e) => {
    stock[e.item] = (stock[e.item] ?? 0) + (e.count ?? 1);
  });
  Object.entries(fixed).forEach(([id, n]) => {
    stock[id] = (stock[id] ?? 0) - n;
  });
  const choice: (number | undefined)[] = [];
  const picks: Picks = {};
  groups.forEach((options, g) => {
    for (let o = 0; o < options.length; o++) {
      const left = { ...stock };
      const taken: Picks = {};
      let ok = true;
      let slot = 0;
      for (const [kind, ref, n] of options[o]) {
        if (kind === "item") {
          if ((left[ref] ?? 0) < n) ok = false;
          else left[ref] -= n;
        } else {
          for (let i = 0; i < n; i++, slot++) {
            const found = (categories[ref] ?? []).find((id) => (left[id] ?? 0) > 0);
            if (!found) ok = false;
            else {
              left[found] -= 1;
              taken[`${g}.${slot}`] = found;
            }
          }
        }
      }
      if (ok) {
        Object.assign(stock, left);
        choice[g] = o;
        Object.assign(picks, taken);
        return;
      }
    }
    choice[g] = undefined;
  });
  return { choice, picks };
}

function Guided({
  setter,
  component,
  type_interface,
  components,
  skipValidation,
  guide,
  classId,
  backgroundId,
}: TypedSetter & { guide: Guide; classId: string; backgroundId?: string }) {
  const { base } = type_interface;
  const name = type_interface.name ?? base;
  const params = useParams<{ ruleset_id: string }>();
  const { options: all } = useEnumOptions(params?.ruleset_id, guide.item_tags);
  const names = useMemo(() => new Map(all.map((o) => [o.id, o])), [all]);
  const label = (id: string) => names.get(id)?.name ?? "…";

  const data = guide.classes[classId];
  const background = backgroundId ? guide.backgrounds[backgroundId] : undefined;

  const fixed: Stock = useMemo(() => {
    const result: Stock = { ...data.fixed };
    Object.entries(background?.fixed ?? {}).forEach(([id, n]) => {
      result[id] = (result[id] ?? 0) + n;
    });
    return result;
  }, [data, background]);

  const groups: Group[] = useMemo(
    () => [...data.groups, ...(background?.picks ?? []).map((cat): Group => [[["pick", cat, 1]]])],
    [data, background],
  );

  const stored = component[name] as { items?: { item: string; count?: number }[] } | undefined;
  const initial = useMemo(
    () => infer(groups, fixed, guide.categories, stored?.items ?? []),
    // only on mount: afterwards the selections are the source of truth
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const [choice, setChoice] = useState(initial.choice);
  const [picks, setPicks] = useState<Picks>(initial.picks);

  let complete = true;
  const stock: Stock = { ...fixed };
  groups.forEach((options, g) => {
    const o = choice[g];
    if (o === undefined) {
      complete = false;
      return;
    }
    let slot = 0;
    options[o].forEach(([kind, ref, n]) => {
      if (kind === "item") stock[ref] = (stock[ref] ?? 0) + n;
      else
        for (let i = 0; i < n; i++, slot++) {
          const id = picks[`${g}.${slot}`];
          if (!id) complete = false;
          else stock[id] = (stock[id] ?? 0) + 1;
        }
    });
  });
  const items = Object.entries(stock)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([item, count]) => ({ item, count }));

  // keep the value of the step in sync with the selections
  const signature = JSON.stringify(items);
  const storedSignature = JSON.stringify(
    [...(stored?.items ?? [])].sort((a, b) => a.item.localeCompare(b.item)),
  );
  useEffect(() => {
    if (signature !== storedSignature) setter({ ...component, [name]: { items } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);

  const validationError = useTypeValidation(
    type_interface.type_id,
    component[name],
    components,
    skipValidation || !complete,
  );

  const optionText = (option: Req[]) =>
    option
      .map(([kind, ref, n]) => {
        const prefix = n > 1 ? `${n} × ` : "";
        return kind === "item" ? `${prefix}${label(ref)}` : `${prefix}${readable(ref)} au choix`;
      })
      .join(" + ");

  const pickOptions = (cat: string) =>
    (guide.categories[cat] ?? [])
      .map((id) => names.get(id) ?? { id, name: id })
      .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div className="ts-dict ts-guide">
      <div className="ts-subfield">
        <span className="ts-subfield-label">Équipement fourni</span>
        <p className="ts-guide-fixed">
          {Object.entries(fixed)
            .map(([id, n]) => `${n > 1 ? `${n} × ` : ""}${label(id)}`)
            .join(", ") || "—"}
        </p>
      </div>

      {groups.map((options, g) => {
        const selected = choice[g];
        const slots = selected === undefined ? [] : slotsOf(options[selected]);
        return (
          <div key={g} className="ts-subfield">
            <span className="ts-subfield-label">
              {options.length > 1 ? `Choix ${g + 1}` : "À choisir"}
            </span>
            {options.length > 1 &&
              options.map((option, o) => (
                <label key={o} className="ts-guide-option">
                  <input
                    type="radio"
                    name={`${name}-group-${g}`}
                    checked={selected === o}
                    onChange={() => {
                      setChoice((c) => c.map((v, i) => (i === g ? o : v)));
                      setPicks((p) => {
                        const next = { ...p };
                        Object.keys(next).forEach((k) => k.startsWith(`${g}.`) && delete next[k]);
                        return next;
                      });
                    }}
                  />
                  <span>{optionText(option)}</span>
                </label>
              ))}
            {options.length === 1 && selected === undefined && choice[g] === undefined && (
              // a single option needs no selection of its own
              <SingleOption onMount={() => setChoice((c) => c.map((v, i) => (i === g ? 0 : v)))} />
            )}
            {slots.map((cat, slot) => (
              <div key={slot} className="ts-guide-pick">
                <Dropdown
                  current_value={picks[`${g}.${slot}`] as never}
                  value_list={pickOptions(cat) as never}
                  onChange={(id: unknown) =>
                    setPicks((p) => ({ ...p, [`${g}.${slot}`]: id as string }))
                  }
                />
              </div>
            ))}
          </div>
        );
      })}

      {validationError && (
        <p className="ts-note ts-note--error" role="alert">
          {validationError}
        </p>
      )}
    </div>
  );
}

function SingleOption({ onMount }: { onMount: () => void }) {
  useEffect(onMount, []); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

export default function StartingEquipmentSetter(props: TypedSetter) {
  const guide = props.type_interface.restrictions.guide as Guide;
  const components = props.components;
  const classId = getPath(components?.[guide.class_template], guide.class_path);
  const background = components?.[guide.background_template];

  if (typeof classId !== "string") {
    return <p className="ts-note">Choisis d'abord ta classe.</p>;
  }
  if (!guide.classes[classId]) {
    return <p className="ts-note">Pas d'équipement de départ défini pour cette classe.</p>;
  }
  const backgroundId = typeof background === "string" ? background : undefined;
  // a new class or background starts the choices again
  return (
    <Guided
      key={`${classId}:${backgroundId ?? ""}`}
      {...props}
      guide={guide}
      classId={classId}
      backgroundId={backgroundId}
    />
  );
}
