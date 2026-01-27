// Patient module - public API

// Commands
export { createPatientCommand } from "./commands/create-patient.command";
export { getPatientCommand } from "./commands/get-patient.command";
export { updatePatientCommand } from "./commands/update-patient.command";
export { deletePatientCommand } from "./commands/delete-patient.command";
export { getPrimaryPatientCommand } from "./commands/get-primary-patient.command";
export { updatePrimaryPatientCommand } from "./commands/update-primary-patient.command";
export { listPatientsCommand } from "./commands/list-patients.command";
export { createContactCommand } from "./commands/create-contact.command";
export { deleteContactCommand } from "./commands/delete-contact.command";

// DTOs
export type {
  CreatePatientInput,
  UpdatePatientInput,
  GetPatientInput,
  DeletePatientInput,
  GetPrimaryPatientInput,
  UpdatePrimaryPatientInput,
  ListPatientsInput,
  CreateContactInput,
  DeleteContactInput,
} from "./dto/patient.dto";
export {
  createPatientSchema,
  updatePatientSchema,
  getPatientSchema,
  deletePatientSchema,
  getPrimaryPatientSchema,
  updatePrimaryPatientSchema,
  listPatientsSchema,
  createContactSchema,
  deleteContactSchema,
} from "./dto/patient.dto";

// Repository
export { patientRepository } from "./repositories/patient.repository";
