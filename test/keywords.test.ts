import { describe, expect, it } from "bun:test";
import {
	DOMAIN_WORDS,
	FALLBACK_KEYWORDS,
	NEGATIVE_SIGNALS,
	STOPWORDS,
	STRONG_VERBS,
	TECH_KEYWORDS,
	TYPE_ONLY_WORDS,
	VERB_TO_COMMIT_TYPE,
} from "../src/services/keywords";

describe("keywords", () => {
	it("exports TECH_KEYWORDS as a Set", () => {
		expect(TECH_KEYWORDS).toBeInstanceOf(Set);
		expect(TECH_KEYWORDS.size).toBeGreaterThan(0);
	});

	it("exports DOMAIN_WORDS as a Set", () => {
		expect(DOMAIN_WORDS).toBeInstanceOf(Set);
		expect(DOMAIN_WORDS.size).toBeGreaterThan(0);
	});

	it("exports VERB_TO_COMMIT_TYPE covering all commit types", () => {
		const types = new Set(VERB_TO_COMMIT_TYPE.values());
		for (const t of [
			"fix",
			"feat",
			"refactor",
			"perf",
			"test",
			"docs",
			"chore",
			"ci",
			"discuss",
		]) {
			expect(types.has(t)).toBe(true);
		}
	});

	it("exports FALLBACK_KEYWORDS as a Map", () => {
		expect(FALLBACK_KEYWORDS).toBeInstanceOf(Map);
		expect(FALLBACK_KEYWORDS.size).toBeGreaterThan(0);
	});

	it("exports STOPWORDS as a Set", () => {
		expect(STOPWORDS).toBeInstanceOf(Set);
		expect(STOPWORDS.size).toBeGreaterThan(0);
	});

	it("exports NEGATIVE_SIGNALS as a Set", () => {
		expect(NEGATIVE_SIGNALS).toBeInstanceOf(Set);
		expect(NEGATIVE_SIGNALS.size).toBeGreaterThan(0);
	});

	it("exports TYPE_ONLY_WORDS as a Set", () => {
		expect(TYPE_ONLY_WORDS).toBeInstanceOf(Set);
		expect(TYPE_ONLY_WORDS.size).toBeGreaterThan(0);
	});

	it("exports STRONG_VERBS as a Set", () => {
		expect(STRONG_VERBS).toBeInstanceOf(Set);
		expect(STRONG_VERBS.size).toBeGreaterThan(0);
	});

	it("STRONG_VERBS are a subset of VERB_TO_COMMIT_TYPE keys", () => {
		for (const verb of STRONG_VERBS) {
			expect(VERB_TO_COMMIT_TYPE.has(verb)).toBe(true);
		}
	});
});
