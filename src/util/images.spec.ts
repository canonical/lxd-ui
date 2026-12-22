import { imageAliasPost } from "./images";

describe("imageAliasPost", () => {
  it.each([
    { input: "", expected: [] },
    { input: "   ", expected: [] },
    { input: " , ,", expected: [] },
    { input: "a", expected: ["a"] },
    { input: " a ", expected: ["a"] },
    { input: "a, b", expected: ["a", "b"] },
    { input: "a,", expected: ["a"] },
    { input: ",a,,b", expected: ["a", "b"] },
    { input: "a, a,b,a ", expected: ["a", "b"] },
    { input: "a,A", expected: ["a", "A"] },
    { input: "my image", expected: ["my image"] },
  ])("turns $input into $expected", ({ input, expected }) => {
    expect(imageAliasPost(input)).toEqual(expected.map((name) => ({ name })));
  });
});
