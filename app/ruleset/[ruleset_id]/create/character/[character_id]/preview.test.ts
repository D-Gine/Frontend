import { fillNodeValue, node } from "./node_type";
import { extractStaticValues, readCharacter } from "./preview";

const makeNode = (overrides: Partial<node> = {}): node => ({
  type_id: "t1",
  comp_id: "c1",
  name: "Step",
  last: false,
  next: null,
  comp: {},
  component_types: [{ type_id: "t1", base: "string", name: "Race" }],
  ...overrides,
});

describe("fillNodeValue", () => {
  it("fills single-type node using its type name key", () => {
    const filled = fillNodeValue(makeNode(), "Elf");
    expect(filled.comp).toEqual({ Race: "Elf" });
  });

  it("fills multi-type/object node directly when val is an object", () => {
    const n = makeNode({
      component_types: [
        { type_id: "t1", base: "number", name: "Str" },
        { type_id: "t2", base: "number", name: "Dex" },
      ],
    });
    const filled = fillNodeValue(n, { Str: 14, Dex: 16 });
    expect(filled.comp).toEqual({ Str: 14, Dex: 16 });
  });

  it("leaves node unchanged when value is undefined or null", () => {
    const n = makeNode();
    expect(fillNodeValue(n, undefined)).toBe(n);
    expect(fillNodeValue(n, null)).toBe(n);
  });
});

describe("extractStaticValues", () => {
  it("extracts component_id -> value from static_components", () => {
    const map = extractStaticValues({
      comp_name: { name: "Name", value: "Gandalf", type: { base: "string" } },
      comp_level: { name: "Level", value: 5, type: { base: "number" } },
      comp_empty: { name: "Empty", value: null, type: { base: "string" } },
    });

    expect(map).toEqual({
      comp_name: "Gandalf",
      comp_level: 5,
    });
  });

  it("returns empty object for invalid input", () => {
    expect(extractStaticValues(null)).toEqual({});
    expect(extractStaticValues(undefined)).toEqual({});
  });
});

describe("readCharacter", () => {
  it("fetches character and returns staticValues and dynamicComponents", async () => {
    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        id: "char-1",
        name: "Gandalf",
        description: "",
        components: {
          static_components: {
            comp_race: { name: "Race", value: "Maia", type: {} },
          },
          dynamic_components: {
            comp_hp: { name: "HP", value: 42, type: {} },
          },
        },
      }),
    });
    global.fetch = fetchMock as unknown as typeof fetch;

    const loaded = await readCharacter("rs-1", "char-1");
    expect(fetchMock).toHaveBeenCalledWith("/api/rs-1/character/char-1", {
      cache: "no-store",
    });
    expect(loaded).toEqual({
      staticValues: { comp_race: "Maia" },
      dynamicComponents: { comp_hp: { name: "HP", value: 42, type: {} } },
    });
  });
});
