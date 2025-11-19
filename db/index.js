require("dotenv").config();
const { ObjectId, MongoClient } = require("mongodb");
const recordUtils = require("./record");
const vaultEvents = require("../events");

const uri = process.env.MONGO_URI;
const client = new MongoClient(uri);
let db;

async function connectDB() {
  if (!db) {
    await client.connect();
    db = client.db(process.env.DB_NAME || "vaultDB");
  }
  return db;
}

async function addRecord({ name, value }) {
  recordUtils.validateRecord({ name, value });

  const db = await connectDB();
  const record = {
    name,
    value,
    createdAt: new Date()
  };

  const result = await db.collection("records").insertOne(record);
  record.id = result.insertedId.toString();
  return record;
}

async function listRecords() {
  const db = await connectDB();
  const records = await db.collection("records").find().toArray();
  return records.map(r => ({
    id: r._id.toString(),
    name: r.name,
    value: r.value,
    createdAt: r.createdAt
  }));
}

async function updateRecord(id, newName, newValue) {
  const db = await connectDB();
  return await db.collection("records").findOneAndUpdate(
    { _id: new ObjectId(id) },
    { $set: { name: newName, value: newValue } },
    { returnDocument: "after" }
  );
}

async function deleteRecord(id) {
  const db = await connectDB();

  const record = await db.collection("records").findOne({ _id: new ObjectId(id) });
  if (!record) return null;

  await db.collection("records").deleteOne({ _id: new ObjectId(id) });
  return record;
}

module.exports = { addRecord, listRecords, updateRecord, deleteRecord };

