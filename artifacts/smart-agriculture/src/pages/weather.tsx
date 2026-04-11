import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useGetWeatherAlerts } from "@workspace/api-client-react";
import type { WeatherResult } from "@workspace/api-client-react/src/generated/api.schemas";
import { Loader2, CloudLightning, ShieldAlert, Thermometer, Wind, Droplets } from "lucide-react";
import { Badge } from "@/components/ui/badge";

const formSchema = z.object({
  temperature: z.coerce.number().min(-50).max(60),
  humidity: z.coerce.number().min(0).max(100),
  rainfall: z.coerce.number().min(0),
  windSpeed: z.coerce.number().min(0),
  pressure: z.coerce.number().min(800).max(1100),
});

type FormValues = z.infer<typeof formSchema>;

export default function WeatherAlerts() {
  const [result, setResult] = useState<WeatherResult | null>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      temperature: 32,
      humidity: 85,
      rainfall: 0,
      windSpeed: 45,
      pressure: 1005,
    },
  });

  const weatherMutation = useGetWeatherAlerts();

  const onSubmit = (data: FormValues) => {
    weatherMutation.mutate({ data }, {
      onSuccess: (res) => {
        setResult(res);
      }
    });
  };

  const getRiskColor = (level: string) => {
    switch(level) {
      case 'Critical': return 'text-destructive bg-destructive/10 border-destructive/20';
      case 'High': return 'text-orange-600 bg-orange-500/10 border-orange-500/20';
      case 'Medium': return 'text-amber-600 bg-amber-500/10 border-amber-500/20';
      default: return 'text-emerald-600 bg-emerald-500/10 border-emerald-500/20';
    }
  };

  return (
    <div className="pb-12 animate-in fade-in duration-500">
      <PageHeader 
        title="Weather Alerts" 
        description="Monitor micro-climate risks and get actionable farming advice." 
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-4">
          <Card>
            <CardHeader>
              <CardTitle>Current Conditions</CardTitle>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="temperature"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center gap-1"><Thermometer className="w-3 h-3" /> Temp (°C)</FormLabel>
                          <FormControl><Input type="number" step="0.1" {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="humidity"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center gap-1"><Droplets className="w-3 h-3" /> Humidity (%)</FormLabel>
                          <FormControl><Input type="number" step="0.1" {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="windSpeed"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center gap-1"><Wind className="w-3 h-3" /> Wind (km/h)</FormLabel>
                          <FormControl><Input type="number" step="0.1" {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="rainfall"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Rainfall (mm)</FormLabel>
                          <FormControl><Input type="number" step="0.1" {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="pressure"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Pressure (hPa)</FormLabel>
                        <FormControl><Input type="number" step="0.1" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <Button type="submit" className="w-full mt-6" disabled={weatherMutation.isPending}>
                    {weatherMutation.isPending ? (
                      <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Evaluating Risk...</>
                    ) : (
                      "Check Weather Risk"
                    )}
                  </Button>
                </form>
              </Form>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-8">
          {result ? (
            <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card>
                  <CardContent className="p-6 flex flex-col justify-center h-full">
                    <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-2">Overall Risk Level</p>
                    <Badge variant="outline" className={`w-fit text-lg px-4 py-1.5 ${getRiskColor(result.riskLevel)}`}>
                      {result.riskLevel} Risk
                    </Badge>
                  </CardContent>
                </Card>
                <Card className="bg-primary text-primary-foreground border-none">
                  <CardContent className="p-6 flex flex-col justify-center h-full">
                    <p className="text-primary-foreground/80 font-medium mb-1 text-sm uppercase">Short-Term Forecast</p>
                    <p className="font-medium text-lg">{result.forecast}</p>
                  </CardContent>
                </Card>
              </div>

              {result.alerts.length > 0 ? (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-destructive">
                      <ShieldAlert className="w-5 h-5" />
                      Active Alerts
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {result.alerts.map((alert, idx) => (
                        <div key={idx} className="p-4 rounded-lg border border-border bg-card shadow-sm flex flex-col sm:flex-row gap-4 justify-between items-start">
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <Badge variant="outline" className={getRiskColor(alert.severity)}>{alert.severity}</Badge>
                              <span className="font-semibold">{alert.type}</span>
                            </div>
                            <p className="text-sm text-muted-foreground">{alert.message}</p>
                          </div>
                          <div className="bg-muted px-3 py-2 rounded-md border text-sm font-medium shrink-0 w-full sm:w-auto">
                            Action: <span className="text-foreground">{alert.action}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <Card>
                  <CardContent className="p-8 text-center">
                    <div className="w-12 h-12 rounded-full bg-emerald-500/10 flex items-center justify-center mx-auto mb-3">
                      <CloudLightning className="w-6 h-6 text-emerald-500" />
                    </div>
                    <h3 className="font-semibold text-lg text-foreground">No Active Alerts</h3>
                    <p className="text-muted-foreground text-sm">Weather conditions are stable. No immediate actions required.</p>
                  </CardContent>
                </Card>
              )}

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Farming Advice</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground leading-relaxed">{result.farmingAdvice}</p>
                </CardContent>
              </Card>
            </div>
          ) : (
            <div className="h-full min-h-[400px] flex flex-col items-center justify-center text-center p-8 border-2 border-dashed rounded-xl bg-muted/20">
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                <CloudLightning className="w-8 h-8 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Awaiting Telemetry</h3>
              <p className="text-muted-foreground max-w-sm">
                Enter local weather variables to receive real-time risk assessments and operational advice.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
