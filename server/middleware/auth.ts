import { Request, Response, NextFunction } from "express";
import { storage } from "../storage";

/**
 * Authentication middleware for Express routes
 * Ensures that the user is authenticated before accessing protected routes
 */
export const isAuthenticated = async (req: Request, res: Response, next: NextFunction) => {
  // Check if user is authenticated
  if (!req.session || !req.session.userId) {
    console.log("Unauthorized: No session or userId found");
    return res.status(401).json({ message: "Unauthorized" });
  }
  
  // Attach user to request
  const user = await storage.getUser(req.session.userId);
  if (!user) {
    console.log("Unauthorized: User not found for ID:", req.session.userId);
    return res.status(401).json({ message: "User not found" });
  }
  
  req.user = user;
  next();
};