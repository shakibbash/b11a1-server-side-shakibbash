# Server README — Rise And Serve (Assignment-11)

## Project Name

**Rise And Serve — Social Development Events Platform (Server)**

## Live Site

* **Server Production**: [https://b11a11-server-side-shakibbash-ctf8t5uq3.vercel.app](https://b11a11-server-side-shakibbash-ctf8t5uq3.vercel.app)

## Purpose

Handles backend logic for event management, authentication, JWT verification, and CRUD operations on events and users. Provides APIs for the client-side application.

## Key Features

* User registration and login with JWT authentication
* Event creation, update, and view
* Event join functionality and participant tracking
* Search and filter events using MongoDB queries
* Secure credentials using environment variables
* CORS configured for client-server communication

## Dependencies (sample `package.json`)

```json
{
  "express": "^4.18.2",
  "cors": "^2.8.5",
  "dotenv": "^16.3.1",
  "mongoose": "^7.5.1",
  "jsonwebtoken": "^9.0.2",
  "firebase-admin": "^12.3.0",
  "bcryptjs": "^2.4.3",
  "nodemon": "^3.0.1"
}
