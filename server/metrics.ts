import os from 'os';

// Function to get CPU load
function getCpuLoad(): number {
  const cpus = os.cpus();
  let totalIdle = 0;
  let totalTick = 0;
  
  for (const cpu of cpus) {
    for (const type in cpu.times) {
      totalTick += cpu.times[type as keyof typeof cpu.times];
    }
    totalIdle += cpu.times.idle;
  }
  
  const idle = totalIdle / cpus.length;
  const total = totalTick / cpus.length;
  
  return Math.floor(100 - (idle / total) * 100);
}

// Function to simulate API response time
function getApiResponseTime(): number {
  // Simulate realistic variability in response times
  const baseTime = 150;
  const variability = 80;
  
  return Math.floor(baseTime + Math.random() * variability);
}

// Function to get service health
function getServiceHealth() {
  // Simulate service health metrics
  const dbHealth = Math.floor(95 + Math.random() * 5);
  const apiHealth = Math.floor(90 + Math.random() * 10);
  const webHealth = Math.floor(95 + Math.random() * 5);
  
  // Calculate overall health status
  const averageHealth = (dbHealth + apiHealth + webHealth) / 3;
  let overallStatus = "DEGRADED";
  
  if (averageHealth >= 95) {
    overallStatus = "OPERATIONAL";
  } else if (averageHealth >= 80) {
    overallStatus = "OPTIMAL";
  }
  
  return {
    overall: overallStatus,
    services: {
      db: dbHealth,
      api: apiHealth,
      web: webHealth
    }
  };
}

// Main function to get all system metrics
export async function getSystemMetrics() {
  const cpuLoad = getCpuLoad();
  const apiResponse = getApiResponseTime();
  const serviceHealth = getServiceHealth();
  
  return {
    cpuLoad,
    apiResponse,
    serviceHealth
  };
}
