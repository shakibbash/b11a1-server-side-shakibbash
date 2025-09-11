// --------------------- SERVER SETUP ---------------------
const express = require("express");
const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");
require("dotenv").config();
const cors = require("cors");
const admin = require("firebase-admin");

const app = express();
const port = process.env.PORT || 3000;

// --------------------- FIREBASE ADMIN ---------------------
const serviceAccount = require("./firebase-admin-key.json");

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

// --------------------- MIDDLEWARE ---------------------
app.use(cors());
app.use(express.json());

// Firebase token verification middleware
const verifyFirebaseToken = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    return res.status(400).json({ error: "Bad Request: Missing token" });
  }

  const token = authHeader.split(" ")[1];
  try {
    const decoded = await admin.auth().verifyIdToken(token);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ error: "Unauthorized: Invalid token" });
  }
};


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
    // Search events
    app.get("/event-search", async (req, res) => {
      try {
        const { search, type } = req.query;
        let query = {};
        if (search) query.title = { $regex: search, $options: "i" };
        if (type && type !== "All") query.eventType = type;

        const now = new Date();
        const events = await eventsCollection.find(query).toArray();
        const upcomingEvents = events.filter((e) => new Date(e.eventDate) >= now);

        res.json(upcomingEvents);
      } catch (err) {
        res.status(500).json({ error: "Failed to fetch events" });
      }
    });
      // --------------------- PROTECTED ROUTES ---------------------

    app.get("/events/joined", verifyFirebaseToken, async (req, res) => {
      try {
        const email = req.user.email;
        const joinedEvents = await eventsCollection
          .find({ "participants.email": email })
          .sort({ eventDate: 1 })
          .toArray();
        res.json(joinedEvents);
      } catch (err) {
        res.status(500).json({ error: "Failed to fetch events" });
      }
    });

    app.get("/events/creator/:email", verifyFirebaseToken, async (req, res) => {
      try {
        const email = req.params.email;
        const userEvents = await eventsCollection.find({ creatorEmail: email }).toArray();
        res.json(userEvents);
      } catch (err) {
        res.status(500).json({ error: "Failed to fetch events" });
      }
    });
    // Create a new event
    app.post("/events", verifyFirebaseToken, async (req, res) => {
      try {
        const eventData = {
          ...req.body,
          creatorEmail: req.user.email,
          participants: [],
          createdAt: new Date(),
        };
        const result = await eventsCollection.insertOne(eventData);
        res.json(result);
      } catch (err) {
        res.status(500).json({ error: "Failed to create event" });
      }
    });
     // Join an event
        app.post("/events/:id/join", verifyFirebaseToken, async (req, res) => {
          let eventId;
          try {
            eventId = new ObjectId(req.params.id);
          } catch {
            return res.status(400).json({ error: "Invalid event ID" });
          }
    
          try {
            const userEmail = req.user.email;
            const displayName = req.user.name || req.user.email;
    
            const event = await eventsCollection.findOne({ _id: eventId });
            if (!event) return res.status(404).json({ error: "Event not found" });
    
            const participants = Array.isArray(event.participants) ? event.participants : [];
            if (participants.some((p) => p.email === userEmail))
              return res.status(400).json({ error: "Already joined" });
    
            await eventsCollection.updateOne(
              { _id: eventId },
              { $push: { participants: { email: userEmail, displayName } } }
            );
    
            res.json({ success: true, message: "Joined successfully" });
          } catch (err) {
            res.status(500).json({ error: "Failed to join event" });
          }
        });


       // Dynamic route last
           app.get("/events/:id",verifyFirebaseToken, async (req, res) => {
             let eventId;
             try {
               eventId = new ObjectId(req.params.id);
             } catch {
               return res.status(400).json({ error: "Invalid event ID" });
             }
       
             try {
               const event = await eventsCollection.findOne({ _id: eventId });
               if (!event) return res.status(404).json({ error: "Event not found" });
               res.json(event);
             } catch (err) {
               res.status(500).json({ error: "Failed to fetch event" });
             }
           }); 
      // Update event
        app.put("/events/:id", verifyFirebaseToken, async (req, res) => {
          let eventId;
          try {
            eventId = new ObjectId(req.params.id);
          } catch {
            return res.status(400).json({ error: "Invalid event ID" });
          }
    
          try {
            const { title, eventType, location, eventDate, thumbnail } = req.body;
            const result = await eventsCollection.updateOne(
              { _id: eventId, creatorEmail: req.user.email },
              { $set: { title, eventType, location, eventDate, thumbnail } }
            );
    
            if (result.modifiedCount > 0) res.json({ success: true });
            else res.status(404).json({ success: false, message: "Event not found or not authorized" });
          } catch (err) {
            res.status(500).json({ error: "Failed to update event" });
          }
        });
    // Delete event
       app.delete("/events/:id", verifyFirebaseToken, async (req, res) => {
         let eventId;
         try {
           eventId = new ObjectId(req.params.id);
         } catch {
           return res.status(400).json({ error: "Invalid event ID" });
         }
   
         try {
           const result = await eventsCollection.deleteOne({
             _id: eventId,
             creatorEmail: req.user.email,
           });
   
           if (result.deletedCount > 0) res.json({ success: true });
           else res.status(404).json({ success: false, message: "Event not found or not authorized" });
         } catch (err) {
           res.status(500).json({ error: "Failed to delete event" });
         }
       });
           
    // --------------------- START SERVER ---------------------
    app.listen(port, () => console.log(`Server running on port ${port} 🚀`));
  } catch (err) {
    console.error("MongoDB connection error:", err);
  }
}

startServer();
