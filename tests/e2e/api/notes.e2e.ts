import { describe, it, expect, beforeEach } from "vitest";
import { GET, POST } from "@/app/api/notes/route";
import { GET as GETNote, PUT as PUTNote, DELETE as DELETENote } from "@/app/api/notes/[id]/route";
import {
  initializeAuthenticatedUserMocks,
  initializeUnauthenticatedMocks,
  initializeViewerUserMocks,
  initializeUserWithoutPatientAccess,
} from "../../helpers/mock-initializers";
import { prismaMock, createMockNote } from "../../__mocks__/prisma";
import { createTestRequest, createRouteContext, parseResponse, withPatientId, withPagination } from "../../helpers/test-client";
import { testPatient, textNote, voiceNote } from "../../fixtures/patients";

describe("/api/notes", () => {
  describe("GET /api/notes", () => {
    it("returns 401 when not authenticated", async () => {
      initializeUnauthenticatedMocks();

      const request = createTestRequest("/api/notes", withPatientId("patient-1"));

      const response = await GET(request as never);

      expect(response.status).toBe(401);
    });

    it("returns 400 when patientId is missing", async () => {
      initializeAuthenticatedUserMocks();

      const request = createTestRequest("/api/notes");

      const response = await GET(request as never);

      expect(response.status).toBe(400);
      const data = await parseResponse<{ error: string }>(response);
      expect(data.error).toBe("patientId is required");
    });

    it("returns 403 when user has no access to patient", async () => {
      initializeUserWithoutPatientAccess();

      const request = createTestRequest("/api/notes", withPatientId("patient-1"));

      const response = await GET(request as never);

      expect(response.status).toBe(403);
    });

    it("returns notes with pagination for authorized user", async () => {
      const { user, patient } = initializeAuthenticatedUserMocks();

      const mockNotes = [
        { ...textNote, author: { id: user.id, name: user.name, image: null } },
        { ...voiceNote, author: { id: user.id, name: user.name, image: null } },
      ];

      prismaMock.note.findMany.mockResolvedValue(mockNotes as never);
      prismaMock.note.count.mockResolvedValue(2);

      const request = createTestRequest(
        "/api/notes",
        withPatientId(patient.id, withPagination(1, 20))
      );

      const response = await GET(request as never);

      expect(response.status).toBe(200);
      const data = await parseResponse<{
        notes: unknown[];
        pagination: { page: number; limit: number; total: number; totalPages: number };
      }>(response);
      expect(data.notes).toHaveLength(2);
      expect(data.pagination.total).toBe(2);
      expect(data.pagination.page).toBe(1);
    });

    it("supports pagination with page and limit params", async () => {
      const { patient } = initializeAuthenticatedUserMocks();

      prismaMock.note.findMany.mockResolvedValue([]);
      prismaMock.note.count.mockResolvedValue(50);

      const request = createTestRequest(
        "/api/notes",
        withPatientId(patient.id, withPagination(2, 10))
      );

      const response = await GET(request as never);

      expect(response.status).toBe(200);
      const data = await parseResponse<{
        notes: unknown[];
        pagination: { page: number; limit: number; total: number; totalPages: number };
      }>(response);
      expect(data.pagination.page).toBe(2);
      expect(data.pagination.limit).toBe(10);
      expect(data.pagination.totalPages).toBe(5);
    });
  });

  describe("POST /api/notes", () => {
    it("returns 401 when not authenticated", async () => {
      initializeUnauthenticatedMocks();

      const request = createTestRequest("/api/notes", {
        method: "POST",
        body: {
          patientId: "patient-1",
          content: "Test note",
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(401);
    });

    it("returns 400 for invalid input", async () => {
      initializeAuthenticatedUserMocks();

      const request = createTestRequest("/api/notes", {
        method: "POST",
        body: {
          patientId: "patient-1",
          content: "", // Empty content
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(400);
    });

    it("returns 403 for viewer trying to create note", async () => {
      initializeViewerUserMocks();

      // Viewer doesn't have CAREGIVER access
      prismaMock.userPatient.findUnique.mockResolvedValue(null);

      const request = createTestRequest("/api/notes", {
        method: "POST",
        body: {
          patientId: "patient-1",
          content: "Test note content",
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(403);
    });

    it("creates a text note successfully", async () => {
      const { user, patient } = initializeAuthenticatedUserMocks();

      const newNote = createMockNote({
        id: "new-note-1",
        patientId: patient.id,
        authorId: user.id,
        content: "New test note",
        type: "TEXT",
      });

      prismaMock.note.create.mockResolvedValue({
        ...newNote,
        author: { id: user.id, name: user.name, image: null },
      } as never);

      const request = createTestRequest("/api/notes", {
        method: "POST",
        body: {
          patientId: patient.id,
          content: "New test note",
          type: "TEXT",
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(201);
      const data = await parseResponse<{ id: string; content: string; type: string }>(response);
      expect(data.content).toBe("New test note");
      expect(data.type).toBe("TEXT");
    });

    it("creates a voice note successfully", async () => {
      const { user, patient } = initializeAuthenticatedUserMocks();

      const newNote = createMockNote({
        id: "new-note-2",
        patientId: patient.id,
        authorId: user.id,
        content: "Voice transcription content",
        type: "VOICE",
        audioUrl: "https://example.com/audio/test.mp3",
      });

      prismaMock.note.create.mockResolvedValue({
        ...newNote,
        author: { id: user.id, name: user.name, image: null },
      } as never);

      const request = createTestRequest("/api/notes", {
        method: "POST",
        body: {
          patientId: patient.id,
          content: "Voice transcription content",
          type: "VOICE",
          audioUrl: "https://example.com/audio/test.mp3",
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(201);
      const data = await parseResponse<{ type: string; audioUrl: string }>(response);
      expect(data.type).toBe("VOICE");
      expect(data.audioUrl).toBe("https://example.com/audio/test.mp3");
    });

    it("defaults to TEXT type when not specified", async () => {
      const { user, patient } = initializeAuthenticatedUserMocks();

      const newNote = createMockNote({
        id: "new-note-3",
        patientId: patient.id,
        authorId: user.id,
        content: "Note without type",
        type: "TEXT",
      });

      prismaMock.note.create.mockResolvedValue({
        ...newNote,
        author: { id: user.id, name: user.name, image: null },
      } as never);

      const request = createTestRequest("/api/notes", {
        method: "POST",
        body: {
          patientId: patient.id,
          content: "Note without type",
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(201);
      const data = await parseResponse<{ type: string }>(response);
      expect(data.type).toBe("TEXT");
    });
  });
});

describe("/api/notes/[id]", () => {
  describe("GET /api/notes/[id]", () => {
    it("returns 401 when not authenticated", async () => {
      initializeUnauthenticatedMocks();

      const response = await GETNote(
        createTestRequest("/api/notes/note-1"),
        createRouteContext({ id: "note-1" })
      );

      expect(response.status).toBe(401);
    });

    it("returns note for authenticated user", async () => {
      const { user, patient } = initializeAuthenticatedUserMocks();

      prismaMock.note.findUnique.mockResolvedValue({
        ...textNote,
        author: { id: user.id, name: user.name, image: null },
        patient: { id: patient.id, name: patient.name },
      } as never);

      const response = await GETNote(
        createTestRequest("/api/notes/note-1"),
        createRouteContext({ id: textNote.id })
      );

      expect(response.status).toBe(200);
      const data = await parseResponse<{ id: string; content: string }>(response);
      expect(data.id).toBe(textNote.id);
      expect(data.content).toBe(textNote.content);
    });

    it("returns 404 when note not found", async () => {
      initializeAuthenticatedUserMocks();

      prismaMock.note.findUnique.mockResolvedValue(null);

      const response = await GETNote(
        createTestRequest("/api/notes/nonexistent"),
        createRouteContext({ id: "nonexistent" })
      );

      expect(response.status).toBe(404);
    });
  });

  describe("PUT /api/notes/[id]", () => {
    it("returns 401 when not authenticated", async () => {
      initializeUnauthenticatedMocks();

      const request = createTestRequest("/api/notes/note-1", {
        method: "PUT",
        body: { content: "Updated content" },
      });

      const response = await PUTNote(
        request,
        createRouteContext({ id: "note-1" })
      );

      expect(response.status).toBe(401);
    });

    it("updates note successfully", async () => {
      const { user } = initializeAuthenticatedUserMocks();

      prismaMock.note.findUnique.mockResolvedValue(textNote as never);
      prismaMock.note.update.mockResolvedValue({
        ...textNote,
        content: "Updated content",
        author: { id: user.id, name: user.name, image: null },
      } as never);

      const request = createTestRequest("/api/notes/note-1", {
        method: "PUT",
        body: { content: "Updated content" },
      });

      const response = await PUTNote(
        request,
        createRouteContext({ id: textNote.id })
      );

      expect(response.status).toBe(200);
      const data = await parseResponse<{ content: string }>(response);
      expect(data.content).toBe("Updated content");
    });

    it("returns 404 when note not found", async () => {
      initializeAuthenticatedUserMocks();

      prismaMock.note.findUnique.mockResolvedValue(null);

      const request = createTestRequest("/api/notes/nonexistent", {
        method: "PUT",
        body: { content: "Updated content" },
      });

      const response = await PUTNote(
        request,
        createRouteContext({ id: "nonexistent" })
      );

      expect(response.status).toBe(404);
    });
  });

  describe("DELETE /api/notes/[id]", () => {
    it("returns 401 when not authenticated", async () => {
      initializeUnauthenticatedMocks();

      const request = createTestRequest("/api/notes/note-1", { method: "DELETE" });

      const response = await DELETENote(
        request,
        createRouteContext({ id: "note-1" })
      );

      expect(response.status).toBe(401);
    });

    it("deletes note successfully", async () => {
      initializeAuthenticatedUserMocks();

      prismaMock.note.findUnique.mockResolvedValue(textNote as never);
      prismaMock.note.delete.mockResolvedValue(textNote as never);

      const request = createTestRequest("/api/notes/note-1", { method: "DELETE" });

      const response = await DELETENote(
        request,
        createRouteContext({ id: textNote.id })
      );

      expect(response.status).toBe(200);
      const data = await parseResponse<{ success: boolean }>(response);
      expect(data.success).toBe(true);
    });

    it("returns 404 when note not found", async () => {
      initializeAuthenticatedUserMocks();

      prismaMock.note.findUnique.mockResolvedValue(null);

      const request = createTestRequest("/api/notes/nonexistent", { method: "DELETE" });

      const response = await DELETENote(
        request,
        createRouteContext({ id: "nonexistent" })
      );

      expect(response.status).toBe(404);
    });
  });
});
