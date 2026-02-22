import type { FormatInput } from "./types";

function generateRandomSuffix(): string {
	const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
	let result = "";
	for (let i = 0; i < 4; i++) {
		result += chars[Math.floor(Math.random() * chars.length)];
	}
	return result;
}

function sanitizeSlug(slug: string): string {
	return slug
		.toLowerCase()
		.replace(/[^a-z0-9-]/g, "-")
		.replace(/-{2,}/g, "-")
		.replace(/^-+/, "")
		.replace(/-+$/, "");
}

export function format(input: FormatInput): string {
	const { type, keywords, issueNumber, options = {} } = input;

	const {
		maxLength = 50,
		addRandomSuffix = false,
		includeIssueNumber = true,
		separator = "/",
	} = options;

	let slug = keywords.length > 0 ? keywords.join("-") : "unknown";

	if (issueNumber && includeIssueNumber && !slug.includes(issueNumber)) {
		slug = `${slug}-${issueNumber}`;
	}

	slug = sanitizeSlug(slug);

	const prefix = type.toLowerCase();
	const suffixPart = addRandomSuffix ? `-${generateRandomSuffix()}` : "";
	const suffixLen = suffixPart.length;

	const availableForSlug =
		maxLength - prefix.length - separator.length - suffixLen;

	if (availableForSlug > 0 && slug.length > availableForSlug) {
		const truncated = slug.substring(0, availableForSlug);
		const lastHyphen = truncated.lastIndexOf("-");
		if (lastHyphen > 0) {
			slug = truncated.substring(0, lastHyphen);
		} else {
			slug = truncated;
		}
		slug = slug.replace(/-+$/, "");
	}

	return `${prefix}${separator}${slug}${suffixPart}`;
}
