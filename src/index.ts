import { analyze } from "./services/analyzer";
import { format } from "./services/formatter";
import { preprocess } from "./services/preprocessor";
import type {
	BranchNameOptions,
	BranchNameResult,
	FormatOptions,
} from "./services/types";

export type { BranchNameOptions, BranchNameResult } from "./services/types";

export class BranchNameGenerator {
	private options: Required<BranchNameOptions>;

	constructor(options?: BranchNameOptions) {
		this.options = {
			maxLength: options?.maxLength ?? 50,
			maxKeywords: options?.maxKeywords ?? 5,
			addRandomSuffix: options?.addRandomSuffix ?? true,
			includeIssueNumber: options?.includeIssueNumber ?? true,
			separator: options?.separator ?? "/",
		};
	}

	generate(input: string): BranchNameResult {
		const trimmed = input.trim();

		if (!trimmed) {
			return {
				name: `feat${this.options.separator}unknown`,
				type: "feat",
				keywords: [],
				issueNumber: undefined,
			};
		}

		const { summary, explicitType, issueNumber } = preprocess(trimmed);
		const { type: inferredType, keywords } = analyze(summary, {
			maxKeywords: this.options.maxKeywords,
		});
		const type = explicitType ?? inferredType;

		const formatOptions: FormatOptions = {
			maxLength: this.options.maxLength,
			addRandomSuffix: this.options.addRandomSuffix,
			includeIssueNumber: this.options.includeIssueNumber,
			separator: this.options.separator,
		};

		const name = format({
			type,
			keywords,
			issueNumber,
			options: formatOptions,
		});

		return { name, type, keywords, issueNumber };
	}
}

export function generateBranchName(
	input: string,
	options?: BranchNameOptions,
): string {
	const generator = new BranchNameGenerator(options);
	return generator.generate(input).name;
}
