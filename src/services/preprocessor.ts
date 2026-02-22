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
		return { summary: structured, issueNumber };
	}

	const truncated = tryTruncateNoise(trimmed);
	if (truncated) {
		return { summary: truncated, issueNumber };
	}

	const fallback = firstSentenceFallback(trimmed);
	return { summary: fallback, issueNumber };
}
