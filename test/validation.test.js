const { userSchema } = require("../validation/userSchema");
const { taskSchema, patchTaskSchema } = require("../validation/taskSchema");
describe("user object validation tests", () => {
  it("1. doesn't permit a trivial password", () => {
    const { error } = userSchema.validate(
      { name: "Bob", email: "bob@sample.com", password: "password" },
      { abortEarly: false },
    );

    expect(
      error.details.find((detail) => detail.context.key == "password"),
    ).toBeDefined();
  });
  it("2. requires an email", () => {
    const { error } = userSchema.validate(
      { name: "Bob", password: "StrongPassword123!" },
      { abortEarly: false },
    );

    expect(
      error.details.find((detail) => detail.context.key == "email"),
    ).toBeDefined();
  });
  it("3. doesn't permit an invalid email", () => {
    const { error } = userSchema.validate(
      {
        name: "Bob",
        email: "not-an-email",
        password: "StrongPassword123!",
      },
      { abortEarly: false },
    );

    expect(
      error.details.find((detail) => detail.context.key == "email"),
    ).toBeDefined();
  });
  it("4. requires a password", () => {
    const { error } = userSchema.validate(
      { name: "Bob", email: "bob@sample.com" },
      { abortEarly: false },
    );

    expect(
      error.details.find((detail) => detail.context.key == "password"),
    ).toBeDefined();
  });
  it("5. requires a name", () => {
    const { error } = userSchema.validate(
      { email: "bob@sample.com", password: "StrongPassword123!" },
      { abortEarly: false },
    );

    expect(
      error.details.find((detail) => detail.context.key == "name"),
    ).toBeDefined();
  });
  it("6. requires a name between 3 and 30 characters", () => {
    const { error } = userSchema.validate(
      {
        name: "Al",
        email: "bob@sample.com",
        password: "StrongPassword123!",
      },
      { abortEarly: false },
    );

    expect(
      error.details.find((detail) => detail.context.key == "name"),
    ).toBeDefined();
  });
  it("7. accepts a valid user object", () => {
    const { error } = userSchema.validate({
      name: "Bob",
      email: "bob@sample.com",
      password: "StrongPassword123!",
    });

    expect(error).toBeFalsy();
  });
  it("8. requires a task title", () => {
    const { error } = taskSchema.validate(
      { isCompleted: false },
      { abortEarly: false },
    );

    expect(
      error.details.find((detail) => detail.context.key == "title"),
    ).toBeDefined();
  });
  it("9. requires isCompleted to be a boolean when provided", () => {
    const { error } = taskSchema.validate(
      { title: "Test task", isCompleted: "yes" },
      { abortEarly: false },
    );

    expect(
      error.details.find((detail) => detail.context.key == "isCompleted"),
    ).toBeDefined();
  });
  it("10. defaults isCompleted to false when omitted", () => {
    const { value } = taskSchema.validate({
      title: "Test task",
    });

    expect(value.isCompleted).toBe(false);
  });
  it("11. keeps isCompleted true when provided", () => {
    const { value } = taskSchema.validate({
      title: "Test task",
      isCompleted: true,
    });

    expect(value.isCompleted).toBe(true);
  });
  it("12. does not require a title for patch requests", () => {
    const { error } = patchTaskSchema.validate({
      isCompleted: true,
    });

    expect(error).toBeFalsy();
  });
  it("13. leaves isCompleted undefined when omitted in patch requests", () => {
    const { value } = patchTaskSchema.validate({
      title: "Updated task",
    });

    expect(value.isCompleted).toBeUndefined();
  });
});
