import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useIrrigationAdvise } from "@workspace/api-client-react";
import type { IrrigationResult } from "@workspace/api-client-react/src/generated/api.schemas";
import { Loader2, Droplets, Calendar, ActivitySquare } from "lucide-react";
import { Badge } from "@/components/ui/badge";

const formSchema = z.object({
  soilMoisture: z.coerce.number().min(0).max(100),
  rainfall: z.coerce.number().min(0),
  temperature: z.coerce.number().min(-10).max(60),
  cropStage: z.enum(["Seedling", "Vegetative", "Flowering", "Fruiting", "Harvesting"]),
  cropType: z.string().min(2, "Crop type is required"),
});

type FormValues = z.infer<typeof formSchema>;

export default function IrrigationAdvisory() {
  const [result, setResult] = useState<IrrigationResult | null>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      soilMoisture: 45,
      rainfall: 12,
      temperature: 28,
      cropStage: "Vegetative",
      cropType: "maize",
    },
  });

  const adviseMutation = useIrrigationAdvise();

  const onSubmit = (data: FormValues) => {
    adviseMutation.mutate({ data }, {
      onSuccess: (res) => {
        setResult(res);
      }
    });
  };

  return (
    <div className="pb-12 animate-in fade-in duration-500">
      <PageHeader 
        title="Irrigation Advisory" 
        description="Determine precise watering needs based on current moisture and crop stage." 
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5">
          <Card>
            <CardHeader>
              <CardTitle>Field Conditions</CardTitle>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="soilMoisture"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Soil Moisture (%)</FormLabel>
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
                          <FormLabel>Recent Rain (mm)</FormLabel>
                          <FormControl><Input type="number" step="0.1" {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="temperature"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Current Temp (°C)</FormLabel>
                        <FormControl><Input type="number" step="0.1" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="cropStage"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Growth Stage</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select stage" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="Seedling">Seedling</SelectItem>
                            <SelectItem value="Vegetative">Vegetative</SelectItem>
                            <SelectItem value="Flowering">Flowering</SelectItem>
                            <SelectItem value="Fruiting">Fruiting</SelectItem>
                            <SelectItem value="Harvesting">Harvesting</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="cropType"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Crop Type</FormLabel>
                        <FormControl><Input placeholder="e.g. maize" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <Button type="submit" className="w-full mt-6" disabled={adviseMutation.isPending}>
                    {adviseMutation.isPending ? (
                      <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Calculating Needs...</>
                    ) : (
                      "Get Advisory"
                    )}
                  </Button>
                </form>
              </Form>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-7">
          {result ? (
            <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
              <Card className={`border-t-4 ${result.shouldIrrigate ? 'border-t-blue-500' : 'border-t-emerald-500'}`}>
                <CardContent className="p-8">
                  <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                    <div>
                      <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground mb-2">Irrigation Status</h2>
                      <div className="flex items-center gap-3">
                        <Droplets className={`w-8 h-8 ${result.shouldIrrigate ? 'text-blue-500' : 'text-emerald-500'}`} />
                        <h3 className="text-4xl font-bold text-foreground">
                          {result.shouldIrrigate ? "Water Required" : "Optimal Moisture"}
                        </h3>
                      </div>
                    </div>
                    <Badge 
                      variant="outline" 
                      className={`px-3 py-1 text-sm font-semibold
                        ${result.urgency === 'Immediate' ? 'bg-destructive/10 text-destructive border-destructive/20' : 
                          result.urgency === 'Soon' ? 'bg-amber-500/10 text-amber-600 border-amber-500/20' : 
                          'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'}
                      `}
                    >
                      Urgency: {result.urgency}
                    </Badge>
                  </div>

                  {result.shouldIrrigate && (
                    <div className="mt-8 grid grid-cols-2 gap-4">
                      <div className="p-4 bg-blue-500/5 rounded-lg border border-blue-500/10">
                        <p className="text-sm text-muted-foreground mb-1">Recommended Volume</p>
                        <p className="text-2xl font-bold text-blue-600">{result.waterAmount} <span className="text-base font-normal text-muted-foreground">mm</span></p>
                      </div>
                      <div className="p-4 bg-primary/5 rounded-lg border border-primary/10">
                        <p className="text-sm text-muted-foreground mb-1">Frequency</p>
                        <p className="text-lg font-semibold text-foreground mt-1">{result.frequency}</p>
                      </div>
                    </div>
                  )}

                  <div className="mt-6 pt-6 border-t">
                    <h4 className="font-semibold flex items-center gap-2 mb-2">
                      <ActivitySquare className="w-4 h-4 text-primary" />
                      Agronomic Reasoning
                    </h4>
                    <p className="text-muted-foreground leading-relaxed">{result.reasoning}</p>
                  </div>
                  
                  <div className="mt-4 flex items-center gap-2 text-sm font-medium">
                    <Calendar className="w-4 h-4 text-primary" />
                    Next Assessment: <span className="text-foreground">{result.nextCheckIn}</span>
                  </div>
                </CardContent>
              </Card>
            </div>
          ) : (
            <div className="h-full min-h-[400px] flex flex-col items-center justify-center text-center p-8 border-2 border-dashed rounded-xl bg-muted/20">
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                <Droplets className="w-8 h-8 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Awaiting Field Data</h3>
              <p className="text-muted-foreground max-w-sm">
                Enter current soil moisture and weather conditions to determine exactly when and how much to irrigate.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
