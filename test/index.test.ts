import { describe, expect, it } from "bun:test";
import { BranchNameGenerator, generateBranchName } from "../src/index";

describe("generateBranchName", () => {
	it("generates a branch name from simple input", () => {
		const result = generateBranchName("fix the login button on mobile", {
			addRandomSuffix: false,
		});
		expect(result).toMatch(/^fix\//);
		expect(result).toContain("login");
	});

	it("generates feat for add descriptions", () => {
		const result = generateBranchName("Add dark mode support", {
			addRandomSuffix: false,
		});
		expect(result).toMatch(/^feat\//);
		expect(result).toContain("dark");
	});

	it("extracts issue number", () => {
		const result = generateBranchName(
			"Issue #456: Race condition in payment processing",
			{ addRandomSuffix: false },
		);
		expect(result).toContain("456");
	});

	it("handles conversational input", () => {
		const result = generateBranchName(
			"hey can you add dark mode to the settings page?",
			{ addRandomSuffix: false },
		);
		expect(result).toMatch(/^feat\//);
	});

	it("truncates noisy input with stack traces", () => {
		const input =
			"App crashes on checkout\n    at processPayment (src/payment.ts:147:12)";
		const result = generateBranchName(input, { addRandomSuffix: false });
		expect(result).toMatch(/^fix\//);
		expect(result.length).toBeLessThanOrEqual(50);
	});

	it("respects maxLength option", () => {
		const result = generateBranchName(
			"implement a comprehensive authentication system with OAuth2 and SAML support",
			{ maxLength: 30, addRandomSuffix: false },
		);
		expect(result.length).toBeLessThanOrEqual(30);
	});

	it("uses dash separator when configured", () => {
		const result = generateBranchName("fix the login bug", {
			separator: "-",
			addRandomSuffix: false,
		});
		expect(result).toMatch(/^fix-/);
	});

	it("does not duplicate conventional commit type in dash-separated names", () => {
		const result = generateBranchName("feat: open file links in task editor", {
			separator: "-",
			addRandomSuffix: false,
		});
		expect(result).toBe("feat-open-file-links-editor");
	});

	it("uses explicit conventional commit type instead of inferred type", () => {
		const result = generateBranchName("docs: update README", {
			separator: "-",
			addRandomSuffix: false,
		});
		expect(result).toBe("docs-readme");
	});

	it("does not duplicate loose slash-delimited conventional types", () => {
		const result = generateBranchName("Feat/manual rr calibration", {
			separator: "-",
			addRandomSuffix: false,
		});
		expect(result).toBe("feat-manual-rr-calibration");
	});

	it("does not duplicate repeated type from conventional commit subject", () => {
		const result = generateBranchName("fix: fix-proxy-route-order", {
			separator: "-",
			addRandomSuffix: false,
		});
		expect(result).toBe("fix-proxy-route-order");
	});

	it("returns feat/unknown for empty input", () => {
		const result = generateBranchName("", { addRandomSuffix: false });
		expect(result).toBe("feat/unknown");
	});
});

describe("BranchNameGenerator", () => {
	it("returns full result object", () => {
		const gen = new BranchNameGenerator({ addRandomSuffix: false });
		const result = gen.generate("fix the login button on mobile");
		expect(result.type).toBe("fix");
		expect(result.keywords.length).toBeGreaterThan(0);
		expect(result.name).toMatch(/^fix\//);
	});

	it("preserves issue number in result", () => {
		const gen = new BranchNameGenerator({ addRandomSuffix: false });
		const result = gen.generate("#734 - API returns 500 for invalid input");
		expect(result.issueNumber).toBe("734");
	});

	it("uses constructor options", () => {
		const gen = new BranchNameGenerator({
			maxLength: 25,
			separator: "-",
			addRandomSuffix: false,
		});
		const result = gen.generate("implement a big feature with many keywords");
		expect(result.name.length).toBeLessThanOrEqual(25);
		expect(result.name).toMatch(/^feat-/);
	});
});
