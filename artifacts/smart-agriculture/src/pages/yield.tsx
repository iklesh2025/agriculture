import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { usePredictYield } from "@workspace/api-client-react";
import type { YieldPredictionResult } from "@workspace/api-client-react/src/generated/api.schemas";
import { Loader2, TrendingUp, Scale, AlertCircle } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

const formSchema = z.object({
  crop: z.string().min(2, "Crop name is required"),
  area: z.coerce.number().min(0.1),
  rainfall: z.coerce.number().min(0),
  temperature: z.coerce.number().min(-10).max(60),
  fertilizer: z.coerce.number().min(0),
  pesticide: z.coerce.number().min(0),
});

type FormValues = z.infer<typeof formSchema>;

export default function YieldPrediction() {
  const [result, setResult] = useState<YieldPredictionResult | null>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      crop: "rice",
      area: 2.5,
      rainfall: 1200,
      temperature: 25,
      fertilizer: 150,
      pesticide: 15,
    },
  });

  const predictMutation = usePredictYield();

  const onSubmit = (data: FormValues) => {
    predictMutation.mutate({ data }, {
      onSuccess: (res) => {
        setResult(res);
      }
    });
  };

  return (
    <div className="pb-12 animate-in fade-in duration-500">
      <PageHeader 
        title="Yield Prediction" 
        description="Forecast your harvest volume based on planned inputs and expected weather." 
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-4">
          <Card>
            <CardHeader>
              <CardTitle>Production Inputs</CardTitle>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="crop"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Crop Type</FormLabel>
                        <FormControl><Input placeholder="e.g. wheat, maize" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="area"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Area (Hectares)</FormLabel>
                        <FormControl><Input type="number" step="0.1" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="rainfall"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Rainfall (mm)</FormLabel>
                          <FormControl><Input type="number" {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="temperature"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Temp (°C)</FormLabel>
                          <FormControl><Input type="number" step="0.1" {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="fertilizer"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Fertilizer (kg/ha)</FormLabel>
                          <FormControl><Input type="number" {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="pesticide"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Pesticide (kg/ha)</FormLabel>
                          <FormControl><Input type="number" {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <Button type="submit" className="w-full mt-6" disabled={predictMutation.isPending}>
                    {predictMutation.isPending ? (
                      <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Calculating...</>
                    ) : (
                      "Predict Yield"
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
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card className="md:col-span-2 bg-primary text-primary-foreground border-none">
                  <CardContent className="p-6 flex flex-col justify-center h-full">
                    <p className="text-primary-foreground/80 font-medium mb-2 uppercase tracking-wide text-sm">Estimated Total Harvest</p>
                    <div className="flex items-baseline gap-2">
                      <h3 className="text-5xl font-bold">{result.predictedYield.toFixed(2)}</h3>
                      <span className="text-xl">tonnes</span>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-6 flex flex-col justify-center h-full">
                    <p className="text-muted-foreground font-medium mb-2 text-sm">Yield Density</p>
                    <div className="flex items-baseline gap-2 mb-4">
                      <h3 className="text-3xl font-bold text-foreground">{result.yieldPerHectare.toFixed(2)}</h3>
                      <span className="text-sm font-medium">t/ha</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="font-mono bg-muted/50">{Math.round(result.confidence * 100)}% Match</Badge>
                    </div>
                  </CardContent>
                </Card>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Scale className="w-5 h-5 text-primary" />
                    Impact Factors
                  </CardTitle>
                  <CardDescription>How your inputs are affecting the predicted yield</CardDescription>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Factor</TableHead>
                        <TableHead>Value</TableHead>
                        <TableHead>Impact</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {result.factors.map((factor, idx) => (
                        <TableRow key={idx}>
                          <TableCell className="font-medium capitalize">{factor.factor}</TableCell>
                          <TableCell className="font-mono text-muted-foreground">{factor.value}</TableCell>
                          <TableCell>
                            <Badge 
                              variant="outline" 
                              className={
                                factor.impact === "Positive" ? "text-emerald-600 border-emerald-200 bg-emerald-50" : 
                                factor.impact === "Negative" ? "text-destructive border-destructive/30 bg-destructive/10" : 
                                "text-amber-600 border-amber-200 bg-amber-50"
                              }
                            >
                              {factor.impact}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </div>
          ) : (
            <div className="h-full min-h-[400px] flex flex-col items-center justify-center text-center p-8 border-2 border-dashed rounded-xl bg-muted/20">
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                <TrendingUp className="w-8 h-8 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Ready to Forecast</h3>
              <p className="text-muted-foreground max-w-sm">
                Enter your crop, area, and environmental factors to see an AI-generated yield forecast.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
