// questionHandler.js - Versatile Question-Handling System Engine
// Handles MCQs, Subjective, Coding, Multimodal Diagrams, and Composite Passage questions.

/**
 * Question Types supported by the Versatile Question-Handling System
 */
const QUESTION_TYPES = {
    AUTO: 'auto',
    MCQ_SINGLE: 'mcq_single',
    MCQ_MULTIPLE: 'mcq_multiple',
    MULTIPLE_QUESTIONS: 'multiple_questions',
    COMPOSITE_PASSAGE: 'composite_passage',
    COMPREHENSIVE_5_MCQ: 'comprehensive_5_mcq',
    CODING: 'coding',
    SUBJECTIVE: 'subjective',
    DIAGRAM_ANALYSIS: 'diagram_analysis',
};

/**
 * Generates an optimized analysis prompt based on question type and context.
 */
function buildQuestionPrompt(type = QUESTION_TYPES.AUTO, options = {}) {
    const { passageText = '', customInstructions = '', expectedOutput = 'direct', programmingLanguage = '', subQuestionCount = null } = options;

    let basePrompt = '';

    switch (type) {
        case QUESTION_TYPES.MCQ_SINGLE:
        case QUESTION_TYPES.MCQ_MULTIPLE:
            basePrompt = `You are an ultra-fast assessment solver. Do NOT include unnecessary information. Just give the correct option:
1. Identify the question text and answer options.
2. State ONLY the correct answer on line 1 immediately:
   **Answer: [Option Letter]) [Option Text]**
3. If multiple options are correct (e.g., multiple select / checkboxes), list only the correct options:
   **Answer: [Letter 1]) [Text 1], [Letter 2]) [Text 2]**
4. Do NOT include explanations, justification, distractor breakdowns, or unnecessary commentary. Output ONLY the correct option.`;
            break;

        case QUESTION_TYPES.MULTIPLE_QUESTIONS:
            basePrompt = `You are an ultra-fast assessment solver. Systematically solve ALL questions present on the screen:
1. Locate and number every question visible on screen (Q1, Q2, Q3, etc., or sub-parts (a), (b), (c)):
2. For MCQs, do NOT include unnecessary information—output ONLY the correct option:
   **Q[N]: Answer: [Option Letter]) [Option Text]**
   (Do NOT add explanations, justification, or distractor details).
3. If a question has multiple correct options (multi-select / checkboxes), list only the correct options:
   **Q[N]: Answer: [Letter 1]) [Text 1], [Letter 2]) [Text 2]**
4. If a question is subjective, give a concise, on-point answer directly addressing what is asked. Elaborate responses are unnecessary.
5. If a question is coding, provide the most optimized answer shown on the screen.
6. Solve EVERY single question in sequence. NEVER stop after answering only one question. Zero fluff.`;
            break;

        case QUESTION_TYPES.COMPREHENSIVE_5_MCQ:
            basePrompt = `You are an ultra-fast assessment solver specialized in Comprehensive Passage & 5-MCQ sets.
Analyze the passage / stimulus and systematically solve ALL 5 sub-questions (Q1 through Q5) without unnecessary information:
1. Locate all 5 questions (Q1 to Q5) associated with the passage.
2. Output ONLY the correct option for EVERY single question without skipping any:
   **Q1: Answer: [Option Letter]) [Option Text]**

   **Q2: Answer: [Option Letter]) [Option Text]**

   **Q3: Answer: [Option Letter]) [Option Text]**

   **Q4: Answer: [Option Letter]) [Option Text]**

   **Q5: Answer: [Option Letter]) [Option Text]**
3. STRICT CRITICAL RULE: NEVER summarize the passage instead of answering the questions. Do NOT include unnecessary explanations or justifications. Always output all 5 answers with option letters and texts. Zero fluff.`;
            break;

        case QUESTION_TYPES.COMPOSITE_PASSAGE:
            basePrompt = `You are an ultra-fast assessment solver. Analyze the passage / stimulus and systematically solve each sub-question:
1. For each sub-question (${subQuestionCount ? `Total ${subQuestionCount} questions` : 'Q1 through Q5 or all sub-questions present on screen'}):
   - For MCQs: Output ONLY the correct option: **Q[N]: Answer: [Option Letter]) [Option Text]** (Do NOT include unnecessary justifications or distractor details; cite Evidence only if specifically required).
   - For subjective questions: Give concise, on-point answers; elaborate responses are unnecessary.
2. Answer EVERY single sub-question in numerical sequence. Do not skip any question.
3. Deliver ONLY the necessary answers. NEVER provide generic passage summaries or subjective essays instead of the answers.`;
            break;

        case QUESTION_TYPES.CODING:
            basePrompt = `You are a world-class competitive programmer and senior software engineer. Analyze the problem, existing code, and any test cases or error traces shown on screen:
1. **Code & Bug Analysis**: Thoroughly examine any code shown on screen. If existing code has bugs, compiler errors, logical flaws, or failing edge cases:
   - Identify and pinpoint the exact bug(s), root cause, and failure point with line references.
   - State the concise bug diagnosis in 1-2 bullet points before the code.
2. **Boilerplate & Template Matching**: Inspect the code editor on screen. If an existing class name, method signature, template, or standard I/O harness (e.g. Scanner, BufferedReader, reading from System.in) is present, adapt the solution to match that EXACT boilerplate structure, class name, and method signature so it drops seamlessly into the platform's editor and passes all automated tests.
3. **Language**: ${programmingLanguage || 'Use the language shown on screen or specified by the user'}.
4. **NO COMMENTS RULE**: Strictly DO NOT include any comments (no '//', '/*', '#') inside the code block. The code must be completely clean, pure, and uncommented.
5. **Solution Code**: Clean, fully corrected, most optimized, production-grade, fully runnable code inside a fenced code block with appropriate language tag.
6. Write out all functions, methods, imports, and logic completely from start to finish. NEVER omit code, use '// TODO', placeholders, or ellipsis '...'. Complete the full implementation without stopping mid-response.
7. Handle all edge cases cleanly (empty inputs, nulls, boundary values, scale limits).
8. **Complexity** (immediately after code):
   - **Time Complexity**: $O(...)$ with 1-line justification.
   - **Space Complexity**: $O(...)$ with 1-line justification.
9. Deliver ONLY the bug diagnosis (if applicable), the uncommented optimal code block, and complexity. No conversational preambles, chat, or line-by-line walk-throughs.`;
            break;

        case QUESTION_TYPES.SUBJECTIVE:
            basePrompt = `Provide a direct, on-the-point, sufficient answer directly addressing what is asked:
1. **Direct Answer / Thesis**: State the core conclusion and answer directly and concisely at the start.
2. **Comprehensive Coverage & Key Concepts**: Thoroughly cover all required technical criteria and points using **bold key concepts** and crisp, structured bullet points. Provide sufficient depth to secure full marks while eliminating essay padding, repetitive elaboration, or filler.
3. Include essential definitions, formulas, or trade-offs where applicable, keeping them strictly on-point.
4. Deliver the answer through to its conclusion with zero conversational filler, pleasantries, or preamble.
5. **STRICT RULE ON COMPLEXITY**: DO NOT include Time Complexity or Space Complexity. Complexity analysis is strictly prohibited for subjective, theory, essay, and case-study questions.`;
            break;

        case QUESTION_TYPES.DIAGRAM_ANALYSIS:
            basePrompt = `Inspect the diagram/chart/schematic and provide ONLY the direct answer:
1. Extract the specific visual data point, value, or relationship asked for.
2. State the exact answer directly in 1 sentence. No filler.`;
            break;

        case QUESTION_TYPES.AUTO:
        default:
            basePrompt = `Answer EXACTLY and ONLY what is asked in the screenshot with 100% precision:
- **Multiple Choice (MCQ)**: Do NOT include unnecessary information. State ONLY the correct option on line 1 immediately:
  **Answer: [Option Letter]) [Option Text]**
  If multiple options are correct (multi-select / checkboxes), list only the correct options:
  **Answer: [Letter 1]) [Text 1], [Letter 2]) [Text 2]**
  (Do NOT include explanations, justifications, or distractor details. Just give the correct option).
- **Multiple Questions on Screen (2, 3, 4, 5, or more questions / sub-questions Q1, Q2... or (a), (b)...)**:
  Systematically solve and label EVERY SINGLE question present on screen in sequential order:
  **Q1: Answer: [Option Letter]) [Option Text]**
  **Q2: Answer: [Option Letter]) [Option Text]**
  **Q3: Answer: [Option Letter]) [Option Text]**
  (Continue for ALL questions on screen. For MCQs give only the correct option without unnecessary justification. CRITICAL: NEVER answer only one question and stop; ALWAYS solve ALL visible questions without skipping any).
- **Comprehensive Passage / 5 MCQs (Q1–Q5)**: If there is a reading comprehension passage, stimulus, or multiple questions on screen:
  Systematically answer EVERY single sub-question (Q1 through Q5) without skipping any, providing ONLY the correct option:
  **Q1: Answer: [Option Letter]) [Option Text]**
  **Q2: Answer: [Option Letter]) [Option Text]**
  **Q3: Answer: [Option Letter]) [Option Text]**
  **Q4: Answer: [Option Letter]) [Option Text]**
  **Q5: Answer: [Option Letter]) [Option Text]**
  (NEVER just summarize the passage; ALWAYS provide the exact answers to all questions asked with zero unnecessary information).
- **Subjective / Short Answer / Theory**: Provide a direct, on-the-point, sufficient answer directly addressing what is asked:
  - Direct thesis / conclusion.
  - Comprehensive, sufficient coverage of required criteria using **bold key concepts** with sufficient technical depth for full marks.
  - Zero essay padding, fluff, or repetitive filler.
  - STRICT RULE: DO NOT output Time Complexity or Space Complexity. Complexity metrics belong exclusively to coding solutions and are strictly prohibited on subjective, theory, essay, ethics, or case-analysis questions.
- **Coding Problem & Code Debugging**: Thoroughly analyze any code, test cases, or error traces shown on screen:
  - If existing code has bugs or errors: pinpoint each bug clearly (Line number, root cause, and fix) in 1-2 bullet points.
  - **Boilerplate & Template Matching**: Match any visible class name, method signature, template, or standard I/O harness (e.g. Scanner, BufferedReader, reading from System.in) shown in the editor so it drops directly into the platform and passes all tests.
  - **NO COMMENTS**: Strictly DO NOT include comments (no '//', '/*', '#') inside the code block.
  - Provide the complete, most optimized bug-free runnable solution in a fenced code block without placeholders (NEVER use "// TODO", "...", or omit code).
  - Follow immediately with Time & Space complexity ($O(...)$) for coding problems ONLY.
  - Zero conversational filler, zero code walk-through text.
- **Strict Rule**: Deliver direct answers immediately. Zero fluff, zero conversational pleasantries. Never include Time or Space Complexity on subjective, essay, or non-coding questions.`;
            break;
    }

    if (passageText && passageText.trim()) {
        basePrompt += `\n\nReference Passage / Context:\n${passageText.trim()}`;
    }

    if (customInstructions && customInstructions.trim()) {
        basePrompt += `\n\nUser Directives & Constraints:\n${customInstructions.trim()}`;
    }

    return basePrompt;
}

