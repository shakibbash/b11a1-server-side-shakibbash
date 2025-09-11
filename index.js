// --------------------- SERVER SETUP ---------------------
const express = require("express");
const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");
require("dotenv").config();
const cors = require("cors");
const admin = require("firebase-admin");

const app = express();
const port = process.env.PORT || 3000;



// --------------------- MIDDLEWARE ---------------------
app.use(cors());
app.use(express.json());



// --------------------- MONGODB SETUP ---------------------
const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.oeuxqwy.mongodb.net/?retryWrites=true&w=majority`;
const client = new MongoClient(uri, {
  serverApi: { version: ServerApiVersion.v1 },
});

// --------------------- START SERVER ---------------------
async function startServer() {
  try {
    await client.connect();
    const eventsCollection = client.db("riseandserveDB").collection("events");
    console.log("✅ MongoDB connected");

    // --------------------- ROUTES ---------------------

    // Root
    app.get("/", (req, res) => res.send("Rise and Serve API Running 🚀"));

    // --------------------- PUBLIC ROUTES ---------------------
    app.get("/events", async (req, res) => {
      try {
        const events = await eventsCollection.find().toArray();
        res.json(events);
      } catch (err) {
        res.status(500).json({ error: "Failed to fetch events" });
      }
    });

    
    // --------------------- START SERVER ---------------------
    app.listen(port, () => console.log(`Server running on port ${port} 🚀`));
  } catch (err) {
    console.error("MongoDB connection error:", err);
  }
}

startServer();
