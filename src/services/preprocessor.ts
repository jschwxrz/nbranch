import { CONVENTIONAL_COMMIT_TYPES } from "./keywords";
import type { PreprocessResult } from "./types";

const NOISE_PATTERNS = [
	/^```/m,
	/^\s+at\s+\S+\s+\(/m,
	/^goroutine\s/m,
	/^Thread\s+\d+\s+Crashed/m,
	/^\[(?:ERROR|WARN)\]/m,
	/^\[\d{4}-\d{2}-\d{2}T/m,
	/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/m,
	/^Error:/m,
	/^Steps to reproduce/im,
	/^Acceptance Criteria/im,
	/^Current behavior/im,
	/^Expected/im,
	/^Actual/im,
	/^Priority:/im,
	/^Severity:/im,
	/^Type:/im,
	/^-\s+/m,
	/^\d+\.\s+/m,
];

function extractIssueNumber(input: string): string | undefined {
	const match = input.match(/#(\d+)\b/);
	return match ? match[1] : undefined;
}

function tryStructuredTitle(input: string): string | null {
	const issueFormat = input.match(/^Issue\s+#\d+:\s*(.+)/i);
	if (issueFormat) return issueFormat[1].trim();

	const shorthand = input.match(/^#\d+\s*[-–—]\s*(.+)/);
	if (shorthand) return shorthand[1].trim();

	const bold = input.match(/^\*\*(?:[^*]+:\s*)(.+?)\*\*/);
	if (bold) return bold[1].trim();

	const titleField = input.match(/^##\s+.+\nTitle:\s*(.+)/im);
	if (titleField) return titleField[1].trim();

	const labeledRequest = input.match(
		/^(?:.*?[-–—]\s*)?(?:Feature Request|Bug Report|Bug Fix|Enhancement|Improvement):\s*(.+)/im,
	);
	if (labeledRequest) return labeledRequest[1].trim();

	const firstLine = input.split("\n")[0].trim();
	if (
		firstLine.length < 60 &&
		/^(?:From\s|Got\s|Here'?s\s|FYI|Note:|Context:)/i.test(firstLine)
	) {
		const paragraphs = input.split(/\n\n/).filter((p) => p.trim());
		if (paragraphs.length > 1) {
			const lastParagraph = paragraphs[paragraphs.length - 1].trim();
			return lastParagraph;
		}
	}

	return null;
}

function cleanScope(scope: string): string {
	return scope
		.replace(/[^a-z0-9]+/gi, " ")
		.replace(/\s+/g, " ")
		.trim();
}

function cleanSubject(subject: string): string {
	return subject.replace(/\s+/g, " ").trim();
}

function stripRepeatedSubjectType(subject: string, type: string): string {
	const repeated = new RegExp(`^${type}(?:[-_:/\\s]+)(.+)$`, "i");
	const match = subject.match(repeated);
	return match?.[1]?.trim() ?? subject;
}

function conventionalResult(
	type: string | undefined,
	scope: string | undefined,
	subject: string | undefined,
): { summary: string; type: string } | null {
	const normalizedType = type?.toLowerCase();
	const normalizedSubject =
		subject && normalizedType
			? stripRepeatedSubjectType(cleanSubject(subject), normalizedType)
			: "";

	if (
		!normalizedType ||
		!normalizedSubject ||
		!CONVENTIONAL_COMMIT_TYPES.has(normalizedType)
	) {
		return null;
	}

	return {
		summary: [scope ? cleanScope(scope) : "", normalizedSubject]
			.filter(Boolean)
			.join(" "),
		type: normalizedType,
	};
}

function tryConventionalCommitTitle(
	input: string,
): { summary: string; type: string } | null {
	const strict = input.match(
		/^\s*\(?([a-z][a-z0-9-]*)(?:\(([^)]*)\))?(!)?\)?\s*:\s*([\s\S]+?)\s*$/i,
	);
	if (strict) {
		return conventionalResult(strict[1], strict[2], strict[4]);
	}

	const loose = input.match(
		/^\s*\(?([a-z][a-z0-9-]*)(?:\(([^)]*)\))?(!)?\)?\s*\/\s*([\s\S]+?)\s*$/i,
	);
	if (loose) {
		return conventionalResult(loose[1], loose[2], loose[4]);
	}

	return null;
}

function buildResult(summary: string, issueNumber?: string): PreprocessResult {
	const conventional = tryConventionalCommitTitle(summary);
	if (conventional) {
		return {
			summary: conventional.summary,
			explicitType: conventional.type,
			issueNumber,
		};
	}

	return { summary, issueNumber };
}

function tryTruncateNoise(input: string): string | null {
	let earliest = -1;

	for (const pattern of NOISE_PATTERNS) {
		const match = input.match(pattern);
		if (match?.index !== undefined) {
			if (earliest === -1 || match.index < earliest) {
				earliest = match.index;
			}
		}
	}

	if (earliest === 0) {
		// Noise starts at the very beginning — look for meaningful content after noise
		const paragraphs = input.split(/\n\n/).filter((p) => p.trim());
		for (let i = paragraphs.length - 1; i >= 0; i--) {
			const para = paragraphs[i].trim();
			// Skip paragraphs that look like stack traces, log lines, or are very short
			if (para.length > 20 && !isNoiseParagraph(para)) {
				return firstSentenceFallback(para);
			}
		}
		return null;
	}

	if (earliest > 0) {
		return input.slice(0, earliest).trim();
	}

	return null;
}

function isNoiseParagraph(text: string): boolean {
	const first = text.split("\n")[0];
	return NOISE_PATTERNS.some((p) => p.test(first));
}

function firstSentenceFallback(input: string): string {
	const paragraphs = input.split(/\n\n/);
	let text = paragraphs[0].trim();

	const sentences = text.match(/[^.!?]*[.!?]/g);
	if (sentences && sentences.length >= 2) {
		text = sentences.slice(0, 2).join("").trim();
	} else if (sentences?.length === 1) {
		text = sentences[0].trim();
	}

	if (text.length > 200) {
		text = text.slice(0, 200);
	}

	return text;
}

export function preprocess(input: string): PreprocessResult {
	const trimmed = input.trim();

	if (!trimmed) {
		return { summary: "" };
	}

	const issueNumber = extractIssueNumber(trimmed);

	const structured = tryStructuredTitle(trimmed);
	if (structured) {
		return buildResult(structured, issueNumber);
	}

	const truncated = tryTruncateNoise(trimmed);
	if (truncated) {
		return buildResult(truncated, issueNumber);
	}

	const fallback = firstSentenceFallback(trimmed);
	return buildResult(fallback, issueNumber);
}