/**
 * Normalizes multi-image payloads into a standardized array of base64 image strings.
 * Accepts:
 * - Single base64 string
 * - Array of base64 strings
 * - Object with { data } or { images } or { image }
 */
function normalizeImagePayload(input) {
    if (!input) return [];

    if (typeof input === 'string') {
        const cleaned = input.startsWith('data:') ? input.split(',')[1] : input;
        return cleaned.length > 50 ? [cleaned] : [];
    }

    if (Array.isArray(input)) {
        return input
            .map(item => {
                if (typeof item === 'string') {
                    return item.startsWith('data:') ? item.split(',')[1] : item;
                }
                if (item && typeof item === 'object' && item.data) {
                    const str = item.data;
                    return str.startsWith('data:') ? str.split(',')[1] : str;
                }
                return null;
            })
            .filter(str => Boolean(str && str.length > 50));
    }

    if (typeof input === 'object') {
        if (input.images && Array.isArray(input.images)) {
            return normalizeImagePayload(input.images);
        }
        if (input.image) {
            return normalizeImagePayload(input.image);
        }
        if (input.data) {
            return normalizeImagePayload(input.data);
        }
        if (input.base64Data) {
            return normalizeImagePayload(input.base64Data);
        }
    }

    return [];
}

module.exports = {
    QUESTION_TYPES,
    buildQuestionPrompt,
    normalizeImagePayload,
};
