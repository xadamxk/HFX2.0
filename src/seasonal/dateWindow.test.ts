import { annualWindow, isInWindow } from "./dateWindow";
import { activeHoliday, HOLIDAYS } from "./holidays";

// Local time, as the feature uses
const at = (year: number, month: number, day: number, h = 0, m = 0, s = 0) =>
  new Date(year, month - 1, day, h, m, s);

describe("isInWindow", () => {
  const christmas = HOLIDAYS.find((holiday) => holiday.id === "christmas")!;

  it.each([
    [at(2026, 12, 17, 23, 59, 59), false],
    [at(2026, 12, 18), true],
    [at(2026, 12, 25, 12), true],
    [at(2026, 12, 26, 23, 59, 59), true],
    [at(2026, 12, 27), false],
    [at(2027, 1, 1), false],
    [at(2027, 7, 4), false],
  ])("Christmas window at %s is %s", (now, expected) => {
    expect(isInWindow(christmas.window, now)).toBe(expected);
  });

  describe("a window that wraps into the next year", () => {
    const newYear = annualWindow({ month: 12, day: 28 }, { month: 1, day: 2 });

    it.each([
      [at(2026, 12, 27, 23, 59), false],
      [at(2026, 12, 28), true],
      [at(2026, 12, 31, 23, 59), true],
      [at(2027, 1, 1), true],
      [at(2027, 1, 2, 23, 59), true],
      [at(2027, 1, 3), false],
    ])("at %s is %s", (now, expected) => {
      expect(isInWindow(newYear, now)).toBe(expected);
    });
  });

  it("handles a Feb 29 end in a non-leap year", () => {
    const leap = annualWindow({ month: 2, day: 28 }, { month: 2, day: 29 });
    expect(isInWindow(leap, at(2027, 2, 28))).toBe(true);
    expect(isInWindow(leap, at(2027, 3, 2))).toBe(false);
  });

  it("uses the window for the year asked for", () => {
    const moving = (year: number) =>
      year === 2027
        ? { start: { month: 4, day: 1 }, end: { month: 4, day: 2 } }
        : { start: { month: 4, day: 10 }, end: { month: 4, day: 11 } };
    expect(isInWindow(moving, at(2027, 4, 1))).toBe(true);
    expect(isInWindow(moving, at(2026, 4, 1))).toBe(false);
    expect(isInWindow(moving, at(2026, 4, 10))).toBe(true);
  });
});

describe("activeHoliday", () => {
  it("returns Christmas in its window and nothing in July", () => {
    expect(activeHoliday(at(2026, 12, 20))?.id).toBe("christmas");
    expect(activeHoliday(at(2026, 7, 1))).toBeUndefined();
  });

  it.each([
    [at(2026, 12, 27), undefined],
    [at(2026, 12, 30, 23, 59), undefined],
    [at(2026, 12, 31), "newYear"],
    [at(2027, 1, 1, 23, 59), "newYear"],
    [at(2027, 1, 2), undefined],
    [at(2027, 2, 11, 23, 59), undefined],
    [at(2027, 2, 12), "valentines"],
    [at(2027, 2, 14, 23, 59), "valentines"],
    [at(2027, 2, 15), undefined],
  ])("at %s the holiday is %s", (now, id) => {
    expect(activeHoliday(now)?.id).toBe(id);
  });

  it("returns the first listed holiday when windows overlap", () => {
    const apply = () => undefined;
    const holidays = [
      {
        id: "a",
        name: "A",
        window: annualWindow({ month: 1, day: 1 }, { month: 1, day: 5 }),
        apply,
      },
      {
        id: "b",
        name: "B",
        window: annualWindow({ month: 1, day: 3 }, { month: 1, day: 9 }),
        apply,
      },
    ];
    expect(activeHoliday(at(2027, 1, 4), holidays)?.id).toBe("a");
    expect(activeHoliday(at(2027, 1, 7), holidays)?.id).toBe("b");
  });
});
