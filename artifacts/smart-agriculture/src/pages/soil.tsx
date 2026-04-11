import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useAnalyzeSoil } from "@workspace/api-client-react";
import type { SoilAnalysisResult } from "@workspace/api-client-react/src/generated/api.schemas";
import { Loader2, ThermometerSun, CheckCircle2, AlertTriangle, Info, Beaker } from "lucide-react";
import { Badge } from "@/components/ui/badge";

const formSchema = z.object({
  nitrogen: z.coerce.number().min(0),
  phosphorus: z.coerce.number().min(0),
  potassium: z.coerce.number().min(0),
  ph: z.coerce.number().min(0).max(14),
  organicMatter: z.coerce.number().min(0).max(100),
  cropType: z.string().min(2, "Crop type is required"),
});

type FormValues = z.infer<typeof formSchema>;

export default function SoilAnalysis() {
  const [result, setResult] = useState<SoilAnalysisResult | null>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      nitrogen: 45,
      phosphorus: 20,
      potassium: 35,
      ph: 6.8,
      organicMatter: 4.5,
      cropType: "wheat",
    },
  });

  const analyzeMutation = useAnalyzeSoil();

  const onSubmit = (data: FormValues) => {
    analyzeMutation.mutate({ data }, {
      onSuccess: (res) => {
        setResult(res);
      }
    });
  };

  return (
    <div className="pb-12 animate-in fade-in duration-500">
      <PageHeader 
        title="Soil Analysis" 
        description="Analyze soil nutrients and get precise fertilizer recommendations." 
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5">
          <Card>
            <CardHeader>
              <CardTitle>Soil Sample Data</CardTitle>
              <CardDescription>Enter latest lab results</CardDescription>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <div className="grid grid-cols-3 gap-4">
                    <FormField
                      control={form.control}
                      name="nitrogen"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>N (mg/kg)</FormLabel>
                          <FormControl><Input type="number" {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="phosphorus"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>P (mg/kg)</FormLabel>
                          <FormControl><Input type="number" {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="potassium"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>K (mg/kg)</FormLabel>
                          <FormControl><Input type="number" {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="ph"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>pH Level</FormLabel>
                          <FormControl><Input type="number" step="0.1" {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="organicMatter"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Organic Matter (%)</FormLabel>
                          <FormControl><Input type="number" step="0.1" {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="cropType"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Target Crop</FormLabel>
                        <FormControl><Input placeholder="e.g. maize, soybean" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <Button type="submit" className="w-full mt-6" disabled={analyzeMutation.isPending}>
                    {analyzeMutation.isPending ? (
                      <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Analyzing Sample...</>
                    ) : (
                      "Analyze Soil"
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
              <Card className="border-t-4 border-t-primary">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground uppercase tracking-wide mb-1">Overall Soil Health</p>
                      <div className="flex items-center gap-3">
                        <h3 className="text-3xl font-bold">{result.soilHealth}</h3>
                        {result.soilHealth === "Excellent" || result.soilHealth === "Good" ? (
                          <CheckCircle2 className="w-6 h-6 text-emerald-500" />
                        ) : result.soilHealth === "Fair" ? (
                          <Info className="w-6 h-6 text-amber-500" />
                        ) : (
                          <AlertTriangle className="w-6 h-6 text-destructive" />
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium text-muted-foreground mb-1">Classification</p>
                      <p className="font-semibold text-lg">{result.soilType}</p>
                    </div>
                  </div>
                  
                  <div className="mt-6 pt-6 border-t">
                    <div className="flex items-center gap-2 mb-2">
                      <ThermometerSun className="w-4 h-4 text-primary" />
                      <span className="font-medium">pH Status: <span className="text-foreground">{result.phStatus}</span></span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base flex items-center gap-2">
                      <Beaker className="w-4 h-4 text-primary" />
                      Fertilizer Plan
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {result.fertilizers.map((fert, idx) => (
                        <div key={idx} className="p-3 bg-muted/30 rounded-md border">
                          <div className="flex justify-between items-start mb-1">
                            <span className="font-semibold text-foreground">{fert.name}</span>
                            <Badge variant="secondary">{fert.quantity}</Badge>
                          </div>
                          <p className="text-xs text-muted-foreground">{fert.reason}</p>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base">Management Actions</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-3">
                      {result.recommendations.map((rec, idx) => (
                        <li key={idx} className="flex items-start gap-2 text-sm">
                          <div className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 shrink-0" />
                          <span className="text-muted-foreground">{rec}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              </div>
            </div>
          ) : (
            <div className="h-full min-h-[400px] flex flex-col items-center justify-center text-center p-8 border-2 border-dashed rounded-xl bg-muted/20">
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                <Beaker className="w-8 h-8 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Awaiting Soil Data</h3>
              <p className="text-muted-foreground max-w-sm">
                Submit NPK values and pH levels to generate a tailored soil health profile and fertilizer plan.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
