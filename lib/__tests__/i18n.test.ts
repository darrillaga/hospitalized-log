import { describe, it, expect } from "vitest";
import { getServerTranslations } from "../i18n";

describe("i18n", () => {
  describe("getServerTranslations", () => {
    it("returns a translation function", () => {
      const t = getServerTranslations("Common");
      expect(typeof t).toBe("function");
    });

    it("returns the key when translation is missing", () => {
      const t = getServerTranslations("Common");
      const result = t("nonExistentKey" as never);
      expect(result).toBe("nonExistentKey");
    });

    it("returns the translated message for a valid key", () => {
      const t = getServerTranslations("Common");
      // The function should return a string
      const result = t("loading" as never);
      expect(typeof result).toBe("string");
    });

    it("replaces params in the message", () => {
      const t = getServerTranslations("Members");
      // "editRoleDescription" = "Cambiar el rol de {name}"
      const result = t("editRoleDescription" as never, { name: "Carlos" });
      expect(result).toBe("Cambiar el rol de Carlos");
    });

    it("replaces multiple params in the message", () => {
      const t = getServerTranslations("Members");
      // "memberCount" = "{current} de {max} miembros"
      const result = t("memberCount" as never, { current: 3, max: 10 });
      expect(result).toBe("3 de 10 miembros");
    });
  });
});
