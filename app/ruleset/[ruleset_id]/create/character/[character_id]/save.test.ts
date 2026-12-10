import {
  buildNodeValues,
  createThrottledSaver,
  SAVE_COOLDOWN_MS,
  saveCharacter,
} from "./save";
import type { nodeList } from "./node_type";

describe("buildNodeValues", () => {
  it("maps node_id to raw value and omits undefined values", () => {
    const nodes: nodeList = {
      n1: {
        type_id: "t1",
        comp_id: "c1",
        name: "Name",
        last: false,
        next: null,
        comp: { Name: "Aragorn" },
        component_types: [{ type_id: "t1", base: "string", name: "Name" }],
      },
      n2: {
        type_id: "t2",
        comp_id: "c2",
        name: "Level",
        last: true,
        next: null,
        comp: {},
        component_types: [{ type_id: "t2", base: "number", name: "Level" }],
      },
    };

    expect(buildNodeValues(nodes)).toEqual({ n1: "Aragorn" });
  });
});

describe("createThrottledSaver", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("saves immediately on first change, throttles for 2s, then saves once more if changed during cooldown", () => {
    const saveFn = jest.fn();
    const saver = createThrottledSaver<number>(saveFn, SAVE_COOLDOWN_MS);

    saver.trigger(1);
    expect(saveFn).toHaveBeenCalledTimes(1);
    expect(saveFn).toHaveBeenLastCalledWith(1);

    jest.advanceTimersByTime(500);
    saver.trigger(2);
    jest.advanceTimersByTime(500);
    saver.trigger(3);
    expect(saveFn).toHaveBeenCalledTimes(1);

    jest.advanceTimersByTime(1000);
    expect(saveFn).toHaveBeenCalledTimes(2);
    expect(saveFn).toHaveBeenLastCalledWith(3);

    jest.advanceTimersByTime(2000);
    expect(saveFn).toHaveBeenCalledTimes(2);
  });

  it("does not save again after cooldown if nothing changed during the timer", () => {
    const saveFn = jest.fn();
    const saver = createThrottledSaver<string>(saveFn, SAVE_COOLDOWN_MS);

    saver.trigger("a");
    expect(saveFn).toHaveBeenCalledTimes(1);

    jest.advanceTimersByTime(SAVE_COOLDOWN_MS);
    expect(saveFn).toHaveBeenCalledTimes(1);
  });

  it("cancels pending trailing save when cancel is called", () => {
    const saveFn = jest.fn();
    const saver = createThrottledSaver<string>(saveFn, SAVE_COOLDOWN_MS);

    saver.trigger("a");
    saver.trigger("b");
    saver.cancel();

    jest.advanceTimersByTime(SAVE_COOLDOWN_MS);
    expect(saveFn).toHaveBeenCalledTimes(1);
  });
});

describe("saveCharacter", () => {
  it("sends PUT with name, description, and node_values", async () => {
    const fetchMock = jest.fn().mockResolvedValue({ ok: true, status: 200 });
    global.fetch = fetchMock as unknown as typeof fetch;

    const nodes: nodeList = {
      n1: {
        type_id: "t1",
        comp_id: "c1",
        name: "Name",
        last: false,
        next: null,
        comp: { Name: "Lyra" },
        component_types: [{ type_id: "t1", base: "string", name: "Name" }],
      },
    };

    const ok = await saveCharacter("rs-1", "char-1", "Lyra", nodes);
    expect(ok).toBe(true);
    expect(fetchMock).toHaveBeenCalledWith("/api/rs-1/character/char-1/save", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Lyra",
        description: "empty description",
        node_values: { n1: "Lyra" },
      }),
    });
  });
});
