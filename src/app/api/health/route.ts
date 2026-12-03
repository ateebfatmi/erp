import { NextResponse } from 'next/server';
import { checkDatabaseHealth } from '@/lib/database/health';

export const dynamic = 'force-dynamic';

export async function GET() {
  const dbHealth = await checkDatabaseHealth();
  const isDegraded = dbHealth.database === 'degraded';

  return NextResponse.json(
    {
      status: isDegraded ? 'degraded' : 'healthy',
      platform: 'VidyaOS Enterprise ERP',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      database: dbHealth.database,
      latencyMs: dbHealth.latencyMs,
      ...(dbHealth.message ? { message: dbHealth.message } : {}),
      services: {
        auth: process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ? 'clerk' : 'clerk-mock',
        database: dbHealth.database === 'mock' ? 'in-memory-mock' : 'supabase-postgresql',
        storage: dbHealth.database === 'mock' ? 'local-mock' : 'supabase-storage',
        payments: process.env.RAZORPAY_KEY_ID ? 'razorpay-active' : 'razorpay-sandbox',
      },
    },
    { status: isDegraded ? 503 : 200 }
  );
}
