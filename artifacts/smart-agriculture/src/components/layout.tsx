import { Link, useLocation } from "wouter";
import { 
  LayoutDashboard, 
  Sprout, 
  TrendingUp, 
  Droplet, 
  CloudRain, 
  LineChart, 
  Bug,
  ThermometerSun
} from "lucide-react";
import { cn } from "@/lib/utils";
import React from "react";

const navItems = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/crop", label: "Crop Recommendation", icon: Sprout },
  { href: "/yield", label: "Yield Prediction", icon: TrendingUp },
  { href: "/soil", label: "Soil Analysis", icon: ThermometerSun },
  { href: "/irrigation", label: "Irrigation Advisory", icon: Droplet },
  { href: "/weather", label: "Weather Alerts", icon: CloudRain },
  { href: "/market", label: "Market Trends", icon: LineChart },
  { href: "/disease", label: "Disease Detection", icon: Bug },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <aside className="w-64 bg-sidebar flex-shrink-0 flex flex-col border-r border-sidebar-border">
        <div className="h-16 flex items-center px-6 border-b border-sidebar-border">
          <Sprout className="w-6 h-6 text-sidebar-primary mr-3" />
          <span className="text-sidebar-foreground font-bold text-lg tracking-tight">AgriIntel</span>
        </div>
        <nav className="flex-1 overflow-y-auto py-4">
          <ul className="space-y-1 px-3">
            {navItems.map((item) => {
              const isActive = location === item.href;
              return (
                <li key={item.href}>
                  <Link 
                    href={item.href} 
                    className={cn(
                      "flex items-center px-3 py-2.5 rounded-md text-sm font-medium transition-colors",
                      isActive 
                        ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-sm" 
                        : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                    )}
                  >
                    <item.icon className={cn("w-5 h-5 mr-3", isActive ? "text-sidebar-primary-foreground" : "text-sidebar-foreground/60")} />
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </aside>
      <main className="flex-1 overflow-y-auto flex flex-col">
        <div className="flex-1 p-8 max-w-7xl mx-auto w-full">
          {children}
        </div>
      </main>
    </div>
  );
}
