import { describe, expect, it } from "bun:test";
import { preprocess } from "../src/services/preprocessor";

describe("preprocess", () => {
	describe("structured title extraction", () => {
		it("extracts from issue format with number", () => {
			const result = preprocess(
				"Issue #456: Race condition in payment processing",
			);
			expect(result.summary).toBe("Race condition in payment processing");
			expect(result.issueNumber).toBe("456");
		});

		it("extracts from GitHub issue shorthand", () => {
			const result = preprocess("#734 - API returns 500 for invalid input");
			expect(result.summary).toBe("API returns 500 for invalid input");
			expect(result.issueNumber).toBe("734");
		});

		it("extracts from bold title", () => {
			const result = preprocess("**Feature Request: Export to CSV**");
			expect(result.summary).toBe("Export to CSV");
		});

		it("extracts from markdown heading with Title field", () => {
			const result = preprocess(
				"## Bug Report\nTitle: Mobile responsive layout broken on product pages",
			);
			expect(result.summary).toBe(
				"Mobile responsive layout broken on product pages",
			);
		});

		it("extracts conventional commit type and strips it from summary", () => {
			const result = preprocess("feat: open file links in task editor");
			expect(result.summary).toBe("open file links in task editor");
			expect(result.explicitType).toBe("feat");
		});

		it("preserves conventional commit scope as summary context", () => {
			const result = preprocess("fix(terminal): prevent stale font rendering");
			expect(result.summary).toBe("terminal prevent stale font rendering");
			expect(result.explicitType).toBe("fix");
		});

		it("extracts conventional commit type with loose colon spacing", () => {
			const result = preprocess("feat : add terminal font size setting");
			expect(result.summary).toBe("add terminal font size setting");
			expect(result.explicitType).toBe("feat");
		});

		it("extracts loose slash-delimited conventional type", () => {
			const result = preprocess("Feat/manual rr calibration");
			expect(result.summary).toBe("manual rr calibration");
			expect(result.explicitType).toBe("feat");
		});

		it("extracts loose slash-delimited scoped conventional type", () => {
			const result = preprocess("feat(app-store)/added dzylo to the app store");
			expect(result.summary).toBe("app store added dzylo to the app store");
			expect(result.explicitType).toBe("feat");
		});

		it("normalizes multiline conventional commit subjects", () => {
			const result = preprocess(
				"feat: instant PR detection when created via\nCLI",
			);
			expect(result.summary).toBe("instant PR detection when created via CLI");
			expect(result.explicitType).toBe("feat");
		});

		it("strips repeated type from conventional commit subject", () => {
			const result = preprocess("fix: fix-proxy-route-order");
			expect(result.summary).toBe("proxy-route-order");
			expect(result.explicitType).toBe("fix");
		});

		it("does not strip repeated type embedded in a subject word", () => {
			const result = preprocess("fix: fixture loading");
			expect(result.summary).toBe("fixture loading");
			expect(result.explicitType).toBe("fix");
		});

		it("ignores unsupported prefix-like titles", () => {
			const result = preprocess("wip: automations");
			expect(result.summary).toBe("wip: automations");
			expect(result.explicitType).toBeUndefined();
		});
	});

	describe("noise truncation", () => {
		it("truncates at code fences", () => {
			const input = "Fix the payment bug\n```\nconst x = 1;\n```";
			expect(preprocess(input).summary).toBe("Fix the payment bug");
		});

		it("truncates at stack traces", () => {
			const input =
				"App crashes on checkout\n    at processPayment (src/payment.ts:147:12)";
			expect(preprocess(input).summary).toBe("App crashes on checkout");
		});

		it("truncates at log lines with timestamps", () => {
			const input =
				"Database connection issues\n[2026-02-20T14:23:11.233Z] ERROR: pool exhausted";
			expect(preprocess(input).summary).toBe("Database connection issues");
		});

		it("truncates at structured sections", () => {
			const input =
				"Users can't login\n\nSteps to reproduce:\n1. Go to login page";
			expect(preprocess(input).summary).toBe("Users can't login");
		});

		it("truncates at Acceptance Criteria", () => {
			const input =
				"Add CSV export feature\n\nAcceptance Criteria:\n- [ ] Add button";
			expect(preprocess(input).summary).toBe("Add CSV export feature");
		});
	});

	describe("first sentence fallback", () => {
		it("takes first sentence from plain text", () => {
			expect(preprocess("Fix the login button on mobile").summary).toBe(
				"Fix the login button on mobile",
			);
		});

		it("caps at ~200 chars", () => {
			const long = "A".repeat(300);
			expect(preprocess(long).summary.length).toBeLessThanOrEqual(200);
		});

		it("splits on period - takes first 2 sentences", () => {
			const result = preprocess(
				"Fix the login bug. Then update the tests. And refactor.",
			);
			expect(result.summary).toBe("Fix the login bug. Then update the tests.");
		});

		it("splits on double newline", () => {
			const result = preprocess(
				"Fix the login bug\n\nMore details here about the context",
			);
			expect(result.summary).toBe("Fix the login bug");
		});
	});

	describe("edge cases", () => {
		it("returns empty for empty input", () => {
			expect(preprocess("").summary).toBe("");
		});

		it("trims whitespace", () => {
			expect(preprocess("  Fix the bug  ").summary).toBe("Fix the bug");
		});

		it("extracts issue number from body text", () => {
			const result = preprocess(
				"Cart total calculation is wrong. See issue #234.",
			);
			expect(result.issueNumber).toBe("234");
		});
	});
});
