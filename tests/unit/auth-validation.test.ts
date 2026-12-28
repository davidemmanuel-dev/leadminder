import { describe, expect, it } from "vitest";
import {
  changePasswordSchema,
  emailOnlySchema,
  newPasswordSchema,
  profileSchema,
  readFields,
  signInSchema,
  signUpSchema,
  toFieldErrors,
} from "@/lib/validation/auth";

const valid = {
  fullName: "Ada Obi",
  email: "ada@example.com",
  password: "correct horse 42",
  confirmPassword: "correct horse 42",
  agree: "on",
};

function errorsFor(result: ReturnType<typeof signUpSchema.safeParse>) {
  if (result.success) throw new Error("expected validation to fail");
  return toFieldErrors(result.error);
}

describe("signUpSchema", () => {
  it("needs the box ticked: Terms, Privacy Policy and 18 or older", () => {
    const unticked: Partial<typeof valid> = { ...valid };
    delete unticked.agree;
    expect(errorsFor(signUpSchema.safeParse(unticked)).agree).toMatch(/Terms and Privacy Policy/);
  });

  it("accepts valid input and normalises name and email", () => {
    const result = signUpSchema.safeParse({
      ...valid,
      fullName: "  Ada Obi ",
      email: "  Ada@Example.COM ",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.fullName).toBe("Ada Obi");
      expect(result.data.email).toBe("ada@example.com");
    }
  });

  it("does not trim passwords, because spaces can be part of them", () => {
    const result = signUpSchema.safeParse({
      ...valid,
      password: " padded pw 1 ",
      confirmPassword: " padded pw 1 ",
    });
    expect(result.success && result.data.password).toBe(" padded pw 1 ");
  });

  it("requires every field", () => {
    const errors = errorsFor(signUpSchema.safeParse({}));
    expect(Object.keys(errors).sort()).toEqual(
      ["agree", "confirmPassword", "email", "fullName", "password"].sort(),
    );
  });

  it("rejects a blank name", () => {
    expect(errorsFor(signUpSchema.safeParse({ ...valid, fullName: "   " })).fullName).toMatch(
      /full name/,
    );
  });

  it("rejects an invalid email", () => {
    expect(errorsFor(signUpSchema.safeParse({ ...valid, email: "ada@" })).email).toMatch(
      /valid email/,
    );
  });

  it("enforces the password length boundaries (10 to 72)", () => {
    const at = (n: number) => "a1".padEnd(n, "a");
    expect(signUpSchema.safeParse({ ...valid, password: at(9), confirmPassword: at(9) }).success).toBe(false);
    expect(signUpSchema.safeParse({ ...valid, password: at(10), confirmPassword: at(10) }).success).toBe(true);
    expect(signUpSchema.safeParse({ ...valid, password: at(72), confirmPassword: at(72) }).success).toBe(true);
    expect(signUpSchema.safeParse({ ...valid, password: at(73), confirmPassword: at(73) }).success).toBe(false);
  });

  it("needs at least one letter and one number in a password", () => {
    const check = (password: string) => errorsFor(signUpSchema.safeParse({ ...valid, password, confirmPassword: password }));
    expect(check("1234567890")).toEqual({ password: "Add at least one letter." });
    expect(check("abcdefghij")).toEqual({ password: "Add at least one number." });
    expect(signUpSchema.safeParse({ ...valid, password: "abcde12345", confirmPassword: "abcde12345" }).success).toBe(true);
  });

  it("reports mismatched passwords on the confirmation field", () => {
    const errors = errorsFor(signUpSchema.safeParse({ ...valid, confirmPassword: "different" }));
    expect(errors).toEqual({ confirmPassword: "The passwords don't match." });
  });

  it("rejects names longer than 100 characters", () => {
    expect(signUpSchema.safeParse({ ...valid, fullName: "x".repeat(101) }).success).toBe(false);
  });
});

describe("signInSchema", () => {
  it("accepts any non-empty password, including short legacy ones", () => {
    expect(signInSchema.safeParse({ email: "a@b.co", password: "x" }).success).toBe(true);
  });

  it("requires a password", () => {
    const result = signInSchema.safeParse({ email: "a@b.co", password: "" });
    expect(result.success).toBe(false);
  });
});

describe("other schemas", () => {
  it("emailOnlySchema normalises the email", () => {
    const result = emailOnlySchema.safeParse({ email: " A@B.CO " });
    expect(result.success && result.data.email).toBe("a@b.co");
  });

  it("newPasswordSchema checks length and match", () => {
    expect(newPasswordSchema.safeParse({ password: "longenough1", confirmPassword: "longenough1" }).success).toBe(true);
    expect(newPasswordSchema.safeParse({ password: "short", confirmPassword: "short" }).success).toBe(false);
    expect(newPasswordSchema.safeParse({ password: "longenough1", confirmPassword: "other" }).success).toBe(false);
  });

  it("changePasswordSchema needs the current password as well as a valid new one", () => {
    const next = { password: "longenough1", confirmPassword: "longenough1" };
    expect(changePasswordSchema.safeParse({ ...next, currentPassword: "x" }).success).toBe(true);
    for (const currentPassword of [undefined, ""]) {
      const result = changePasswordSchema.safeParse({ ...next, currentPassword });
      expect(!result.success && toFieldErrors(result.error)).toEqual({ currentPassword: "Enter your current password." });
    }
    expect(changePasswordSchema.safeParse({ ...next, confirmPassword: "other", currentPassword: "x" }).success).toBe(false);
  });

  it("profileSchema trims the name", () => {
    const result = profileSchema.safeParse({ fullName: "  Tolu  " });
    expect(result.success && result.data.fullName).toBe("Tolu");
  });
});

describe("readFields", () => {
  it("reads strings and treats missing fields and files as undefined", () => {
    const formData = new FormData();
    formData.set("email", "a@b.co");
    formData.set("upload", new Blob(["x"]));
    expect(readFields(formData, ["email", "password", "upload"])).toEqual({
      email: "a@b.co",
      password: undefined,
      upload: undefined,
    });
  });
});
