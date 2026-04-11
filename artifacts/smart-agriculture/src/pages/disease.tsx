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
import { useDetectDisease } from "@workspace/api-client-react";
import type { DiseaseDetectionResult } from "@workspace/api-client-react/src/generated/api.schemas";
import { Loader2, Bug, Search, ShieldAlert, CheckCircle2, ShieldCheck, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";

const formSchema = z.object({
  cropType: z.string().min(2, "Crop type is required"),
  affectedArea: z.enum(["Leaves", "Stem", "Roots", "Fruits", "Whole Plant"]),
  severity: z.enum(["Mild", "Moderate", "Severe"]),
  symptoms: z.array(z.string()).min(1, "Add at least one symptom"),
});

type FormValues = z.infer<typeof formSchema>;

export default function DiseaseDetection() {
  const [result, setResult] = useState<DiseaseDetectionResult | null>(null);
  const [symptomInput, setSymptomInput] = useState("");

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      cropType: "tomato",
      affectedArea: "Leaves",
      severity: "Moderate",
      symptoms: ["yellow spots", "curling edges"],
    },
  });

  const detectMutation = useDetectDisease();

  const onSubmit = (data: FormValues) => {
    detectMutation.mutate({ data }, {
      onSuccess: (res) => {
        setResult(res);
      }
    });
  };

  const handleAddSymptom = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      const value = symptomInput.trim();
      if (value) {
        const current = form.getValues("symptoms");
        if (!current.includes(value)) {
          form.setValue("symptoms", [...current, value], { shouldValidate: true });
        }
        setSymptomInput("");
      }
    }
  };

  const removeSymptom = (symptom: string) => {
    const current = form.getValues("symptoms");
    form.setValue("symptoms", current.filter(s => s !== symptom), { shouldValidate: true });
  };

  return (
    <div className="pb-12 animate-in fade-in duration-500">
      <PageHeader 
        title="Disease Detection" 
        description="Identify crop ailments rapidly through symptom analysis." 
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5">
          <Card>
            <CardHeader>
              <CardTitle>Clinical Observation</CardTitle>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="cropType"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Crop Species</FormLabel>
                        <FormControl><Input placeholder="e.g. tomato" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="affectedArea"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Primary Area</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select area" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="Leaves">Leaves</SelectItem>
                              <SelectItem value="Stem">Stem</SelectItem>
                              <SelectItem value="Roots">Roots</SelectItem>
                              <SelectItem value="Fruits">Fruits</SelectItem>
                              <SelectItem value="Whole Plant">Whole Plant</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="severity"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Severity</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select severity" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="Mild">Mild</SelectItem>
                              <SelectItem value="Moderate">Moderate</SelectItem>
                              <SelectItem value="Severe">Severe</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="symptoms"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Observed Symptoms (Press Enter to add)</FormLabel>
                        <div className="bg-background border rounded-md p-2 flex flex-wrap gap-2 focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2">
                          {field.value.map((symptom) => (
                            <Badge key={symptom} variant="secondary" className="flex items-center gap-1 pr-1 bg-primary/10 text-primary border-none">
                              {symptom}
                              <div 
                                role="button"
                                tabIndex={0}
                                className="h-4 w-4 hover:bg-primary/20 rounded-full flex items-center justify-center cursor-pointer text-primary"
                                onClick={() => removeSymptom(symptom)}
                                onKeyDown={(e) => { if(e.key==='Enter') removeSymptom(symptom); }}
                              >
                                <X className="h-3 w-3" />
                              </div>
                            </Badge>
                          ))}
                          <input
                            type="text"
                            className="flex-1 bg-transparent outline-none min-w-[120px] text-sm py-1"
                            placeholder="Type symptom..."
                            value={symptomInput}
                            onChange={(e) => setSymptomInput(e.target.value)}
                            onKeyDown={handleAddSymptom}
                            onBlur={(e) => {
                              const val = e.target.value.trim();
                              if (val && !field.value.includes(val)) {
                                field.onChange([...field.value, val]);
                                setSymptomInput("");
                              }
                            }}
                          />
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <Button type="submit" className="w-full mt-6" disabled={detectMutation.isPending}>
                    {detectMutation.isPending ? (
                      <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Diagnosing...</>
                    ) : (
                      "Run Diagnosis"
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
              <Card className="border-t-4 border-t-primary shadow-md">
                <CardContent className="p-8">
                  <div className="flex flex-col md:flex-row justify-between items-start gap-4">
                    <div>
                      <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
                        <Search className="w-4 h-4" /> Detected Pathogen
                      </p>
                      <h3 className="text-3xl font-bold text-foreground capitalize">{result.detectedDisease}</h3>
                      <div className="flex items-center gap-3 mt-3">
                        <Badge variant="outline" className="text-sm font-medium">{result.diseaseType}</Badge>
                        <Badge variant="outline" className={`text-sm font-medium border-0
                          ${result.spreadRisk === 'High' ? 'bg-destructive/10 text-destructive' : 
                            result.spreadRisk === 'Medium' ? 'bg-amber-500/10 text-amber-600' : 
                            'bg-emerald-500/10 text-emerald-600'}
                        `}>
                          {result.spreadRisk} Spread Risk
                        </Badge>
                      </div>
                    </div>
                    <div className="text-right bg-muted/50 p-4 rounded-xl border border-border/50">
                      <div className="text-3xl font-bold text-primary">{Math.round(result.confidence * 100)}%</div>
                      <p className="text-sm text-muted-foreground font-medium">Confidence Score</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3 border-b mb-4">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <ShieldAlert className="w-5 h-5 text-primary" />
                    Treatment Protocol
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {result.treatments.map((treatment, idx) => (
                      <div key={idx} className="flex flex-col sm:flex-row sm:items-start gap-3 sm:gap-4">
                        <Badge className="shrink-0 w-fit">{treatment.priority} Priority</Badge>
                        <div>
                          <h4 className="font-semibold text-foreground">{treatment.method}</h4>
                          <p className="text-sm text-muted-foreground mt-1">{treatment.description}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-primary/5 border-primary/20">
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg flex items-center gap-2 text-primary">
                    <ShieldCheck className="w-5 h-5" />
                    Preventive Measures
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {result.preventiveMeasures.map((measure, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-sm text-foreground/80">
                        <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                        <span>{measure}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </div>
          ) : (
            <div className="h-full min-h-[400px] flex flex-col items-center justify-center text-center p-8 border-2 border-dashed rounded-xl bg-muted/20">
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                <Bug className="w-8 h-8 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Awaiting Analysis</h3>
              <p className="text-muted-foreground max-w-sm">
                Enter plant symptoms and affected areas to receive an AI diagnosis and targeted treatment plan.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
