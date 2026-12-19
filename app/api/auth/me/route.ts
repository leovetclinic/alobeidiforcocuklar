import {requireAdmin} from "@/lib/auth";export async function GET(){return Response.json({authenticated:!!await requireAdmin()},{headers:{"Cache-Control":"no-store"}})}
