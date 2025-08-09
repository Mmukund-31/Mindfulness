import 'dotenv/config';
import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";
import { db, dbType } from "./db";
import { switchToInMemoryStorage } from "./storage";
import { initializeDatabase } from "./init-db";
import { createServer } from "http";

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Fallback to in-memory storage if database fails
async function handleDatabaseFailure() {
  try {
    log("⚠️ Database unavailable, switching to in-memory storage for demo mode");
    switchToInMemoryStorage();
    log("✅ In-memory storage activated");
    return true;
  } catch (error) {
    log("❌ Failed to initialize in-memory storage: " + error);
    return false;
  }
}

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json.bind(res);
  (res as any).json = (bodyJson: any) => {
    capturedJsonResponse = bodyJson;
    return originalResJson(bodyJson);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }

      log(logLine);
    }
  });

  next();
});

(async () => {
  try {
    // Initialize database with fallback
    try {
      await initializeDatabase();
      log(`✅ Database initialized successfully (${dbType})`);
    } catch (dbError) {
      log("⚠️ Database initialization failed, falling back to in-memory storage");
      await handleDatabaseFailure();
    }
    
    await registerRoutes(app);
    const server = createServer(app);

    app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
      const status = err.status || err.statusCode || 500;
      const message = err.message || "Internal Server Error";
      
      log(`Error: ${status} - ${message}`);
      res.status(status).json({ message });
    });

    // importantly only setup vite in development and after
    // setting up all the other routes so the catch-all route
    // doesn't interfere with the other routes
    if (app.get("env") === "development") {
      await setupVite(app, server);
    } else {
      serveStatic(app);
    }

    // ALWAYS serve the app on port 5000
    // this serves both the API and the client.
    // It is the only port that is not firewalled.
    const port = 5000;
    server.listen(port, "0.0.0.0", () => {
      log(`🚀 MindEase application serving on port ${port} with data persistence`);
    });
  } catch (error) {
    console.error('💥 Database failed, switching to in-memory storage:', error);
    try {
      switchToInMemoryStorage();
      const server = (await import('http')).createServer(app);
      await registerRoutes(app);
      if (app.get("env") === "development") {
        await setupVite(app, server);
      } else {
        serveStatic(app);
      }
      const port = 5000;
      server.listen(port, "0.0.0.0", () => {
        log(`🚀 MindEase (in-memory) serving on port ${port}`);
      });
    } catch (e) {
      console.error('💥 Failed to start server after fallback:', e);
      process.exit(1);
    }
  }
})();
