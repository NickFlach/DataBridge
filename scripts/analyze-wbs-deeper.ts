/**
 * Deeper Analysis of WBS Template
 */

import XLSX from 'xlsx';
import path from 'path';
import fs from 'fs';

const filePath = path.resolve('attached_assets', 'WBS Template.xlsx');
console.log(`Reading Excel file from: ${filePath}`);

try {
  // Read the entire workbook with options to show formulas
  const workbook = XLSX.readFile(filePath, { cellFormula: true });
  const wbsSheet = workbook.Sheets['WBS'];
  
  console.log("\n=== EXAMINING WBS STRUCTURE ===");
  
  // Get the range of the sheet
  const range = XLSX.utils.decode_range(wbsSheet['!ref'] || 'A1');
  console.log(`Sheet range: ${wbsSheet['!ref']}`);
  
  // Analyze the first few rows to understand the structure
  console.log("\n=== KEY ROWS ANALYSIS ===");
  for (let r = 4; r < 10; r++) {
    const rowData = [];
    console.log(`\nROW ${r}:`);
    
    // Only check the first 8 columns which contain the main project data
    for (let c = 0; c <= 7; c++) {
      const cellAddress = XLSX.utils.encode_cell({r, c});
      const cell = wbsSheet[cellAddress];
      if (cell) {
        console.log(`  ${cellAddress}: ${JSON.stringify(cell.v)} (${typeof cell.v})`);
        
        // If this cell has a formula, show it
        if (cell.f) {
          console.log(`    Formula: ${cell.f}`);
        }
      }
    }
  }
  
  // Convert to JSON with specific options to get more structure
  const json = XLSX.utils.sheet_to_json(wbsSheet, { 
    header: "A",
    defval: null,
    blankrows: true
  });
  
  console.log("\n=== PROJECT TASKS ANALYSIS ===");
  const projectTasks = json.slice(4, 10); // Take a few rows from the task area
  
  // Analyze to identify the project tasks structure
  projectTasks.forEach((row, index) => {
    console.log(`\nTask ${index + 1}:`);
    // Log the most important fields (task name, resources, hours, dates)
    if (row['A']) console.log(`  Name: ${row['A']}`);
    if (row['B']) console.log(`  Resource: ${row['B']}`);
    if (row['C']) console.log(`  Planned Hours: ${row['C']}`);
    if (row['D']) console.log(`  Actual Hours: ${row['D']}`);
    if (row['E']) console.log(`  ETC Hours: ${row['E']}`);
    if (row['F']) console.log(`  EAC Hours: ${row['F']}`);
    if (row['H']) console.log(`  Start Date: ${row['H']}`);
    if (row['I']) console.log(`  End Date: ${row['I']}`);
    if (row['K']) console.log(`  Days: ${row['K']}`);
  });
  
  console.log("\n=== DATA MODEL RECOMMENDATIONS ===");
  console.log("Based on the WBS Template analysis, we should create the following data models:");
  console.log("1. Project - Top level entity with name, start date, portfolio association");
  console.log("2. WBS Item - Project tasks with hierarchy, planned/actual hours, dates");
  console.log("3. Resource - People assigned to tasks with roles (PM, Engineer)");
  console.log("4. ERP Integration - Connectors for planned/actual hours");
  console.log("5. Gantt View - Visualization of the project schedule");
  
} catch (error) {
  console.error('Error analyzing WBS Template:', error);
}