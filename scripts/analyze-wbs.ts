/**
 * WBS Template Analysis Script
 */

import XLSX from 'xlsx';
import path from 'path';
import fs from 'fs';

const filePath = path.resolve('attached_assets', 'WBS Template.xlsx');
console.log(`Reading Excel file from: ${filePath}`);

// Check if file exists
if (!fs.existsSync(filePath)) {
  console.error('Error: WBS Template file not found!');
  process.exit(1);
}

// Read the Excel file
try {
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
} catch (error) {
  console.error('Error analyzing WBS Template:', error);
}