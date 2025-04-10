/**
 * Nigel Agent Workflow Demo with Project Management and Estimation & Sales
 * 
 * This script demonstrates a typical workflow where Nigel assists with both
 * Project Management and Estimation & Sales tasks in an integrated fashion.
 */

import { processNigelQuery } from "../server/nigelService";

interface NigelResponse {
  message: string;
  data?: any;
  context?: string;
}

// Mock function to simulate Nigel's responses
async function mockNigelProcess(query: string, userId: number): Promise<NigelResponse> {
  console.log(`Processing query: "${query}" for user ${userId}`);
  
  // Simple context determination based on keywords
  const isPMQuery = query.toLowerCase().includes("project") || 
                    query.toLowerCase().includes("task") || 
                    query.toLowerCase().includes("sprint");
                    
  const isEstQuery = query.toLowerCase().includes("estimation") || 
                     query.toLowerCase().includes("cost") || 
                     query.toLowerCase().includes("erp");
                     
  let context = "general";
  if (isPMQuery) context = "project_management";
  if (isEstQuery) context = "estimation_sales";
  
  // Placeholder response based on context
  let response: NigelResponse = {
    message: "I don't understand that query.",
    context
  };
  
  // Project Management responses
  if (context === "project_management") {
    if (query.includes("active projects")) {
      response = {
        message: "Here are your active projects:",
        data: [
          { id: 1, name: "Website Redesign", status: "In Progress", completion: "65%" },
          { id: 2, name: "Mobile App Development", status: "In Progress", completion: "30%" },
          { id: 3, name: "API Integration", status: "Planning", completion: "10%" }
        ],
        context
      };
    } else if (query.includes("deadline")) {
      response = {
        message: "Project X has the following deadlines:",
        data: {
          project: "Project X",
          milestones: [
            { name: "Design Phase", deadline: "May 15, 2025" },
            { name: "Development", deadline: "July 30, 2025" },
            { name: "Testing", deadline: "August 15, 2025" },
            { name: "Launch", deadline: "September 1, 2025" }
          ]
        },
        context
      };
    }
  }
  
  // Estimation & Sales responses
  if (context === "estimation_sales") {
    if (query.includes("pending estimations")) {
      response = {
        message: "Here are your pending estimations:",
        data: [
          { id: 101, client: "Acme Corp", project: "Website Overhaul", amount: "$75,000", status: "Awaiting Approval" },
          { id: 102, client: "TechStart", project: "Mobile App", amount: "$120,000", status: "In Review" },
          { id: 103, client: "Global Services", project: "API Development", amount: "$45,000", status: "Draft" }
        ],
        context
      };
    } else if (query.includes("erp sync")) {
      response = {
        message: "The last ERP synchronization was completed on April 8, 2025 at 3:45 PM. All systems are in sync.",
        data: {
          lastSync: "2025-04-08T15:45:00",
          status: "Success",
          recordsSynced: 127
        },
        context
      };
    }
  }
  
  return response;
}

async function demonstrateWorkflow() {
  console.log("==== Nigel Agent Integrated Workflow Demo ====");
  console.log("This demonstration shows how Nigel can assist with both Project Management and Estimation & Sales tasks.\n");
  
  const userId = 1; // Mock user ID
  
  // Workflow scenario: A project manager needs to check on projects and related estimations
  
  // Step 1: Query active projects
  console.log("USER: Show me my active projects");
  const projectsResponse = await mockNigelProcess("Show me my active projects", userId);
  console.log(`NIGEL (${projectsResponse.context}): ${projectsResponse.message}`);
  console.table(projectsResponse.data || []);
  
  console.log("\n----- Context Switch -----\n");
  
  // Step 2: Check estimation for a specific project
  console.log("USER: What's the estimation status for the Mobile App project?");
  const estimationResponse = await mockNigelProcess("What's the estimation status for the Mobile App project?", userId);
  console.log(`NIGEL (${estimationResponse.context}): ${estimationResponse.message}`);
  console.table(estimationResponse.data || []);
  
  console.log("\n----- Detailed Information -----\n");
  
  // Step 3: Get more detailed project information
  console.log("USER: Show me the deadlines for Project X");
  const deadlinesResponse = await mockNigelProcess("Show me the deadlines for Project X", userId);
  console.log(`NIGEL (${deadlinesResponse.context}): ${deadlinesResponse.message}`);
  if (deadlinesResponse.data?.milestones) {
    console.table(deadlinesResponse.data.milestones);
  }
  
  console.log("\n----- ERP Integration -----\n");
  
  // Step 4: Check ERP sync status
  console.log("USER: When was the last ERP sync?");
  const erpResponse = await mockNigelProcess("When was the last ERP sync?", userId);
  console.log(`NIGEL (${erpResponse.context}): ${erpResponse.message}`);
  if (erpResponse.data) {
    console.log(`Last sync: ${erpResponse.data.lastSync}`);
    console.log(`Status: ${erpResponse.data.status}`);
    console.log(`Records synced: ${erpResponse.data.recordsSynced}`);
  }
  
  console.log("\n==== Workflow Demo Completed ====");
  console.log("This demonstrates how Nigel can seamlessly work with both Project Management and Estimation & Sales modules.");
  console.log("The context switching and integrated data access enable a smooth user experience across different domains.");
}

// Run the demonstration
demonstrateWorkflow();