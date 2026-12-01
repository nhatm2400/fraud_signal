import { initial, reduce } from "./flow";
test("normal passes and task stops for every answer", () => {
  expect(reduce(initial("normal"), { type: "next" }).step).toBe("pay");
  for (const value of [
    "buy",
    "deposit",
    "task",
    "gov",
    "family",
    "self",
    "skip",
  ] as const) {
    const s = reduce(reduce(initial("task"), { type: "next" }), {
      type: "answer",
      value,
    });
    expect(s.step).toBe("stop");
    expect(reduce(s, { type: "proceed" }).step).toBe("stop");
  }
});
test("deposit requires verification and notification skips asking", () => {
  let s = reduce(reduce(initial("deposit"), { type: "next" }), {
    type: "answer",
    value: "deposit",
  });
  expect(s.caution).toBe(true);
  expect(reduce(s, { type: "confirm" }).step).toBe("pay");
  s = reduce(s, { type: "verify", value: true });
  expect(reduce(s, { type: "confirm" }).step).toBe("otp");
  expect(
    reduce(reduce(initial("notification"), { type: "next" }), { type: "next" })
      .step,
  ).toBe("stop");
});
test("countdown unlocks proceed, paste does not reset it, and reset clears consent", () => {
  let s = reduce(reduce(initial("task"), { type: "next" }), {
    type: "answer",
    value: "task",
  });
  s = reduce(s, { type: "tick" });
  expect(reduce(s, { type: "paste" }).countdown).toBe(4);
  for (let i = 0; i < 4; i++) s = reduce(s, { type: "tick" });
  expect(reduce(s, { type: "proceed" })).toMatchObject({
    step: "pay",
    warned: true,
  });
  s = reduce(reduce(s, { type: "cancel" }), { type: "toggle", level: 2 });
  expect(s).toMatchObject({ m1: true, m2: true });
  expect(reduce(s, { type: "start", scenario: "normal" })).toEqual(
    initial("normal"),
  );
});
test("invalid actions cannot bypass payment, and family back preserves countdown", () => {
  const s = initial("task");
  for (const type of ["proceed", "otp", "confirm", "tick"] as const)
    expect(reduce(s, { type })).toBe(s);
  const stop = reduce(reduce(s, { type: "next" }), {
    type: "answer",
    value: "self",
  });
  const family = reduce(stop, { type: "family" });
  expect(reduce(family, { type: "back" })).toEqual(stop);
});
