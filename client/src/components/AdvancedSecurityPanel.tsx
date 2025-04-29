/**
 * Advanced Security Panel Component
 * 
 * This component enhances the security monitoring interface with AI-powered
 * threat detection, network anomaly detection, and data exfiltration monitoring.
 */

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { apiRequest } from '@/lib/queryClient';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { ActivitySquare, AlertTriangle, Brain, Network, ServerCrash, ShieldAlert, Wifi } from 'lucide-react';

interface AdvancedSecurityPanelProps {
  isAdmin: boolean;
}

interface EnhancedThreat {
  threatType: string;
  confidence: number;
  details: string;
  recommendations: string[];
  metadata: Record<string, any>;
}

const AdvancedSecurityPanel: React.FC<AdvancedSecurityPanelProps> = ({ isAdmin }) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [aiAnalysisOpen, setAiAnalysisOpen] = useState(false);
  const [dataToAnalyze, setDataToAnalyze] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<EnhancedThreat | null>(null);

  // Convert threat type to a badge color
  const getThreatColor = (threatType: string) => {
    switch (threatType) {
      case 'AUTHENTICATION_FAILURE':
        return 'bg-amber-500';
      case 'NETWORK_ANOMALY':
        return 'bg-blue-500';
      case 'DATA_EXFILTRATION_ATTEMPT':
        return 'bg-red-500';
      case 'ABNORMAL_API_USAGE':
        return 'bg-purple-500';
      case 'SUSPICIOUS_PATTERN':
        return 'bg-orange-500';
      case 'POTENTIAL_EAVESDROPPING':
        return 'bg-emerald-500';
      default:
        return 'bg-gray-500';
    }
  };

  // Format threat confidence as percentage
  const formatConfidence = (confidence: number) => {
    return `${Math.round(confidence * 100)}%`;
  };

  // AI analysis mutation
  const analyzeThreatMutation = useMutation<{ threatDetected: boolean; analysis: EnhancedThreat }, Error, string>({
    mutationFn: async (data: string) => {
      try {
        // Parse the JSON data or use as-is if parsing fails
        let jsonData;
        try {
          jsonData = JSON.parse(data);
        } catch (e) {
          // If not valid JSON, wrap it in an object
          jsonData = { rawData: data };
        }

        const response = await apiRequest('/api/security/analyze', 'POST', {
          dataToAnalyze: jsonData
        });
        return response as { threatDetected: boolean; analysis: EnhancedThreat };
      } catch (error) {
        console.error('Error during AI analysis:', error);
        throw error;
      }
    },
    onSuccess: (data) => {
      if (data.threatDetected) {
        setAnalysisResult(data.analysis);
        toast({
          title: 'Threat Detected',
          description: `AI analysis detected a ${data.analysis.threatType} threat with ${formatConfidence(data.analysis.confidence)} confidence.`,
          variant: 'destructive'
        });
      } else {
        setAnalysisResult(null);
        toast({
          title: 'Analysis Complete',
          description: 'No significant threats were detected in the provided data.',
          variant: 'default'
        });
      }
      queryClient.invalidateQueries({ queryKey: ['/api/security/threats'] });
      setAnalyzing(false);
    },
    onError: (error) => {
      console.error('AI analysis error:', error);
      toast({
        title: 'Analysis Failed',
        description: 'Failed to analyze the data. Please try again.',
        variant: 'destructive'
      });
      setAnalyzing(false);
    }
  });

  // Handle AI analysis submission
  const handleAnalyzeSubmit = () => {
    if (!dataToAnalyze.trim()) {
      toast({
        title: 'Input Required',
        description: 'Please enter data to analyze.',
        variant: 'default'
      });
      return;
    }

    setAnalyzing(true);
    analyzeThreatMutation.mutate(dataToAnalyze);
  };

  // If not admin, show limited interface
  if (!isAdmin) {
    return (
      <Card className="border-amber-800 bg-gradient-to-br from-obsidian-dark to-obsidian">
        <CardHeader>
          <CardTitle className="text-amber flex items-center">
            <ShieldAlert className="mr-2 h-5 w-5" />
            Advanced Security
          </CardTitle>
          <CardDescription>
            Access to advanced security features requires administrator privileges.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <>
      <Card className="border-amber-800 bg-gradient-to-br from-obsidian-dark to-obsidian">
        <CardHeader>
          <CardTitle className="text-amber flex items-center">
            <ShieldAlert className="mr-2 h-5 w-5" />
            Advanced Security Monitoring
          </CardTitle>
          <CardDescription>
            AI-powered threat detection and network security analysis
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="anomalies">
            <TabsList className="grid w-full grid-cols-3 bg-obsidian-light">
              <TabsTrigger value="anomalies" className="text-xs">
                <Network className="h-4 w-4 mr-1" /> Network Anomalies
              </TabsTrigger>
              <TabsTrigger value="exfiltration" className="text-xs">
                <ServerCrash className="h-4 w-4 mr-1" /> Data Exfiltration
              </TabsTrigger>
              <TabsTrigger value="eavesdropping" className="text-xs">
                <Wifi className="h-4 w-4 mr-1" /> Eavesdropping
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="anomalies" className="space-y-4 pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-medium text-static">Network Anomaly Detection</h3>
                  <p className="text-xs text-static-dark">Monitoring for unusual network patterns and API usage</p>
                </div>
                <Badge className="bg-phosphor text-obsidian">Active</Badge>
              </div>
              
              <div className="space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-static-dark">API Request Pattern Analysis</span>
                  <span className="text-phosphor">ENABLED</span>
                </div>
                <Progress value={100} className="h-1 bg-obsidian-light" />
                
                <div className="flex justify-between items-center text-xs">
                  <span className="text-static-dark">Brute Force Detection</span>
                  <span className="text-phosphor">ENABLED</span>
                </div>
                <Progress value={100} className="h-1 bg-obsidian-light" />
                
                <div className="flex justify-between items-center text-xs">
                  <span className="text-static-dark">API Scanning Detection</span>
                  <span className="text-phosphor">ENABLED</span>
                </div>
                <Progress value={100} className="h-1 bg-obsidian-light" />
              </div>
            </TabsContent>
            
            <TabsContent value="exfiltration" className="space-y-4 pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-medium text-static">Data Exfiltration Monitoring</h3>
                  <p className="text-xs text-static-dark">Detection of unauthorized data access and extraction</p>
                </div>
                <Badge className="bg-phosphor text-obsidian">Active</Badge>
              </div>
              
              <div className="space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-static-dark">Large Response Monitoring</span>
                  <span className="text-phosphor">ENABLED</span>
                </div>
                <Progress value={100} className="h-1 bg-obsidian-light" />
                
                <div className="flex justify-between items-center text-xs">
                  <span className="text-static-dark">Sensitive Data Detection</span>
                  <span className="text-phosphor">ENABLED</span>
                </div>
                <Progress value={100} className="h-1 bg-obsidian-light" />
              </div>
            </TabsContent>
            
            <TabsContent value="eavesdropping" className="space-y-4 pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-medium text-static">Eavesdropping Detection</h3>
                  <p className="text-xs text-static-dark">Identify potential communication interception</p>
                </div>
                <Badge className="bg-phosphor text-obsidian">Active</Badge>
              </div>
              
              <div className="space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-static-dark">Canary Token Protection</span>
                  <span className="text-phosphor">ENABLED</span>
                </div>
                <Progress value={100} className="h-1 bg-obsidian-light" />
                
                <div className="flex justify-between items-center text-xs">
                  <span className="text-static-dark">Connection Monitoring</span>
                  <span className="text-phosphor">ENABLED</span>
                </div>
                <Progress value={100} className="h-1 bg-obsidian-light" />
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
        <CardFooter className="flex justify-between">
          <Button 
            variant="outline" 
            className="border-amber text-amber hover:bg-amber hover:bg-opacity-10 hover:text-amber"
            onClick={() => setAiAnalysisOpen(true)}
          >
            <Brain className="h-4 w-4 mr-2" />
            AI Threat Analysis
          </Button>
          
          <Button 
            variant="outline" 
            className="border-phosphor text-phosphor hover:bg-phosphor hover:bg-opacity-10 hover:text-phosphor"
            onClick={() => queryClient.invalidateQueries({ queryKey: ['/api/security/threats'] })}
          >
            <ActivitySquare className="h-4 w-4 mr-2" />
            Refresh Monitoring
          </Button>
        </CardFooter>
      </Card>
      
      {/* AI Analysis Dialog */}
      <Dialog open={aiAnalysisOpen} onOpenChange={setAiAnalysisOpen}>
        <DialogContent className="bg-obsidian-dark border-amber-800">
          <DialogHeader>
            <DialogTitle className="text-amber flex items-center">
              <Brain className="h-5 w-5 mr-2" />
              AI-Powered Threat Analysis
            </DialogTitle>
            <DialogDescription>
              Analyze network patterns, logs, or suspicious data using AI to detect potential security threats.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <Textarea 
              placeholder="Paste log data, JSON, or potential threat information to analyze..."
              className="h-40 bg-obsidian border-obsidian-light font-mono text-static-dark"
              value={dataToAnalyze}
              onChange={(e) => setDataToAnalyze(e.target.value)}
            />
            
            {analysisResult && (
              <Card className="border-amber-800 bg-obsidian p-4">
                <div className="flex items-center justify-between mb-2">
                  <Badge className={`${getThreatColor(analysisResult.threatType)}`}>
                    {analysisResult.threatType}
                  </Badge>
                  <span className="text-xs text-static-dark">
                    Confidence: {formatConfidence(analysisResult.confidence)}
                  </span>
                </div>
                
                <p className="text-sm text-static mb-2">{analysisResult.details}</p>
                
                {analysisResult.recommendations.length > 0 && (
                  <div className="mt-2">
                    <h4 className="text-xs text-amber mb-1">Recommendations:</h4>
                    <ul className="text-xs text-static-dark space-y-1">
                      {analysisResult.recommendations.map((rec, i) => (
                        <li key={i} className="flex items-start">
                          <AlertTriangle className="h-3 w-3 mr-1 text-amber flex-shrink-0 mt-0.5" />
                          {rec}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </Card>
            )}
          </div>
          
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => setAiAnalysisOpen(false)}
              className="border-static-dark text-static-dark"
            >
              Cancel
            </Button>
            <Button 
              onClick={handleAnalyzeSubmit}
              disabled={analyzing || !dataToAnalyze.trim()}
              className="bg-amber text-obsidian hover:bg-amber-600"
            >
              {analyzing ? 'Analyzing...' : 'Analyze with AI'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default AdvancedSecurityPanel;