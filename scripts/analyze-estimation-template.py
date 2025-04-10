#!/usr/bin/env python3
"""
Estimation Template Analysis Script

This script analyzes the Excel template for project estimation to understand
its structure and determine what data models are needed for the estimation
and sales functionality.
"""

import pandas as pd
import os
import json
import sys
from datetime import datetime

def analyze_excel_file(filepath):
    """
    Analyze the Excel file structure and extract key information
    """
    print(f"Analyzing file: {filepath}")
    
    try:
        # Read the Excel file
        xl = pd.ExcelFile(filepath)
        
        # Get all sheet names
        sheet_names = xl.sheet_names
        print(f"Found {len(sheet_names)} sheets: {', '.join(sheet_names)}")
        
        # Store structure data
        structure = {
            "sheets": [],
            "data_models": [],
            "relations": []
        }
        
        # Analyze each sheet
        for sheet_name in sheet_names:
            print(f"\nAnalyzing sheet: {sheet_name}")
            
            try:
                # Read the sheet
                df = pd.read_excel(filepath, sheet_name=sheet_name)
                
                # Basic sheet info
                num_rows, num_cols = df.shape
                print(f"  Rows: {num_rows}, Columns: {num_cols}")
                
                # Get column names
                columns = list(df.columns)
                
                # Extract a sample of data
                sample_data = df.head(5).to_dict(orient='records')
                
                # Add sheet info to structure
                sheet_info = {
                    "name": sheet_name,
                    "rows": num_rows,
                    "columns": columns,
                    "sample_data": sample_data if num_rows > 0 else []
                }
                structure["sheets"].append(sheet_info)
                
                # Identify potential data models
                if num_rows > 0:
                    model_name = sheet_name.replace(" ", "")
                    fields = []
                    
                    for col in columns:
                        if pd.notna(col):
                            col_str = str(col)
                            data_type = "string"
                            
                            # Try to determine field type from data
                            sample_values = df[col].dropna().head(10).tolist()
                            
                            if len(sample_values) > 0:
                                first_value = sample_values[0]
                                if isinstance(first_value, (int, float)) and all(isinstance(x, (int, float)) for x in sample_values):
                                    if all(isinstance(x, int) or x.is_integer() for x in sample_values):
                                        data_type = "integer"
                                    else:
                                        data_type = "float"
                                elif isinstance(first_value, datetime):
                                    data_type = "datetime"
                                elif isinstance(first_value, bool) or (isinstance(first_value, str) and first_value.lower() in ('true', 'false')):
                                    data_type = "boolean"
                            
                            fields.append({
                                "name": col_str.replace(" ", "_").lower(),
                                "original_name": col_str,
                                "type": data_type
                            })
                    
                    # Add model to data models
                    structure["data_models"].append({
                        "name": model_name,
                        "source_sheet": sheet_name,
                        "fields": fields
                    })
            
            except Exception as e:
                print(f"  Error analyzing sheet {sheet_name}: {str(e)}")
        
        # Identify relationships between models based on column names
        for i, model1 in enumerate(structure["data_models"]):
            model1_name = model1["name"].lower()
            model1_fields = [f["name"].lower() for f in model1["fields"]]
            
            for j, model2 in enumerate(structure["data_models"]):
                if i == j:
                    continue
                    
                model2_name = model2["name"].lower()
                model2_fields = [f["name"].lower() for f in model2["fields"]]
                
                # Check for ID fields that might indicate relationships
                for field in model2_fields:
                    if field == f"{model1_name}_id" or field == f"{model1_name.rstrip('s')}_id":
                        structure["relations"].append({
                            "from_model": model2["name"],
                            "to_model": model1["name"],
                            "type": "many_to_one",
                            "field": field
                        })
                    
                # Check for array fields that might indicate relationships
                for field in model1_fields:
                    if field == f"{model2_name}" or field == f"{model2_name}_list":
                        structure["relations"].append({
                            "from_model": model1["name"],
                            "to_model": model2["name"],
                            "type": "one_to_many",
                            "field": field
                        })
        
        # Save the structure to a JSON file for further analysis
        output_file = os.path.splitext(filepath)[0] + "_analysis.json"
        with open(output_file, 'w') as f:
            json.dump(structure, f, indent=2, default=str)
        
        print(f"\nAnalysis completed. Results saved to {output_file}")
        
        # Print summary of data models
        print("\nIdentified Data Models:")
        for model in structure["data_models"]:
            print(f"- {model['name']} ({len(model['fields'])} fields)")
        
        # Print summary of relationships
        if structure["relations"]:
            print("\nIdentified Relationships:")
            for relation in structure["relations"]:
                print(f"- {relation['from_model']} -> {relation['to_model']} ({relation['type']})")
        
        return structure
        
    except Exception as e:
        print(f"Error analyzing file: {str(e)}")
        return None

if __name__ == "__main__":
    if len(sys.argv) > 1:
        file_path = sys.argv[1]
    else:
        file_path = "attached_assets/TMPL - Project X Estimate and Job Setup with Acumatica Import.xlsm"  # Default path
    
    if not os.path.exists(file_path):
        print(f"File not found: {file_path}")
        sys.exit(1)
    
    analyze_excel_file(file_path)