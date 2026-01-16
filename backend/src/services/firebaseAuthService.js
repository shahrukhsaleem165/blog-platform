const axios = require("axios");

const apiKey = process.env.FIREBASE_WEB_API_KEY || null;
const useMockAuth = !apiKey;

const baseUrl = "https://identitytoolkit.googleapis.com/v1";

const mockUsers = new Map();

function createMockToken(payload) {
  const json = JSON.stringify(payload);
  return Buffer.from(json).toString("base64");
}

async function registerWithEmail(email, password) {
  if (useMockAuth) {
    if (mockUsers.has(email)) {
      const error = new Error("EMAIL_EXISTS");
      error.response = {
        data: {
          error: {
            message: "EMAIL_EXISTS",
          },
        },
      };
      throw error;
    }

    const localId = String(mockUsers.size + 1);
    const tokenPayload = {
      uid: localId,
      email,
    };

    const idToken = createMockToken(tokenPayload);

    mockUsers.set(email, {
      localId,
      email,
      password,
    });

    return {
      localId,
      idToken,
    };
  }

  const url = `${baseUrl}/accounts:signUp?key=${apiKey}`;

  const response = await axios.post(url, {
    email,
    password,
    returnSecureToken: true,
  });

  return response.data;
}

async function loginWithEmail(email, password) {
  if (useMockAuth) {
    const user = mockUsers.get(email);

    if (!user) {
      const error = new Error("EMAIL_NOT_FOUND");
      error.response = {
        data: {
          error: {
            message: "EMAIL_NOT_FOUND",
          },
        },
      };
      throw error;
    }

    if (user.password !== password) {
      const error = new Error("INVALID_PASSWORD");
      error.response = {
        data: {
          error: {
            message: "INVALID_PASSWORD",
          },
        },
      };
      throw error;
    }

    const tokenPayload = {
      uid: user.localId,
      email: user.email,
    };

    const idToken = createMockToken(tokenPayload);

    return {
      localId: user.localId,
      idToken,
    };
  }

  const url = `${baseUrl}/accounts:signInWithPassword?key=${apiKey}`;

  const response = await axios.post(url, {
    email,
    password,
    returnSecureToken: true,
  });

  return response.data;
}

module.exports = {
  registerWithEmail,
  loginWithEmail,
};
