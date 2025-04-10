import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/context/AuthContext";
import { motion } from "framer-motion";
import { 
  Shield, 
  Users, 
  CheckSquare, 
  LayoutDashboard, 
  BarChart,
  FolderKanban,
  LayoutPanelLeft,
  FileStack,
  UserCog,
  Database,
  FileText
} from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface LayoutProps {
  children: ReactNode;
}

export const Layout = ({ children }: LayoutProps) => {
  const [location] = useLocation();
  const { user } = useAuth();
  
  const mainNavItems = [
    { path: "/", label: "Dashboard", icon: <LayoutDashboard className="h-5 w-5" /> },
    { path: "/team", label: "Team", icon: <Users className="h-5 w-5" /> },
    { path: "/engagement", label: "Verification", icon: <CheckSquare className="h-5 w-5" /> },
    { path: "/project-management", label: "Project Management", icon: <FolderKanban className="h-5 w-5" /> },
    { path: "/estimation-sales", label: "Estimation & Sales", icon: <FileStack className="h-5 w-5" /> },
  ];
  
  // Project Management navigation items
  const projectManagementNavItems = [
    { path: "/project-management/portfolio", label: "Portfolio", icon: <LayoutPanelLeft className="h-5 w-5" /> },
    { path: "/project-management/projects", label: "Projects", icon: <FolderKanban className="h-5 w-5" /> },
    { path: "/project-management/resources", label: "Resources", icon: <UserCog className="h-5 w-5" /> },
    { path: "/project-management/erp", label: "ERP Integration", icon: <Database className="h-5 w-5" /> },
  ];
  
  // Estimation & Sales navigation items
  const estimationSalesNavItems = [
    { path: "/estimation-sales/estimations", label: "Estimations", icon: <FileStack className="h-5 w-5" /> },
    { path: "/estimation-sales/estimations/new", label: "New Estimation", icon: <FileStack className="h-5 w-5" /> },
    { path: "/estimation-sales/erp", label: "ERP Integration", icon: <Database className="h-5 w-5" /> },
  ];
  
  // Security and advanced features are only visible to administrators
  const securityNavItems = user && user.role === 'Administrator' ? [
    { path: "/security", label: "Security", icon: <Shield className="h-5 w-5" /> },
    // Add more admin-only sections here
  ] : [];
  
  return (
    <div className="flex min-h-screen bg-obsidian">
      {/* Sidebar Navigation */}
      <motion.div 
        className="w-16 md:w-64 bg-obsidian-dark border-r border-obsidian-light flex flex-col"
        initial={{ x: -20, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 0.3 }}
      >
        {/* Logo and title */}
        <div className="p-4 border-b border-obsidian-light">
          <div className="flex items-center">
            <div className="w-8 h-8 rounded-full bg-obsidian border border-phosphor flex items-center justify-center">
              <span className="text-phosphor text-xs font-alien">ES</span>
            </div>
            <h1 className="text-phosphor font-alien tracking-wider ml-3 hidden md:block">ESCO</h1>
          </div>
          <div className="text-static-dark text-xs mt-1 hidden md:block font-mono">
            COMMAND INTERFACE v2.1.7
          </div>
        </div>
        
        {/* Main navigation */}
        <div className="flex-1 py-6">
          <div className="space-y-1 px-2">
            {mainNavItems.map((item) => (
              <Link 
                key={item.path}
                href={item.path}
                className={`flex items-center px-2 py-3 rounded-md text-sm font-medium ${
                  location === item.path || 
                  (item.path === "/project-management" && location.startsWith("/project-management")) ||
                  (item.path === "/estimation-sales" && location.startsWith("/estimation-sales"))
                    ? "bg-phosphor bg-opacity-10 text-phosphor"
                    : "text-static hover:bg-obsidian-light"
                }`}
              >
                <div className="mr-3">{item.icon}</div>
                <span className="hidden md:block">{item.label}</span>
              </Link>
            ))}
          </div>

          {/* Project Management navigation */}
          <div className="mt-8 mb-2 px-4 hidden md:block">
            <Link href="/project-management" className="hover:underline">
              <p className="text-static-dark text-xs font-medium uppercase tracking-wider">
                Project Management
              </p>
            </Link>
          </div>
          <div className="space-y-1 px-2">
            {projectManagementNavItems.map((item) => (
              <Link 
                key={item.path}
                href={item.path}
                className={`flex items-center px-2 py-3 rounded-md text-sm font-medium ${
                  location === item.path || location.startsWith(item.path + '/')
                    ? "bg-phosphor bg-opacity-10 text-phosphor"
                    : "text-static hover:bg-obsidian-light"
                }`}
              >
                <div className="mr-3">{item.icon}</div>
                <span className="hidden md:block">{item.label}</span>
              </Link>
            ))}
          </div>
          
          {/* Estimation & Sales navigation */}
          <div className="mt-8 mb-2 px-4 hidden md:block">
            <Link href="/estimation-sales" className="hover:underline">
              <p className="text-static-dark text-xs font-medium uppercase tracking-wider">
                Estimation & Sales
              </p>
            </Link>
          </div>
          <div className="space-y-1 px-2">
            {estimationSalesNavItems.map((item) => (
              <Link 
                key={item.path}
                href={item.path}
                className={`flex items-center px-2 py-3 rounded-md text-sm font-medium ${
                  location === item.path || location.startsWith(item.path + '/')
                    ? "bg-phosphor bg-opacity-10 text-phosphor"
                    : "text-static hover:bg-obsidian-light"
                }`}
              >
                <div className="mr-3">{item.icon}</div>
                <span className="hidden md:block">{item.label}</span>
              </Link>
            ))}
          </div>
          
          {/* Security section - admin only */}
          {securityNavItems.length > 0 && (
            <>
              <div className="mt-8 mb-2 px-4 hidden md:block">
                <p className="text-static-dark text-xs font-medium uppercase tracking-wider">
                  Administration
                </p>
              </div>
              <div className="space-y-1 px-2">
                {securityNavItems.map((item) => (
                  <Link 
                    key={item.path}
                    href={item.path}
                    className={`flex items-center px-2 py-3 rounded-md text-sm font-medium ${
                      location === item.path
                        ? "bg-phosphor bg-opacity-10 text-phosphor"
                        : "text-static hover:bg-obsidian-light"
                    }`}
                  >
                    <div className="mr-3">{item.icon}</div>
                    <span className="hidden md:block">
                      {item.label}
                      {item.path === "/security" && (
                        <Badge variant="destructive" className="ml-2 text-[10px] px-1">
                          ADMIN
                        </Badge>
                      )}
                    </span>
                  </Link>
                ))}
              </div>
            </>
          )}
        </div>
        
        {/* User info */}
        <div className="p-4 border-t border-obsidian-light">
          <div className="flex items-center">
            <div className="w-8 h-8 rounded-full bg-amber bg-opacity-10 border border-amber flex items-center justify-center text-amber">
              {(user?.codeName || '').substring(0, 2).toUpperCase() || '--'}
            </div>
            <div className="ml-3 hidden md:block">
              <p className="text-static text-sm font-medium">{user?.codeName || 'Unknown Agent'}</p>
              <p className="text-static-dark text-xs">{user?.role || 'Unauthorized'}</p>
            </div>
          </div>
        </div>
      </motion.div>
      
      {/* Main Content */}
      <main className="flex-1 overflow-auto">
        {children}
      </main>
    </div>
  );
};