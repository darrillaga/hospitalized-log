// Medication module - public API

// Commands
export { createMedicationCommand } from "./commands/create-medication.command";
export { updateMedicationCommand } from "./commands/update-medication.command";
export { deleteMedicationCommand } from "./commands/delete-medication.command";
export { getMedicationCommand } from "./commands/get-medication.command";
export { listMedicationsCommand } from "./commands/list-medications.command";
export { createMedicationLogCommand } from "./commands/create-medication-log.command";
export { listMedicationLogsCommand } from "./commands/list-medication-logs.command";
export { analyzeMedicationImageCommand } from "./commands/analyze-medication-image.command";

// DTOs
export type {
  CreateMedicationInput,
  UpdateMedicationInput,
  GetMedicationInput,
  DeleteMedicationInput,
  ListMedicationsInput,
  CreateMedicationLogInput,
  ListMedicationLogsInput,
  AnalyzeMedicationImageInput,
} from "./dto/medication.dto";
export {
  createMedicationSchema,
  updateMedicationSchema,
  getMedicationSchema,
  deleteMedicationSchema,
  listMedicationsSchema,
  createMedicationLogSchema,
  listMedicationLogsSchema,
  analyzeMedicationImageSchema,
} from "./dto/medication.dto";

// Repository
export { medicationRepository } from "./repositories/medication.repository";
