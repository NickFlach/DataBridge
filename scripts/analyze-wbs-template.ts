/**
 * WBS Template Analysis Script
 * 
 * This script analyzes the WBS Template Excel file to understand its structure
 * and determine what data models are needed for project management functionality.
 */

import * as XLSX from 'xlsx';
import * as path from 'path';
import * as fs from 'fs';

async function analyzeWbsTemplate() {
  try {
    console.log('Starting WBS Template analysis...');
    
    // Path to the WBS Template Excel file
    const filePath = path.resolve('attached_assets', 'WBS Template.xlsx');
    console.log(`Reading Excel file from: ${filePath}`);
    
    // Check if file exists
    if (!fs.existsSync(filePath)) {
      console.error('Error: WBS Template file not found!');
      return;
    }
    
    // Read the Excel file
    const workbook = XLSX.readFile(filePath);
    
    // Get list of sheet names
    const sheetNames = workbook.SheetNames;
    console.log(`Excel file contains ${sheetNames.length} sheets: ${sheetNames.join(', ')}`);
    
    // Analyze each sheet
    for (const sheetName of sheetNames) {
      console.log(`\n=== Analyzing sheet: ${sheetName} ===`);
      
      // Convert sheet to JSON
      const worksheet = workbook.Sheets[sheetName];
      const json = XLSX.utils.sheet_to_json(worksheet);
      
      // Print out a sample of the data (first 3 rows)
      console.log(`Sample data (first 3 rows):`);
      console.log(json.slice(0, 3));
      
      // Analyze columns
      if (json.length > 0) {
        const sampleRow = json[0] as Record<string, unknown>;
        console.log(`\nColumns found:`);
        Object.keys(sampleRow).forEach(key => {
          console.log(`- ${key}: ${typeof sampleRow[key]} (Example: ${String(sampleRow[key])})`);
        });
      }
      
      // Count rows
      console.log(`\nTotal rows: ${json.length}`);
    }
    
    console.log('\nAnalysis complete! Use this information to design the project management data model.');
    
  } catch (error) {
    console.error('Error analyzing WBS Template:', error);
  }
}

// Run the analysis
analyzeWbsTemplate();