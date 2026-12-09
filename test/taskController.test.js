const waitForRouteHandlerCompletion = require("./waitForRouteHandlerCompletion");
require("dotenv").config();
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL; // point to the test database!
const prisma = require("../db/prisma");
const httpMocks = require("node-mocks-http");
const EventEmitter = require("events").EventEmitter;
const {
  index,
  show,
  create,
  update,
  deleteTask,
} = require("../controllers/taskController");

// a few useful globals
let user1 = null;
let user2 = null;
let saveRes = null;
let saveData = null;
let saveTaskId = null;

beforeAll(async () => {
  await prisma.task.deleteMany();
  await prisma.user.deleteMany();

  user1 = await prisma.user.create({
    data: {
      name: "Test User 1",
      email: "testuser1@example.com",
      hashedPassword: "password123",
    },
  });

  user2 = await prisma.user.create({
    data: {
      name: "Test User 2",
      email: "testuser2@example.com",
      hashedPassword: "password123",
    },
  });
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("task controller tests", () => {
  it("14. requires a user for create", async () => {
    expect.assertions(1);

    const req = httpMocks.createRequest({
      method: "POST",
      body: {
        title: "Test task",
      },
    });

    const res = httpMocks.createResponse({
      eventEmitter: EventEmitter,
    });

    try {
      await waitForRouteHandlerCompletion(create, req, res);
    } catch (error) {
      expect(error.name).toBe("TypeError");
    }
  });

  it("15. requires a valid user ID for create", async () => {
    expect.assertions(1);

    const req = httpMocks.createRequest({
      method: "POST",
      body: {
        title: "Test task",
      },
      user: {
        id: 999999,
      },
    });

    const res = httpMocks.createResponse({
      eventEmitter: EventEmitter,
    });

    try {
      await waitForRouteHandlerCompletion(create, req, res);
    } catch (error) {
      expect(error.name).toBe("PrismaClientKnownRequestError");
    }
  });

  it("16. creates a task for an authenticated user", async () => {
    const req = httpMocks.createRequest({
      method: "POST",
      body: {
        title: "Test task",
      },
      user: {
        id: user1.id,
      },
    });

    const res = httpMocks.createResponse({
      eventEmitter: EventEmitter,
    });

    await waitForRouteHandlerCompletion(create, req, res);

    saveRes = res;

    expect(saveRes.statusCode).toBe(201);
  });

  it("17. creates a task with the correct title", () => {
    saveData = saveRes._getJSONData();

    expect(saveData.title).toBe("Test task");
  });

  it("18. creates a task with isCompleted set to false", () => {
    expect(saveData.isCompleted).toBe(false);
  });

  it("19. does not expose userId in the response", () => {
    saveTaskId = saveData.id;

    expect(saveData.userId).toBeUndefined();
  });

  describe("test getting created tasks", () => {
    it("20. cannot get a list of tasks without a user ID", async () => {
      expect.assertions(1);

      const req = httpMocks.createRequest({
        method: "GET",
      });

      const res = httpMocks.createResponse({
        eventEmitter: EventEmitter,
      });

      try {
        await waitForRouteHandlerCompletion(index, req, res);
      } catch (error) {
        expect(error.name).toBe("TypeError");
      }
    });

    it("21. returns 200 when using user1's ID on index", async () => {
      const req = httpMocks.createRequest({
        method: "GET",
      });

      req.user = {
        id: user1.id,
      };

      saveRes = httpMocks.createResponse({
        eventEmitter: EventEmitter,
      });

      await waitForRouteHandlerCompletion(index, req, saveRes);

      expect(saveRes.statusCode).toBe(200);
    });

    it("22. returns a tasks array of length 1", () => {
      saveData = saveRes._getJSONData();

      expect(saveData.tasks).toHaveLength(1);
    });

    it("23. returns the expected task title", () => {
      expect(saveData.tasks[0].title).toBe("Test task");
    });

    it("24. does not expose userId in the task list", () => {
      expect(saveData.tasks[0].userId).toBeUndefined();
    });

    it("25. user2 cannot retrieve user1's task list", async () => {
      const req = httpMocks.createRequest({
        method: "GET",
      });

      req.user = {
        id: user2.id,
      };

      const res = httpMocks.createResponse({
        eventEmitter: EventEmitter,
      });

      await waitForRouteHandlerCompletion(index, req, res);

      expect(res.statusCode).toBe(404);
    });

    it("26. retrieves the created task using show", async () => {
      const req = httpMocks.createRequest({
        method: "GET",
      });

      req.params = {
        id: saveTaskId.toString(),
      };

      req.user = {
        id: user1.id,
      };

      const res = httpMocks.createResponse({
        eventEmitter: EventEmitter,
      });

      await waitForRouteHandlerCompletion(show, req, res);

      expect(res.statusCode).toBe(200);
    });

    it("27. user2 cannot retrieve user1's task", async () => {
      const req = httpMocks.createRequest({
        method: "GET",
      });

      req.params = {
        id: saveTaskId.toString(),
      };

      req.user = {
        id: user2.id,
      };

      const res = httpMocks.createResponse({
        eventEmitter: EventEmitter,
      });

      await waitForRouteHandlerCompletion(show, req, res);

      expect(res.statusCode).toBe(404);
    });
  });

  describe("testing update and delete of tasks", () => {
    it("28. user1 can update the task", async () => {
      const req = httpMocks.createRequest({
        method: "PATCH",
      });

      req.params = {
        id: saveTaskId.toString(),
      };

      req.body = {
        isCompleted: true,
      };

      req.user = {
        id: user1.id,
      };

      const res = httpMocks.createResponse({
        eventEmitter: EventEmitter,
      });

      await waitForRouteHandlerCompletion(update, req, res);

      expect(res.statusCode).toBe(200);
    });

    it("29. user2 cannot update user1's task", async () => {
      const req = httpMocks.createRequest({
        method: "PATCH",
      });

      req.params = {
        id: saveTaskId.toString(),
      };

      req.body = {
        isCompleted: true,
      };

      req.user = {
        id: user2.id,
      };

      const res = httpMocks.createResponse({
        eventEmitter: EventEmitter,
      });

      await waitForRouteHandlerCompletion(update, req, res);

      expect(res.statusCode).toBe(404);
    });

    it("30. user2 cannot delete user1's task", async () => {
      const req = httpMocks.createRequest({
        method: "DELETE",
      });

      req.params = {
        id: saveTaskId.toString(),
      };

      req.user = {
        id: user2.id,
      };

      const res = httpMocks.createResponse({
        eventEmitter: EventEmitter,
      });

      await waitForRouteHandlerCompletion(deleteTask, req, res);

      expect(res.statusCode).toBe(404);
    });

    it("31. user1 can delete the task", async () => {
      const req = httpMocks.createRequest({
        method: "DELETE",
      });

      req.params = {
        id: saveTaskId.toString(),
      };

      req.user = {
        id: user1.id,
      };

      const res = httpMocks.createResponse({
        eventEmitter: EventEmitter,
      });

      await waitForRouteHandlerCompletion(deleteTask, req, res);

      expect(res.statusCode).toBe(200);
    });

    it("32. cannot retrieve user1's tasks after deletion", async () => {
      const req = httpMocks.createRequest({
        method: "GET",
      });

      req.user = {
        id: user1.id,
      };

      const res = httpMocks.createResponse({
        eventEmitter: EventEmitter,
      });

      await waitForRouteHandlerCompletion(index, req, res);

      expect(res.statusCode).toBe(404);
    });
  });
});
