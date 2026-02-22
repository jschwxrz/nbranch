import { describe, expect, it } from "bun:test";
import { BranchNameGenerator } from "../src/index";

const generator = new BranchNameGenerator({ addRandomSuffix: false });

describe("integration: test-cases.json", () => {
	it("fix the login button on mobile → fix/...", () => {
		const result = generator.generate("fix the login button on mobile");
		expect(result.type).toBe("fix");
		expect(result.name).toMatch(/^fix\//);
	});

	it("Add dark mode support → feat/...", () => {
		expect(generator.generate("Add dark mode support").type).toBe("feat");
	});

	it("Refactor the authentication middleware → refactor/...", () => {
		expect(
			generator.generate("Refactor the authentication middleware").type,
		).toBe("refactor");
	});

	it("mobile menu is broken → fix/...", () => {
		expect(generator.generate("mobile menu is broken").type).toBe("fix");
	});

	it("Can we discuss caching strategy → discuss/...", () => {
		expect(
			generator.generate("Can we discuss caching strategy before I start?")
				.type,
		).toBe("discuss");
	});

	it("Issue #456 extracts issue number", () => {
		const result = generator.generate(
			"Issue #456: Race condition in payment processing",
		);
		expect(result.issueNumber).toBe("456");
		expect(result.name).toContain("456");
	});
});
