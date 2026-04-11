import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useRecommendCrop } from "@workspace/api-client-react";
import type { CropRecommendationResult } from "@workspace/api-client-react/src/generated/api.schemas";
import { Loader2, Droplet, ThermometerSun, Sprout, Wind, MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";

const formSchema = z.object({
  nitrogen: z.coerce.number().min(0).max(200),
  phosphorus: z.coerce.number().min(0).max(200),
  potassium: z.coerce.number().min(0).max(200),
  temperature: z.coerce.number().min(-10).max(60),
  humidity: z.coerce.number().min(0).max(100),
  ph: z.coerce.number().min(0).max(14),
  rainfall: z.coerce.number().min(0).max(3000),
});

type FormValues = z.infer<typeof formSchema>;

export default function CropRecommendation() {
  const [result, setResult] = useState<CropRecommendationResult | null>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      nitrogen: 90,
      phosphorus: 42,
      potassium: 43,
      temperature: 20.8,
      humidity: 82,
      ph: 6.5,
      rainfall: 202.9,
    },
  });

  const recommendMutation = useRecommendCrop();

  const onSubmit = (data: FormValues) => {
    recommendMutation.mutate({ data }, {
      onSuccess: (res) => {
        setResult(res);
      }
    });
  };

  return (
    <div className="pb-12 animate-in fade-in duration-500">
      <PageHeader 
        title="Crop Recommendation" 
        description="Discover the optimal crop for your specific soil and climate conditions." 
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5">
          <Card>
            <CardHeader>
              <CardTitle>Environmental Inputs</CardTitle>
              <CardDescription>Enter your soil and weather data</CardDescription>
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
                          <FormLabel>N (kg/ha)</FormLabel>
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
                          <FormLabel>P (kg/ha)</FormLabel>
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
                          <FormLabel>K (kg/ha)</FormLabel>
                          <FormControl><Input type="number" {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="temperature"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Temperature (°C)</FormLabel>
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
                          <FormLabel>Humidity (%)</FormLabel>
                          <FormControl><Input type="number" step="0.1" {...field} /></FormControl>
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
                          <FormLabel>Soil pH</FormLabel>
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

                  <Button type="submit" className="w-full mt-6" disabled={recommendMutation.isPending}>
                    {recommendMutation.isPending ? (
                      <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Analyzing conditions...</>
                    ) : (
                      "Get Recommendation"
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
              <Card className="bg-primary/5 border-primary/20 overflow-hidden">
                <div className="h-2 w-full bg-primary" />
                <CardContent className="p-8">
                  <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                    <div>
                      <h2 className="text-sm font-semibold text-primary uppercase tracking-wider mb-1">Recommended Crop</h2>
                      <h3 className="text-4xl font-bold text-foreground capitalize">{result.recommendedCrop}</h3>
                    </div>
                    <div className="flex flex-col items-end">
                      <div className="text-3xl font-bold text-primary">{Math.round(result.confidence * 100)}%</div>
                      <p className="text-sm text-muted-foreground">Confidence Score</p>
                    </div>
                  </div>
                  
                  <div className="mt-8 p-4 bg-background rounded-lg border">
                    <h4 className="font-semibold mb-2 text-foreground flex items-center gap-2">
                      <Sprout className="w-4 h-4" />
                      Agronomic Insight
                    </h4>
                    <p className="text-muted-foreground leading-relaxed">{result.insights}</p>
                  </div>
                </CardContent>
              </Card>

              {result.alternativeCrops.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Viable Alternatives</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {result.alternativeCrops.map((alt, idx) => (
                        <div key={idx} className="flex justify-between items-center p-3 rounded-md border hover:border-primary/50 transition-colors">
                          <span className="font-medium capitalize">{alt.crop}</span>
                          <Badge variant="secondary" className="font-mono">{Math.round(alt.probability * 100)}%</Badge>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          ) : (
            <div className="h-full min-h-[400px] flex flex-col items-center justify-center text-center p-8 border-2 border-dashed rounded-xl bg-muted/20">
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                <Sprout className="w-8 h-8 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Awaiting Inputs</h3>
              <p className="text-muted-foreground max-w-sm">
                Enter your soil and weather data on the left to receive AI-driven crop recommendations tailored to your field.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
