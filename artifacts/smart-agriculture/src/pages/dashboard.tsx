import React from "react";
import { PageHeader } from "@/components/page-header";
import { useGetDashboardSummary, getGetDashboardSummaryQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Activity, 
  Sprout, 
  AlertTriangle, 
  TrendingUp,
  Clock,
  Info
} from "lucide-react";

export default function Dashboard() {
  const { data: summary, isLoading, isError } = useGetDashboardSummary({
    query: {
      queryKey: getGetDashboardSummaryQueryKey()
    }
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <PageHeader title="Farm Intelligence" description="Real-time insights across your agricultural operations." />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array(4).fill(0).map((_, i) => (
            <Card key={i}><CardContent className="p-6"><Skeleton className="h-16 w-full" /></CardContent></Card>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
          <Card><CardContent className="p-6"><Skeleton className="h-64 w-full" /></CardContent></Card>
          <Card><CardContent className="p-6"><Skeleton className="h-64 w-full" /></CardContent></Card>
        </div>
      </div>
    );
  }

  if (isError || !summary) {
    return (
      <div>
        <PageHeader title="Farm Intelligence" />
        <div className="text-destructive">Failed to load dashboard data. Please try again.</div>
      </div>
    );
  }

  return (
    <div className="animate-in fade-in duration-500 pb-12">
      <PageHeader 
        title="Farm Intelligence" 
        description="Real-time insights across your agricultural operations." 
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <Card className="border-primary/20 shadow-sm">
          <CardContent className="p-6 flex flex-col justify-between h-full">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">Total Analyses</p>
                <h3 className="text-3xl font-bold text-foreground">{summary.totalAnalyses}</h3>
              </div>
              <div className="p-2 bg-primary/10 rounded-md">
                <Activity className="w-5 h-5 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-primary/20 shadow-sm">
          <CardContent className="p-6 flex flex-col justify-between h-full">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">Crop Recommendations</p>
                <h3 className="text-3xl font-bold text-foreground">{summary.cropRecommendations}</h3>
              </div>
              <div className="p-2 bg-secondary/10 rounded-md">
                <Sprout className="w-5 h-5 text-secondary" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-primary/20 shadow-sm">
          <CardContent className="p-6 flex flex-col justify-between h-full">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">Active Alerts</p>
                <h3 className="text-3xl font-bold text-foreground">{summary.activeFarmAlerts}</h3>
              </div>
              <div className="p-2 bg-destructive/10 rounded-md">
                <AlertTriangle className="w-5 h-5 text-destructive" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-primary/20 shadow-sm">
          <CardContent className="p-6 flex flex-col justify-between h-full">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">Avg Yield Improvement</p>
                <h3 className="text-3xl font-bold text-foreground">+{summary.avgYieldImprovement}%</h3>
              </div>
              <div className="p-2 bg-emerald-500/10 rounded-md">
                <TrendingUp className="w-5 h-5 text-emerald-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="text-xl">Top Crops Evaluated</CardTitle>
            <CardDescription>Most frequently analyzed crops on your farm</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {summary.topCrops.map((crop, idx) => (
                <div key={idx} className="flex items-center justify-between border-b pb-4 last:border-0 last:pb-0">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                      <Sprout className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-semibold text-foreground">{crop.crop}</p>
                      <p className="text-sm text-muted-foreground">{crop.count} queries</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-medium">{crop.avgYield} t/ha</p>
                    <p className="text-xs text-muted-foreground">Avg Yield</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="text-xl">Recent Alerts</CardTitle>
            <CardDescription>Latest system notifications requiring attention</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {summary.recentAlerts.map((alert, idx) => (
                <div key={idx} className="flex items-start gap-3 p-3 rounded-lg border bg-card hover:bg-muted/30 transition-colors">
                  <div className="mt-0.5">
                    {alert.type === "Weather" ? <AlertTriangle className="w-5 h-5 text-amber-500" /> : <Info className="w-5 h-5 text-blue-500" />}
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-sm text-foreground">{alert.message}</p>
                    <div className="flex items-center gap-1 mt-1 text-xs text-muted-foreground">
                      <Clock className="w-3 h-3" />
                      <span>{new Date(alert.timestamp).toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              ))}
              {summary.recentAlerts.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">No recent alerts</div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="bg-primary text-primary-foreground border-none">
          <CardContent className="p-6">
            <h3 className="font-semibold text-lg mb-2 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 opacity-80" />
              Market Trend
            </h3>
            <p className="text-primary-foreground/90 leading-relaxed">{summary.marketTrend}</p>
          </CardContent>
        </Card>

        <Card className="bg-secondary text-secondary-foreground border-none">
          <CardContent className="p-6">
            <h3 className="font-semibold text-lg mb-2 flex items-center gap-2">
              <Sprout className="w-5 h-5 opacity-80" />
              Seasonal Insight
            </h3>
            <p className="text-secondary-foreground/90 leading-relaxed">{summary.seasonalInsight}</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
