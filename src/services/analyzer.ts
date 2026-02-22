import nlp from "compromise";
import { removeStopwords } from "stopword";
import {
	DOMAIN_WORDS,
	FALLBACK_KEYWORDS,
	NEGATIVE_SIGNALS,
	STOPWORDS,
	STRONG_VERBS,
	TECH_KEYWORDS,
	TYPE_ONLY_WORDS,
	VERB_TO_COMMIT_TYPE,
} from "./keywords";
import type { AnalyzerOptions, AnalyzerResult } from "./types";

export function analyze(
	summary: string,
	options?: AnalyzerOptions,
): AnalyzerResult {
	const maxKeywords = options?.maxKeywords ?? 5;
	const doc = nlp(summary);

	return {
		type: detectCommitType(doc, summary),
		keywords: extractKeywords(doc, summary, maxKeywords),
	};
}

// ── Type detection ──────────────────────────────────────────────────────────

function hasNegativeSignal(words: string[]): boolean {
	return words.some((w) => NEGATIVE_SIGNALS.has(w.replace(/[^a-z]/g, "")));
}

function detectCommitType(
	doc: ReturnType<typeof nlp>,
	summary: string,
): string {
	const summaryWords = summary.toLowerCase().split(/\s+/);
	const hasNegative = hasNegativeSignal(summaryWords);

	// 0. Check if the first sentence is clearly about a problem — strong fix signal
	const firstSentence = summary.split(/[.!?]/)[0].toLowerCase();
	const firstWords = firstSentence.split(/\s+/);
	if (hasNegativeSignal(firstWords)) {
		for (const word of firstWords) {
			const clean = word.replace(/[^a-z]/g, "");
			if (!clean) continue;
			const commitType = FALLBACK_KEYWORDS.get(clean);
			if (commitType === "fix") return "fix";
		}
	}

	// 1. Verb-based detection via NLP (most reliable)
	const verbPhrases: string[] = doc.verbs().toInfinitive().out("array");
	for (const phrase of verbPhrases) {
		const words = phrase.toLowerCase().split(/\s+/);
		for (const word of words) {
			const commitType = VERB_TO_COMMIT_TYPE.get(word);
			if (commitType) {
				return maybeOverrideToFix(commitType, hasNegative, word);
			}
		}
	}

	// 2. Raw word scan for verb matches
	for (const word of summaryWords) {
		const clean = word.replace(/[^a-z]/g, "");
		if (!clean) continue;
		const commitType = VERB_TO_COMMIT_TYPE.get(clean);
		if (commitType) {
			return maybeOverrideToFix(commitType, hasNegative, clean);
		}
	}

	// 3. Fallback keywords (contextual signals like "bug", "crash", "slow")
	for (const word of summaryWords) {
		const clean = word.replace(/[^a-z]/g, "");
		if (!clean) continue;
		const commitType = FALLBACK_KEYWORDS.get(clean);
		if (commitType) return commitType;
	}

	// 4. Negative signals with no other match → fix
	if (hasNegative) return "fix";

	return "feat";
}

/**
 * Override to "fix" when negative signals present, unless the type is intentional.
 * Strong verbs (integrate, implement, create, etc.) are never overridden — they
 * indicate the developer explicitly wants to build/add something, even if the
 * description mentions errors or failures as context.
 */
function maybeOverrideToFix(
	commitType: string,
	hasNegative: boolean,
	verb: string,
): string {
	if (
		hasNegative &&
		commitType !== "fix" &&
		commitType !== "chore" &&
		commitType !== "refactor" &&
		commitType !== "perf" &&
		!STRONG_VERBS.has(verb)
	) {
		return "fix";
	}
	return commitType;
}

// ── Keyword extraction ──────────────────────────────────────────────────────

function cleanWord(word: string): string {
	return word
		.replace(/^[^a-z0-9]+/i, "")
		.replace(/[^a-z0-9]+$/i, "")
		.toLowerCase();
}

function extractKeywords(
	doc: ReturnType<typeof nlp>,
	summary: string,
	maxKeywords: number,
): string[] {
	const nounSet = buildNounSet(doc);

	const allWords = summary.toLowerCase().split(/\s+/);
	const cleanedWords = allWords.map(cleanWord).filter((w) => w.length > 0);
	const afterStopwords = removeStopwords(cleanedWords);

	const verbWords = new Set(VERB_TO_COMMIT_TYPE.keys());
	const filteredWords = afterStopwords.filter(
		(w: string) =>
			w.length > 1 &&
			!STOPWORDS.has(w) &&
			!verbWords.has(w) &&
			!TYPE_ONLY_WORDS.has(w) &&
			!/^\d+$/.test(w) &&
			!/^\d+[a-z]+$/i.test(w) &&
			!/^\d+\.\d/.test(w),
	);

	const positionMap = buildPositionMap(cleanedWords);
	const scored = scoreWords(filteredWords, nounSet, positionMap);

	scored.sort((a, b) => {
		if (b.score !== a.score) return b.score - a.score;
		return a.position - b.position;
	});

	const topN = scored.slice(0, maxKeywords);
	topN.sort((a, b) => a.position - b.position);

	return topN.map((item) => item.word);
}

function buildNounSet(doc: ReturnType<typeof nlp>): Set<string> {
	const nounPhrases: string[] = doc.nouns().toSingular().out("array");
	const nounSet = new Set<string>();
	for (const phrase of nounPhrases) {
		for (const word of phrase.toLowerCase().split(/\s+/)) {
			const clean = cleanWord(word);
			if (clean.length > 1) nounSet.add(clean);
		}
	}
	return nounSet;
}

function buildPositionMap(words: string[]): Map<string, number> {
	const map = new Map<string, number>();
	for (let i = 0; i < words.length; i++) {
		const w = words[i];
		if (w && !map.has(w)) {
			map.set(w, i);
		}
	}
	return map;
}

function scoreWords(
	words: string[],
	nounSet: Set<string>,
	positionMap: Map<string, number>,
): Array<{ word: string; score: number; position: number }> {
	const seen = new Set<string>();
	const scored: Array<{ word: string; score: number; position: number }> = [];

	for (const word of words) {
		if (seen.has(word)) continue;
		seen.add(word);

		let score = 50;
		if (TECH_KEYWORDS.has(word)) {
			score = 1000;
		} else if (DOMAIN_WORDS.has(word)) {
			score = 500;
		} else if (nounSet.has(word)) {
			score = 100;
		}

		scored.push({ word, score, position: positionMap.get(word) ?? 0 });
	}

	return scored;
}
