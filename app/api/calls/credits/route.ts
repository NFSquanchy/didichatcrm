import { NextResponse } from 'next/server';
import { getUser, getUserWithTeam } from '@/lib/db/queries';
import { isPluginInstalled } from '@/lib/plugins/registry';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    if (!isPluginInstalled('voice-call')) {
      return NextResponse.json({ error: 'Voice call plugin not installed' }, { status: 404 });
    }

    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const userWithTeam = await getUserWithTeam(user.id);
    if (!userWithTeam?.teamId) {
      return NextResponse.json({ error: 'No team found' }, { status: 403 });
    }

    const { getCreditsBalance } = await import('@/lib/plugins/voice-call/service');
    const balance = await getCreditsBalance(userWithTeam.teamId);

    return NextResponse.json({ balance });
  } catch (error: any) {
    console.error('[Calls Credits]', error.message);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
