// AI module - public API

// Commands
export { answerQuestionCommand } from "./commands/answer-question.command";
export { generateRecapCommand } from "./commands/generate-recap.command";
export { extractQuestionsCommand } from "./commands/extract-questions.command";
export { evaluateActionsCommand } from "./commands/evaluate-actions.command";
export { executeActionsCommand } from "./commands/execute-actions.command";

// DTOs
export type {
  AnswerQuestionInput,
  GenerateRecapInput,
  ExtractQuestionsInput,
  EvaluateActionsInput,
  ExecuteActionsInput,
} from "./dto/ai.dto";
export {
  answerQuestionSchema,
  generateRecapSchema,
  extractQuestionsSchema,
  evaluateActionsSchema,
  executeActionsSchema,
} from "./dto/ai.dto";

// Services
export {
  gatherPatientContext,
  gatherDayEvents,
} from "./services/patient-context.service";
export type {
  PatientContextEntry,
  PatientDayEvent,
} from "./services/patient-context.service";

export { tryCommonQuestion } from "./services/common-questions.service";
export { classifyIntent } from "./services/intent-classifier.service";
export type { IntentType } from "./services/intent-classifier.service";
export { getToolLabel } from "./services/mcp-tools.service";
