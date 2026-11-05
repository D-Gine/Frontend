import { TypedSetter } from "./typed_setter.type";
import { TypeComponents } from "./utils";

export default function ListSetter({
  setter,
  component,
  type_interface,
}: TypedSetter) {
  const { name, metadata } = type_interface;
  const nested = metadata.nested;
  const Component = TypeComponents[nested.type];

  const current: any[] = Array.isArray(component[name]) ? component[name] : [];

  // Nombre d'éléments affichés : metadata.size s'il existe,
  // sinon les valeurs déjà présentes (au moins 1)
  const count = metadata.size ?? Math.max(current.length, 1);
  const items = Array.from({ length: count }, (_, i) => current[i]);

  function updateAt(index: number, value: any) {
    const next = items.slice();
    next[index] = value;
    setter({ ...component, [name]: next });
  }

  if (!Component) {
    return (
      <p className="text-sm italic">Type non supporté : {String(nested.type)}</p>
    );
  }

  const filled = items.filter((v) => v !== undefined && v !== "").length;

  return (
    <div className="flex w-full flex-col gap-3">
      <p className="font-bold">
        {name}
        <span className="ml-2 italic opacity-70">
          ({filled}/{count})
        </span>
      </p>

      <ul className="flex flex-col gap-3">
        {items.map((value, i) => (
          <li
            key={`list-${name}-${i}`}
            className="flex items-center gap-3 rounded-sm border border-[rgba(100,80,45,0.3)] bg-[rgba(6,4,2,0.4)] p-3"
          >
            <span className="font-cinzel flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[rgba(160,120,48,0.5)] text-[11px] text-[#c9a35a]">
              {i + 1}
            </span>
            <div className="min-w-0 flex-1">
              <Component
                component={{ [nested.name]: value }}
                setter={(data: any) => updateAt(i, data[nested.name])}
                type_interface={nested}
              />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}