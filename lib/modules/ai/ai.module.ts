// AI module - public API

// Commands
export { answerQuestionCommand } from "./commands/answer-question.command";
export { generateRecapCommand } from "./commands/generate-recap.command";
export { extractQuestionsCommand } from "./commands/extract-questions.command";

// DTOs
export type {
  AnswerQuestionInput,
  GenerateRecapInput,
  ExtractQuestionsInput,
} from "./dto/ai.dto";
export {
  answerQuestionSchema,
  generateRecapSchema,
  extractQuestionsSchema,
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
