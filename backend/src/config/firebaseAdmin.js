const admin = require("firebase-admin");

function createInMemoryDb() {
  const collections = new Map();
  let autoId = 0;

  function getCollection(name) {
    if (!collections.has(name)) {
      collections.set(name, new Map());
    }
    return collections.get(name);
  }

  function generateId() {
    autoId += 1;
    return String(autoId);
  }

  function makeDocRef(collectionName, id) {
    const collection = getCollection(collectionName);
    const docId = id || generateId();

    return {
      id: docId,
      async get() {
        const value = collection.get(docId);
        return {
          id: docId,
          exists: Boolean(value),
          data() {
            return value;
          },
        };
      },
      async set(data) {
        collection.set(docId, data);
      },
      async update(updates) {
        const previous = collection.get(docId) || {};
        const next = Object.assign({}, previous, updates);
        collection.set(docId, next);
      },
      async delete() {
        collection.delete(docId);
      },
    };
  }

  function applyFilters(docs, filters) {
    if (!filters || !filters.length) {
      return docs;
    }

    let result = docs;

    for (const filter of filters) {
      const field = filter.field;
      const op = filter.op;
      const value = filter.value;

      if (op === "==") {
        result = result.filter((doc) => {
          const data = doc.data();
          return data && data[field] === value;
        });
      } else if (op === "array-contains") {
        result = result.filter((doc) => {
          const data = doc.data();
          const fieldValue = data && data[field];
          return Array.isArray(fieldValue) && fieldValue.includes(value);
        });
      } else if (op === "in" && Array.isArray(value)) {
        result = result.filter((doc) => {
          const data = doc.data();
          const fieldValue = data && data[field];
          return value.includes(fieldValue);
        });
      }
    }

    return result;
  }

  function makeQuery(collectionName, filters, orderByField, orderByDirection, limitCount) {
    return {
      where(field, op, value) {
        const nextFilters = filters ? filters.slice() : [];
        nextFilters.push({ field, op, value });
        return makeQuery(collectionName, nextFilters, orderByField, orderByDirection, limitCount);
      },
      orderBy(field, direction) {
        const dir = direction || "asc";
        return makeQuery(collectionName, filters, field, dir, limitCount);
      },
      limit(count) {
        return makeQuery(collectionName, filters, orderByField, orderByDirection, count);
      },
      async get() {
        const collection = getCollection(collectionName);
        const docs = [];

        collection.forEach((value, key) => {
          docs.push({
            id: key,
            data() {
              return value;
            },
          });
        });

        let filtered = applyFilters(docs, filters);

        if (orderByField) {
          const factor = orderByDirection === "desc" ? -1 : 1;
          filtered = filtered.slice().sort((a, b) => {
            const aValue = a.data()[orderByField];
            const bValue = b.data()[orderByField];

            if (aValue === bValue) {
              return 0;
            }

            if (aValue == null) {
              return -1 * factor;
            }

            if (bValue == null) {
              return 1 * factor;
            }

            if (aValue < bValue) {
              return -1 * factor;
            }

            return 1 * factor;
          });
        }

        if (typeof limitCount === "number") {
          filtered = filtered.slice(0, limitCount);
        }

        return {
          docs: filtered,
        };
      },
    };
  }

  return {
    collection(name) {
      const collectionName = name;

      return {
        doc(id) {
          return makeDocRef(collectionName, id);
        },
        where(field, op, value) {
          return makeQuery(collectionName, [{ field, op, value }], null, "asc", null);
        },
        orderBy(field, direction) {
          return makeQuery(collectionName, [], field, direction || "asc", null);
        },
        limit(count) {
          return makeQuery(collectionName, [], null, "asc", count);
        },
        async get() {
          return makeQuery(collectionName, [], null, "asc", null).get();
        },
      };
    },
    batch() {
      const operations = [];

      return {
        set(docRef, data) {
          operations.push({
            type: "set",
            docRef,
            data,
          });
        },
        update(docRef, updates) {
          operations.push({
            type: "update",
            docRef,
            updates,
          });
        },
        delete(docRef) {
          operations.push({
            type: "delete",
            docRef,
          });
        },
        async commit() {
          for (const operation of operations) {
            if (operation.type === "set") {
              await operation.docRef.set(operation.data);
            } else if (operation.type === "update") {
              await operation.docRef.update(operation.updates);
            } else if (operation.type === "delete") {
              await operation.docRef.delete();
            }
          }
        },
      };
    },
    async runTransaction(handler) {
      const transaction = {
        async get(docRef) {
          return docRef.get();
        },
        async set(docRef, data) {
          return docRef.set(data);
        },
        async update(docRef, updates) {
          return docRef.update(updates);
        },
        async delete(docRef) {
          return docRef.delete();
        },
      };

      const result = await handler(transaction);
      return result;
    },
  };
}

function initializeFirestore() {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  let privateKey = process.env.FIREBASE_PRIVATE_KEY;

  const hasServiceAccount = projectId && clientEmail && privateKey;

  if (!hasServiceAccount) {
    return null;
  }

  try {
    if (!admin.apps.length) {
      if (privateKey.includes("\\n")) {
        privateKey = privateKey.replace(/\\n/g, "\n");
      }

      admin.initializeApp({
        credential: admin.credential.cert({
          projectId,
          clientEmail,
          privateKey,
        }),
      });
    }

    return admin.firestore();
  } catch (error) {
    console.warn("Firebase Admin initialization failed, falling back to in-memory store:", error.message);
    return null;
  }
}

let db = initializeFirestore();

if (!db) {
  db = createInMemoryDb();
}

module.exports = {
  admin,
  db,
};
