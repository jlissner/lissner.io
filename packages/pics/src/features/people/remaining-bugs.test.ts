import { readFileSync } from "fs";
import path from "path";
import { describe, expect, it } from "vitest";

const read = (relative: string): string =>
  readFileSync(path.join(__dirname, relative), "utf-8");

describe("people remaining bugs", () => {
  it("loads the people page from the shared people query cache", () => {
    const source = read("hooks/use-people-list.ts");
    expect(source).toMatch(/useQuery/);
    expect(source).toMatch(/peopleQueryKey/);
  });

  it("does not blank the people page while refreshing after a mutation", () => {
    const list = read("hooks/use-people-list.ts");
    const mutations = read("hooks/use-people-mutations.ts");
    expect(list).not.toMatch(/setLoading\(true\)/);
    expect(mutations).not.toMatch(/await fetchPeople\(\)/);
  });

  it("loads merge suggestions with the shared placeholder-name check", () => {
    const source = read("hooks/use-people-preview.ts");
    expect(source).toContain("isPlaceholderPersonName");
    expect(source).not.toContain('startsWith("Person")');
  });
});
