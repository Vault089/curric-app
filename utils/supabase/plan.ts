export type Plan = { pro: boolean; used: number; free_limit: number };

/** The signed-in teacher's plan, and how many applications they made this month. */
export async function getMyPlan(supabase: any): Promise<Plan> {
  const { data, error } = await supabase.rpc('my_plan').single();
  if (error) throw new Error(`Could not load the plan: ${error.message}`);
  return data;
}
