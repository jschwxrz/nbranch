import { describe, expect, it } from "bun:test";
import { analyze } from "../src/services/analyzer";

describe("analyze", () => {
	describe("commit type detection", () => {
		it("detects fix from verb", () => {
			expect(analyze("fix the login button on mobile").type).toBe("fix");
		});
		it("detects feat from add verb", () => {
			expect(analyze("add dark mode support").type).toBe("feat");
		});
		it("detects refactor", () => {
			expect(analyze("refactor the authentication middleware").type).toBe(
				"refactor",
			);
		});
		it("detects perf from optimize", () => {
			expect(analyze("optimize the SQL queries in the dashboard").type).toBe(
				"perf",
			);
		});
		it("detects discuss from brainstorm", () => {
			expect(
				analyze("brainstorm the database schema for multi-tenant").type,
			).toBe("discuss");
		});
		it("detects chore from update", () => {
			expect(analyze("update all dependencies to latest versions").type).toBe(
				"chore",
			);
		});
		it("detects docs", () => {
			expect(analyze("document the API endpoints").type).toBe("docs");
		});
	});

	describe("fallback commit type detection", () => {
		it("detects fix from 'broken' keyword", () => {
			expect(analyze("mobile menu is broken").type).toBe("fix");
		});
		it("detects perf from 'slow' keyword", () => {
			expect(analyze("homepage is slow on mobile").type).toBe("perf");
		});
		it("defaults to feat when nothing matches", () => {
			expect(analyze("dark mode support").type).toBe("feat");
		});
	});

	describe("keyword extraction", () => {
		it("extracts meaningful nouns", () => {
			const result = analyze("fix the login button on mobile");
			expect(result.keywords).toContain("login");
			expect(result.keywords).toContain("mobile");
		});
		it("prioritizes tech keywords", () => {
			const result = analyze("add Redis caching to the GraphQL API");
			expect(result.keywords).toContain("redis");
			expect(result.keywords).toContain("graphql");
		});
		it("filters out stopwords", () => {
			const result = analyze("hey can you add dark mode to the settings page");
			expect(result.keywords).not.toContain("hey");
			expect(result.keywords).not.toContain("can");
			expect(result.keywords).not.toContain("you");
			expect(result.keywords).not.toContain("the");
		});
		it("limits to maxKeywords", () => {
			const result = analyze(
				"implement rate limiting middleware using token bucket algorithm for API endpoints",
				{ maxKeywords: 3 },
			);
			expect(result.keywords.length).toBeLessThanOrEqual(3);
		});
		it("preserves original word order", () => {
			const result = analyze("fix the login button on mobile");
			const loginIdx = result.keywords.indexOf("login");
			const mobileIdx = result.keywords.indexOf("mobile");
			if (loginIdx !== -1 && mobileIdx !== -1) {
				expect(loginIdx).toBeLessThan(mobileIdx);
			}
		});
	});
});
