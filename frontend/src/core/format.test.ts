import { compactMoney, money, shortDate } from "./format";

describe("format", () => {
  it("formats whole dollars", () => {
    expect(money(1234567)).toBe("$1,234,567");
  });
  it("compacts large amounts", () => {
    expect(compactMoney(1_260_000)).toBe("$1.26M");
    expect(compactMoney(2_000_000)).toBe("$2M");
    expect(compactMoney(142_400)).toBe("$142k");
    expect(compactMoney(900)).toBe("$900");
  });
  it("formats dates without timezone shifts", () => {
    expect(shortDate("2026-01-01")).toBe("Jan 1, 2026");
    expect(shortDate(null)).toBe("—");
  });
});
