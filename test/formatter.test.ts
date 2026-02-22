import { describe, expect, it } from "bun:test";
import { format } from "../src/services/formatter";

describe("format", () => {
	it("joins keywords with hyphens and prefixes type", () => {
		const result = format({
			type: "fix",
			keywords: ["login", "button", "mobile"],
		});
		expect(result).toBe("fix/login-button-mobile");
	});

	it("appends issue number when provided", () => {
		const result = format({
			type: "fix",
			keywords: ["race", "condition", "payment"],
			issueNumber: "456",
		});
		expect(result).toBe("fix/race-condition-payment-456");
	});

	it("uses dash separator when configured", () => {
		const result = format({
			type: "feat",
			keywords: ["dark", "mode"],
			options: { separator: "-" },
		});
		expect(result).toBe("feat-dark-mode");
	});

	it("sanitizes to lowercase", () => {
		const result = format({ type: "fix", keywords: ["API", "Returns", "500"] });
		expect(result).toBe("fix/api-returns-500");
	});

	it("collapses multiple hyphens", () => {
		const result = format({ type: "feat", keywords: ["dark--mode"] });
		expect(result).toBe("feat/dark-mode");
	});

	it("truncates at max length on word boundary", () => {
		const result = format({
			type: "feat",
			keywords: [
				"authentication",
				"middleware",
				"decorator",
				"pattern",
				"refactor",
			],
			options: { maxLength: 30 },
		});
		expect(result.length).toBeLessThanOrEqual(30);
		expect(result).not.toMatch(/-$/);
	});

	it("appends random suffix when enabled", () => {
		const result = format({
			type: "fix",
			keywords: ["login"],
			options: { addRandomSuffix: true },
		});
		expect(result).toMatch(/^fix\/login-[a-z0-9]{4}$/);
	});

	it("does not append suffix when disabled", () => {
		const result = format({
			type: "fix",
			keywords: ["login"],
			options: { addRandomSuffix: false },
		});
		expect(result).toBe("fix/login");
	});

	it("excludes issue number when includeIssueNumber is false", () => {
		const result = format({
			type: "fix",
			keywords: ["login"],
			issueNumber: "123",
			options: { includeIssueNumber: false },
		});
		expect(result).not.toContain("123");
	});

	it("handles empty keywords gracefully", () => {
		const result = format({ type: "feat", keywords: [] });
		expect(result).toBe("feat/unknown");
	});

	it("default options produce no suffix", () => {
		const result = format({ type: "fix", keywords: ["bug"] });
		expect(result).toBe("fix/bug");
	});
});
